import {
  appendMessage,
  listMessages,
} from '@/database/repositories';
import type { ChatMessage } from '@/types';
import { callChatCompletion, type ChatPayloadMessage } from './client';
import { type AssistantMode, buildSystemContext } from './contextBuilder';
import { executeToolCall } from './toolExecutor';
import { ONBOARDING_TOOLS, SHAPER_TOOLS } from './tools';

export interface RunTurnResult {
  assistantMessage: ChatMessage;
  createdProposalIds: string[];
  mutatedData: boolean;
  onboardingCompletedNow: boolean;
}

const MAX_TOOL_ROUNDS = 6;

function toPayloadMessages(systemPrompt: string, history: ChatMessage[]): ChatPayloadMessage[] {
  const mapped: ChatPayloadMessage[] = [{ role: 'system', content: systemPrompt }];
  for (const m of history) {
    if (m.role === 'system') continue;
    const item: ChatPayloadMessage = {
      role: m.role,
      content: m.content,
    };
    if (m.toolCalls?.length) item.tool_calls = m.toolCalls;
    if (m.toolCallId) item.tool_call_id = m.toolCallId;
    if (m.name) item.name = m.name;
    mapped.push(item);
  }
  return mapped;
}

/**
 * Sends a user message (or hidden trigger such as onboarding greeting / daily review kickoff),
 * runs real tool-calling rounds against the backend LLM, persists every message in SQLite,
 * and returns the final assistant reply.
 */
export async function runAssistantTurn(params: {
  conversationId: string;
  mode: AssistantMode;
  userText: string;
  hiddenUserPrompt?: boolean;
  skipAppendUser?: boolean;
}): Promise<RunTurnResult> {
  const { conversationId, mode, userText, hiddenUserPrompt, skipAppendUser } = params;

  if (!skipAppendUser) {
    await appendMessage({
      conversationId,
      role: 'user',
      content: userText,
      toolCalls: null,
      toolCallId: null,
      name: null,
      meta: hiddenUserPrompt ? { hidden: true } : null,
    });
  }

  const createdProposalIds: string[] = [];
  let mutatedData = false;
  let onboardingCompletedNow = false;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const [systemPrompt, history] = await Promise.all([
      buildSystemContext(mode),
      listMessages(conversationId, 80),
    ]);

    const res = await callChatCompletion({
      messages: toPayloadMessages(systemPrompt, history),
      tools: mode === 'onboarding' ? ONBOARDING_TOOLS : SHAPER_TOOLS,
      temperature: mode === 'onboarding' ? 0.5 : 0.6,
    });

    const msg = res.message;
    const hasTools = Boolean(msg.tool_calls && msg.tool_calls.length > 0);

    if (!hasTools) {
      const saved = await appendMessage({
        conversationId,
        role: 'assistant',
        content: msg.content ?? '',
        toolCalls: null,
        toolCallId: null,
        name: null,
        meta: createdProposalIds.length ? { proposalIds: createdProposalIds } : null,
      });
      return {
        assistantMessage: saved,
        createdProposalIds,
        mutatedData,
        onboardingCompletedNow,
      };
    }

    // Persist assistant tool-calling message first so OpenAI message ordering stays valid.
    await appendMessage({
      conversationId,
      role: 'assistant',
      content: msg.content ?? null,
      toolCalls: msg.tool_calls!,
      toolCallId: null,
      name: null,
      meta: null,
    });

    for (const tc of msg.tool_calls!) {
      const result = await executeToolCall(tc.function.name, tc.function.arguments, conversationId);
      if (result.createdProposalId) createdProposalIds.push(result.createdProposalId);
      if (result.mutatedData) mutatedData = true;
      if (result.onboardingCompletedNow) onboardingCompletedNow = true;

      await appendMessage({
        conversationId,
        role: 'tool',
        content: JSON.stringify(result.output),
        toolCalls: null,
        toolCallId: tc.id,
        name: tc.function.name,
        meta: null,
      });
    }
  }

  // Fallback if tool loop hit MAX_TOOL_ROUNDS
  const fallback = await appendMessage({
    conversationId,
    role: 'assistant',
    content: 'I updated your records. Would you like me to summarize the changes?',
    toolCalls: null,
    toolCallId: null,
    name: null,
    meta: createdProposalIds.length ? { proposalIds: createdProposalIds } : null,
  });

  return {
    assistantMessage: fallback,
    createdProposalIds,
    mutatedData,
    onboardingCompletedNow,
  };
}
