import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatThread } from '@/components/ChatThread';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, radius, spacing } from '@/constants/theme';
import {
  createConversation,
  getOrCreateConversation,
  listMessages,
} from '@/database/repositories';
import { runAssistantTurn } from '@/services/ai/assistantService';
import type { AssistantMode } from '@/services/ai/contextBuilder';
import { useAppStore } from '@/store/useAppStore';
import type { ChatMessage } from '@/types';
import { errorMessage } from '@/utils/misc';

const ONBOARDING_BOOT_PROMPT =
  'Start first-time onboarding. Greet the user warmly, briefly explain that you will ask a few quick questions one at a time to understand their lifestyle and shape a realistic schedule (and they can skip any question), then ask the first Phase 1 question (their preferred name).';

export function AssistantScreen() {
  const {
    user,
    backendHealth,
    pendingAssistantPrompt,
    setPendingAssistantPrompt,
    refreshAll,
    refreshBackendHealth,
    approveProposal,
    rejectProposal,
  } = useAppStore();

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [mode, setMode] = useState<AssistantMode>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const conv = await getOrCreateConversation('chat');
      const rows = await listMessages(conv.id, 120);
      if (active) {
        setConversationId(conv.id);
        setMessages(rows);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshBackendHealth();
    }, [refreshBackendHealth])
  );

  const sendText = useCallback(
    async (
      text: string,
      overrideMode?: AssistantMode,
      skipAppendUser = false,
      overrideConvId?: string,
      hiddenUserPrompt = false
    ) => {
      const targetMode = overrideMode ?? mode;
      const cid =
        overrideConvId ??
        conversationId ??
        (await getOrCreateConversation(targetMode === 'onboarding' ? 'onboarding' : 'chat')).id;

      setConversationId(cid);
      setSending(true);
      setErrorText(null);
      try {
        if (!skipAppendUser && !hiddenUserPrompt) {
          setMessages((prev) => [
            ...prev,
            {
              id: `temp-${Date.now()}`,
              conversationId: cid,
              role: 'user',
              content: text,
              toolCalls: null,
              toolCallId: null,
              name: null,
              meta: null,
              createdAt: new Date().toISOString(),
            },
          ]);
        }
        const res = await runAssistantTurn({
          conversationId: cid,
          mode: targetMode,
          userText: text,
          hiddenUserPrompt,
          skipAppendUser,
        });
        const updated = await listMessages(cid, 120);
        setMessages(updated);
        if (res.onboardingCompletedNow) {
          setMode('chat');
        }
        if (res.mutatedData || res.onboardingCompletedNow) {
          await refreshAll();
        }
      } catch (err) {
        setErrorText(errorMessage(err));
        const updated = await listMessages(cid, 120);
        setMessages(updated);
      } finally {
        setSending(false);
      }
    },
    [conversationId, mode, refreshAll]
  );

  const startOrResumeOnboarding = useCallback(async () => {
    const conv = await getOrCreateConversation('onboarding');
    const existing = await listMessages(conv.id, 120);
    setMode('onboarding');
    setConversationId(conv.id);
    setMessages(existing);
    setErrorText(null);

    const hasAssistantReply = existing.some((m) => m.role === 'assistant' && Boolean(m.content));
    if (!hasAssistantReply) {
      await sendText(
        ONBOARDING_BOOT_PROMPT,
        'onboarding',
        existing.some((m) => m.meta?.hidden),
        conv.id,
        true
      );
    }
  }, [sendText]);

  const handleRetry = async () => {
    if (sending) return;
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser?.content) {
      await sendText(lastUser.content, mode, true);
    } else if (mode === 'onboarding') {
      await sendText(ONBOARDING_BOOT_PROMPT, 'onboarding', true, undefined, true);
    }
  };

  // Consume one-shot handoff prompts from Today / Reports / Settings.
  useEffect(() => {
    if (!pendingAssistantPrompt || sending) return;
    const prompt = pendingAssistantPrompt;
    setPendingAssistantPrompt(null);
    const timer = setTimeout(() => {
      if (prompt.mode === 'onboarding') {
        void startOrResumeOnboarding();
        return;
      }
      setMode(prompt.mode);
      if (prompt.autoSend) {
        void sendText(prompt.text, prompt.mode);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [pendingAssistantPrompt, sending, sendText, setPendingAssistantPrompt, startOrResumeOnboarding]);

  const startFreshChat = async () => {
    const conv = await createConversation('chat', 'Conversation');
    setMode('chat');
    setConversationId(conv.id);
    setMessages([]);
    setErrorText(null);
  };

  const triggerEveningReview = async () => {
    setMode('review');
    await sendText("Let's do my evening daily review.", 'review');
  };

  const hasAssistantReply = messages.some((m) => m.role === 'assistant' && Boolean(m.content));

  const subtitle =
    mode === 'onboarding'
      ? `Setting up your plan · ${user?.onboardingPhase || 'basic'}`
      : mode === 'review'
        ? 'Evening Check-In'
        : 'AI Assistant';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        subtitle={subtitle}
        title="SHAPER"
        leftIcon="chevron-back"
        onLeftPress={() => router.navigate('/(tabs)')}
        secondaryRightIcon="create-outline"
        onSecondaryRightPress={startFreshChat}
        rightIcon="settings-outline"
        onRightPress={() => router.push('/settings')}
      />

      {user && !user.onboardingCompleted && mode !== 'onboarding' ? (
        <Pressable
          onPress={() => void startOrResumeOnboarding()}
          disabled={sending}
          style={({ pressed }) => [styles.setupBanner, pressed && { opacity: 0.8 }]}
        >
          <View style={styles.setupBannerLeft}>
            <Ionicons name="sparkles-outline" size={16} color={colors.text} />
            <Text style={styles.setupBannerText}>
              {user.onboardingPhase !== 'basic'
                ? 'Continue setting up your daily schedule'
                : 'Set up your daily schedule with AI'}
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={15} color={colors.text} />
        </Pressable>
      ) : null}

      <ChatThread
        messages={messages}
        sending={sending}
        errorText={errorText}
        allowSkip={mode === 'onboarding' && hasAssistantReply && !sending}
        backendReachable={backendHealth ? backendHealth.reachable : true}
        backendConfigured={backendHealth ? backendHealth.aiConfigured : true}
        livekitConfigured={Boolean(backendHealth?.livekitConfigured)}
        onOpenSettings={() => router.push('/settings')}
        onRetry={handleRetry}
        quickPrompts={
          messages.length === 0 && mode === 'chat'
            ? [
                ...(user && !user.onboardingCompleted ? ['Start lifestyle setup'] : []),
                'Plan my remaining day',
                'How am I progressing this week?',
                'Evening review',
              ]
            : undefined
        }
        onSend={async (text) => {
          const lower = text.toLowerCase();
          if (lower === 'start lifestyle setup') {
            await startOrResumeOnboarding();
          } else if (lower === 'evening review') {
            await triggerEveningReview();
          } else {
            await sendText(text);
          }
        }}
        onApproveProposal={async (id) => {
          await approveProposal(id);
          await sendText(
            mode === 'onboarding'
              ? 'I approved the weekly plan. Please finish setting up my schedule!'
              : 'I approved and applied the proposed changes. Let me know if anything else is needed.'
          );
        }}
        onRejectProposal={async (id) => {
          await rejectProposal(id);
          await sendText(
            mode === 'onboarding'
              ? 'I would like to adjust the proposed plan before activating it.'
              : 'I declined that proposal. Can we try a different option?'
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  setupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.text,
  },
  setupBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  setupBannerText: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
});
