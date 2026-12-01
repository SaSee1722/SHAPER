import { Ionicons } from '@expo/vector-icons';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { getProposal } from '@/database/repositories';
import { transcribeAudioFile } from '@/services/ai/client';
import {
  type LiveVoiceSession,
  isLiveKitNativeAvailable,
  startLiveKitVoiceStream,
} from '@/services/voice/livekitVoice';
import type { ChatMessage, Proposal } from '@/types';
import { ProposalCard } from './ProposalCard';

interface ChatThreadProps {
  messages: ChatMessage[];
  sending: boolean;
  errorText: string | null;
  placeholder?: string;
  quickPrompts?: string[];
  allowSkip?: boolean;
  backendConfigured?: boolean;
  backendReachable?: boolean;
  livekitConfigured?: boolean;
  onOpenSettings?: () => void;
  onRetry?: () => void;
  onSend: (text: string) => Promise<void>;
  onApproveProposal: (id: string) => Promise<void>;
  onRejectProposal: (id: string) => Promise<void>;
}

export function ChatThread({
  messages,
  sending,
  errorText,
  placeholder = 'Message SHAPER...',
  quickPrompts,
  allowSkip,
  backendConfigured = true,
  backendReachable = true,
  livekitConfigured = false,
  onOpenSettings,
  onRetry,
  onSend,
  onApproveProposal,
  onRejectProposal,
}: ChatThreadProps) {
  const [input, setInput] = useState('');
  const [transcribing, setTranscribing] = useState(false);
  const [liveListening, setLiveListening] = useState(false);
  const [connectingVoice, setConnectingVoice] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [proposalsById, setProposalsById] = useState<Record<string, Proposal>>({});
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const liveSessionRef = useRef<LiveVoiceSession | null>(null);
  const voiceBaseRef = useRef('');
  const voiceCommittedRef = useRef('');
  const insets = useSafeAreaInsets();

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);

  useEffect(() => {
    return () => {
      void liveSessionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, () => {
      setKeyboardOpen(true);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    });
    const subHide = Keyboard.addListener(hideEv, () => {
      setKeyboardOpen(false);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  const visibleMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          (m.role === 'user' || m.role === 'assistant') &&
          !m.meta?.hidden &&
          (m.content || (m.meta?.proposalIds as string[] | undefined)?.length)
      ),
    [messages]
  );

  // Load any proposals attached to messages so approval cards stay live.
  useEffect(() => {
    let active = true;
    const ids = new Set<string>();
    for (const m of visibleMessages) {
      const list = m.meta?.proposalIds;
      if (Array.isArray(list)) {
        for (const id of list) if (typeof id === 'string') ids.add(id);
      }
    }
    if (ids.size === 0) return;
    (async () => {
      const loaded: Record<string, Proposal> = {};
      for (const id of ids) {
        const p = await getProposal(id);
        if (p) loaded[id] = p;
      }
      if (active) setProposalsById(loaded);
    })();
    return () => {
      active = false;
    };
  }, [visibleMessages]);

  const refreshProposal = async (id: string) => {
    const p = await getProposal(id);
    if (p) setProposalsById((prev) => ({ ...prev, [id]: p }));
  };

  const handleSendText = async (override?: string) => {
    if (liveSessionRef.current) {
      await liveSessionRef.current.stop();
      liveSessionRef.current = null;
      setLiveListening(false);
    }
    const text = (override ?? input).trim();
    if (!text || sending) return;
    if (!override) setInput('');
    await onSend(text);
  };

  const toggleRecording = async () => {
    if (transcribing || connectingVoice || sending) return;

    // LiveKit real-time streaming STT mode
    if (liveListening && liveSessionRef.current) {
      setConnectingVoice(true);
      try {
        await liveSessionRef.current.stop();
      } finally {
        liveSessionRef.current = null;
        setLiveListening(false);
        setConnectingVoice(false);
      }
      return;
    }

    if (livekitConfigured && isLiveKitNativeAvailable()) {
      setConnectingVoice(true);
      voiceBaseRef.current = input.trim();
      voiceCommittedRef.current = '';
      try {
        const session = await startLiveKitVoiceStream({
          onTranscript: (text, isFinal) => {
            const committed = voiceCommittedRef.current;
            const nextSpeech = committed ? `${committed} ${text}` : text;
            if (isFinal) voiceCommittedRef.current = nextSpeech;
            const prefix = voiceBaseRef.current;
            setInput(prefix ? `${prefix} ${nextSpeech}` : nextSpeech);
          },
          onError: (err) => {
            Alert.alert('LiveKit voice error', err.message);
          },
        });
        liveSessionRef.current = session;
        setLiveListening(true);
      } catch (err) {
        Alert.alert(
          'LiveKit voice unavailable',
          err instanceof Error ? err.message : 'Could not connect to LiveKit voice stream.'
        );
      } finally {
        setConnectingVoice(false);
      }
      return;
    }

    // Fallback: record file and transcribe via /v1/transcribe
    if (recorderState.isRecording) {
      try {
        setTranscribing(true);
        await audioRecorder.stop();
        const uri = audioRecorder.uri;
        if (uri) {
          const text = await transcribeAudioFile(uri);
          if (text) {
            setInput((prev) => (prev ? `${prev} ${text}` : text));
          } else {
            Alert.alert('Voice input', 'No speech detected in that clip.');
          }
        }
      } catch (err) {
        Alert.alert(
          'Voice transcription unavailable',
          err instanceof Error ? err.message : 'Check server transcription settings.'
        );
      } finally {
        setTranscribing(false);
      }
      return;
    }

    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Microphone permission', 'Please enable microphone access to use voice input.');
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } catch (err) {
      Alert.alert('Microphone error', err instanceof Error ? err.message : 'Could not start recording.');
    }
  };

  const showSetupBanner = !backendReachable || !backendConfigured;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      {showSetupBanner ? (
        <Pressable onPress={onOpenSettings} style={styles.statusBanner}>
          <Ionicons name="cloud-offline-outline" size={16} color={colors.text} />
          <Text style={styles.statusBannerText}>
            {!backendReachable
              ? 'AI server is offline. Tap to check connection in Settings.'
              : 'AI key is not set on the server. Tap to check Settings.'}
          </Text>
          {onOpenSettings ? <Ionicons name="chevron-forward" size={15} color={colors.text} /> : null}
        </Pressable>
      ) : null}

      <FlatList
        ref={listRef}
        data={visibleMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          !sending ? (
            <View style={styles.emptyChatHero}>
              <View style={styles.emptyChatLogo}>
                <Ionicons name="sparkles-outline" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.emptyChatTitle}>How can I shape your day?</Text>
              <Text style={styles.emptyChatSub}>
                Ask me to build your daily schedule, adjust a missed task, create a study roadmap, or log your health habits.
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          const proposalIds = Array.isArray(item.meta?.proposalIds) ? (item.meta?.proposalIds as string[]) : [];
          return (
            <View style={[styles.msgWrap, isUser ? styles.msgWrapUser : styles.msgWrapAssistant]}>
              {item.content ? (
                <View style={!isUser ? styles.assistantRow : undefined}>
                  {!isUser ? (
                    <View style={styles.assistantAvatarWrap}>
                      <View style={styles.assistantMonogram}>
                        <Text style={styles.assistantMonogramText}>S</Text>
                      </View>
                    </View>
                  ) : null}
                  <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
                    <Text style={[styles.bubbleText, isUser ? styles.bubbleTextUser : styles.bubbleTextAssistant]}>
                      {item.content}
                    </Text>
                  </View>
                </View>
              ) : null}
              {proposalIds.map((pid) => {
                const prop = proposalsById[pid];
                if (!prop) return null;
                return (
                  <View key={pid} style={styles.proposalWrap}>
                    <ProposalCard
                      proposal={prop}
                      onApprove={async (id) => {
                        await onApproveProposal(id);
                        await refreshProposal(id);
                      }}
                      onReject={async (id) => {
                        await onRejectProposal(id);
                        await refreshProposal(id);
                      }}
                    />
                  </View>
                );
              })}
            </View>
          );
        }}
        ListFooterComponent={
          sending ? (
            <View style={[styles.msgWrap, styles.msgWrapAssistant]}>
              <View style={styles.assistantRow}>
                <View style={styles.assistantAvatarWrap}>
                  <View style={styles.assistantMonogram}>
                    <Text style={styles.assistantMonogramText}>S</Text>
                  </View>
                </View>
                <View style={[styles.bubble, styles.bubbleAssistant, styles.typingBubble]}>
                  <ActivityIndicator size="small" color={colors.textSecondary} />
                  <Text style={styles.typingText}>Thinking…</Text>
                </View>
              </View>
            </View>
          ) : errorText ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorText}</Text>
              {onRetry ? (
                <Pressable onPress={onRetry} style={styles.retryBtn}>
                  <Ionicons name="refresh-outline" size={14} color={colors.danger} />
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
            </View>
          ) : undefined
        }
      />

      {quickPrompts?.length || allowSkip ? (
        <View style={styles.quickRow}>
          {allowSkip ? (
            <Pressable
              onPress={() => handleSendText('Skip this question')}
              disabled={sending}
              style={styles.quickChip}
            >
              <Text style={styles.quickChipText}>Skip</Text>
            </Pressable>
          ) : null}
          {quickPrompts?.map((q) => (
            <Pressable
              key={q}
              onPress={() => handleSendText(q)}
              disabled={sending}
              style={styles.quickChip}
            >
              <Text style={styles.quickChipText}>{q}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View
        style={[
          styles.composerBar,
          { paddingBottom: keyboardOpen ? spacing.sm + 2 : Math.max(spacing.sm + 2, insets.bottom) },
        ]}
      >
        <Pressable
          onPress={toggleRecording}
          disabled={sending || transcribing || connectingVoice}
          style={({ pressed }) => [
            styles.micBtn,
            (recorderState.isRecording || liveListening) && styles.micBtnRecording,
            pressed && styles.pressed,
          ]}
          accessibilityLabel={recorderState.isRecording || liveListening ? 'Stop recording' : 'Voice input'}
        >
          {transcribing || connectingVoice ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Ionicons
              name={recorderState.isRecording || liveListening ? 'stop' : 'mic-outline'}
              size={20}
              color={recorderState.isRecording || liveListening ? '#FFFFFF' : colors.textSecondary}
            />
          )}
        </Pressable>

        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={
            liveListening
              ? 'Live voice active… speak now'
              : recorderState.isRecording
                ? 'Listening… tap stop when done'
                : placeholder
          }
          placeholderTextColor={colors.textTertiary}
          style={styles.input}
          multiline
          maxLength={2000}
          returnKeyType="default"
        />

        <Pressable
          onPress={() => handleSendText()}
          disabled={!input.trim() || sending}
          style={({ pressed }) => [
            styles.sendBtn,
            (!input.trim() || sending) && styles.sendBtnDisabled,
            pressed && styles.pressed,
          ]}
          accessibilityLabel="Send message"
        >
          <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statusBannerText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500',
    color: colors.text,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  msgWrap: { maxWidth: '88%', marginBottom: 4 },
  msgWrapUser: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  msgWrapAssistant: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  assistantAvatarWrap: { marginBottom: 2 },
  assistantMonogram: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assistantMonogramText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  emptyChatLogo: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emptyChatHero: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.xs + 2,
  },
  emptyChatTitle: {
    ...typography.title,
    fontSize: 18,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  emptyChatSub: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  bubble: {
    flexShrink: 1,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 3,
    borderRadius: radius.lg,
  },
  bubbleUser: {
    backgroundColor: colors.userBubble,
    borderBottomRightRadius: 4,
  },
  bubbleAssistant: {
    backgroundColor: colors.assistantBubble,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: { ...typography.body },
  bubbleTextUser: { color: '#FFFFFF' },
  bubbleTextAssistant: { color: colors.text },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  typingText: { ...typography.caption, color: colors.textSecondary },
  proposalWrap: { width: 310, maxWidth: '100%', marginTop: 4 },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  errorText: { fontSize: 13, color: colors.danger, flex: 1 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  retryText: { fontSize: 12, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.danger },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
  quickChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickChipText: { fontSize: 12, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500', color: colors.text },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  micBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnRecording: { backgroundColor: colors.danger },
  input: {
    flex: 1,
    minHeight: 38,
    maxHeight: 110,
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'ios' ? 9 : 7,
    paddingBottom: Platform.OS === 'ios' ? 9 : 7,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: colors.textTertiary },
  pressed: { opacity: 0.75 },
});
