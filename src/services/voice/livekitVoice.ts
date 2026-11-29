import { AudioModule } from 'expo-audio';
import { fetchLiveKitToken } from '@/services/ai/client';
import { isLiveKitNativeAvailable } from '@/setupGlobals';

export interface LiveVoiceSession {
  stop: () => Promise<void>;
}

export { isLiveKitNativeAvailable };

export async function startLiveKitVoiceStream(callbacks: {
  onTranscript: (text: string, isFinal: boolean) => void;
  onError?: (err: Error) => void;
}): Promise<LiveVoiceSession> {
  if (!isLiveKitNativeAvailable()) {
    throw new Error('LiveKit WebRTC is not available in Expo Go; using standard voice transcription.');
  }

  // Lazily require LiveKit modules only after verifying native WebRTC availability so Expo Go never crashes on import.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { AudioSession } = require('@livekit/react-native') as typeof import('@livekit/react-native');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Room, RoomEvent } = require('livekit-client') as typeof import('livekit-client');

  const perm = await AudioModule.requestRecordingPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Microphone permission is required for voice input.');
  }

  const { url, token } = await fetchLiveKitToken();
  await AudioSession.startAudioSession();

  const room = new Room();
  let stopped = false;

  const decodeUtf8 = (bytes: Uint8Array): string => {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(bytes);
    }
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return out;
  };

  room.on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
    if (stopped || (topic && topic !== 'shaper-stt')) return;
    try {
      const msg = JSON.parse(decodeUtf8(payload));
      if (msg?.type === 'transcript' && typeof msg.text === 'string') {
        callbacks.onTranscript(msg.text, Boolean(msg.isFinal));
      }
    } catch {
      // Ignore malformed data packets
    }
  });

  room.on(RoomEvent.Disconnected, () => {
    if (!stopped) {
      stopped = true;
      void AudioSession.stopAudioSession().catch(() => {});
    }
  });

  try {
    await room.connect(url, token);
    await room.localParticipant.setMicrophoneEnabled(true);
  } catch (err) {
    await room.disconnect().catch(() => {});
    await AudioSession.stopAudioSession().catch(() => {});
    const wrapped = err instanceof Error ? err : new Error('Failed to start LiveKit voice stream');
    callbacks.onError?.(wrapped);
    throw wrapped;
  }

  return {
    stop: async () => {
      if (stopped) return;
      stopped = true;
      try {
        await room.localParticipant.setMicrophoneEnabled(false);
      } catch {
        // Ignore shutdown mic errors
      }
      await room.disconnect().catch(() => {});
      await AudioSession.stopAudioSession().catch(() => {});
    },
  };
}
