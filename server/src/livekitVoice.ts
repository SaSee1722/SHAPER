import { initializeLogger, inference, stt } from '@livekit/agents';
import { AudioStream, Room, RoomEvent, TrackKind } from '@livekit/rtc-node';
import { AccessToken } from 'livekit-server-sdk';
import type { ServerConfig } from './config.ts';

let loggerReady = false;

export function isLiveKitConfigured(cfg: ServerConfig): boolean {
  return Boolean(cfg.livekit.url && cfg.livekit.apiKey && cfg.livekit.apiSecret);
}

export async function createLiveKitVoiceSession(
  roomName: string,
  cfg: ServerConfig
): Promise<{ url: string; userToken: string; roomName: string }> {
  if (!isLiveKitConfigured(cfg)) {
    throw new Error('LiveKit is not configured on the server');
  }
  if (!loggerReady) {
    initializeLogger({ pretty: false, level: 'warn' });
    loggerReady = true;
  }

  const apiKey = cfg.livekit.apiKey!;
  const apiSecret = cfg.livekit.apiSecret!;
  const url = cfg.livekit.url!;

  const userTokenBuilder = new AccessToken(apiKey, apiSecret, {
    identity: 'shaper-user',
    ttl: '15m',
  });
  userTokenBuilder.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const agentTokenBuilder = new AccessToken(apiKey, apiSecret, {
    identity: 'shaper-stt-bot',
    ttl: '15m',
  });
  agentTokenBuilder.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    hidden: true,
  });

  const [userToken, agentToken] = await Promise.all([
    userTokenBuilder.toJwt(),
    agentTokenBuilder.toJwt(),
  ]);

  const room = new Room();
  let cleanedUp = false;
  const activeStreams: Array<{ close: () => Promise<void> }> = [];

  const cleanup = async () => {
    if (cleanedUp) return;
    cleanedUp = true;
    clearTimeout(maxSessionTimer);
    for (const s of activeStreams) {
      await s.close().catch(() => {});
    }
    await room.disconnect().catch(() => {});
  };

  // Hard cap a single dictation room at 4 minutes so orphan rooms never linger.
  const maxSessionTimer = setTimeout(() => {
    void cleanup();
  }, 4 * 60_000);

  room.on(RoomEvent.ParticipantDisconnected, () => {
    void cleanup();
  });

  room.on(RoomEvent.TrackSubscribed, (track) => {
    if (track.kind !== TrackKind.KIND_AUDIO) return;
    void (async () => {
      try {
        const audioStream = new AudioStream(track, { sampleRate: 16000, numChannels: 1 });
        const sttClient = new inference.STT({
          model: cfg.livekit.sttModel,
          apiKey,
          apiSecret,
        });
        const sttStream = sttClient.stream();
        activeStreams.push({
          close: async () => {
            await sttStream.close();
          },
        });

        const pumpAudio = (async () => {
          const reader = audioStream.getReader();
          try {
            while (!cleanedUp) {
              const { value, done } = await reader.read();
              if (done || !value) break;
              sttStream.pushFrame(value);
            }
          } finally {
            reader.releaseLock();
            sttStream.endInput();
          }
        })();

        const readTranscripts = (async () => {
          for await (const ev of sttStream) {
            if (cleanedUp) break;
            if (
              ev.type === stt.SpeechEventType.INTERIM_TRANSCRIPT ||
              ev.type === stt.SpeechEventType.FINAL_TRANSCRIPT
            ) {
              const text = ev.alternatives?.[0]?.text?.trim() || '';
              if (!text) continue;
              const isFinal = ev.type === stt.SpeechEventType.FINAL_TRANSCRIPT;
              const payload = Buffer.from(
                JSON.stringify({ type: 'transcript', isFinal, text }),
                'utf8'
              );
              await room.localParticipant?.publishData(payload, {
                reliable: true,
                topic: 'shaper-stt',
              });
            }
          }
        })();

        await Promise.all([pumpAudio, readTranscripts]);
      } catch (err) {
        console.error('[livekit-stt]', err);
      }
    })();
  });

  await room.connect(url, agentToken, { autoSubscribe: true });
  return { url, userToken, roomName };
}
