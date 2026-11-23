import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import type { ToolCall } from '@/types';
import { getBackendUrl, getClientToken } from './config';

export interface BackendHealth {
  reachable: boolean;
  aiConfigured: boolean;
  model: string | null;
  transcriptionConfigured: boolean;
  livekitConfigured: boolean;
  error?: string;
}

export class AIServiceError extends Error {
  code: 'UNREACHABLE' | 'UNCONFIGURED' | 'UPSTREAM' | 'UNAUTHORIZED';
  constructor(code: AIServiceError['code'], message: string) {
    super(message);
    this.code = code;
  }
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  const baseUrl = await getBackendUrl();
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 30000);
    const res = await fetch(`${baseUrl}/health`, { signal: controller.signal });
    clearTimeout(t);
    if (!res.ok) {
      return {
        reachable: false,
        aiConfigured: false,
        model: null,
        transcriptionConfigured: false,
        livekitConfigured: false,
        error: `Backend responded with HTTP ${res.status}`,
      };
    }
    const data = await res.json();
    return {
      reachable: true,
      aiConfigured: Boolean(data?.ai?.configured),
      model: data?.ai?.model ?? null,
      transcriptionConfigured: Boolean(data?.transcription?.configured),
      livekitConfigured: Boolean(data?.livekit?.configured),
    };
  } catch (err) {
    return {
      reachable: false,
      aiConfigured: false,
      model: null,
      transcriptionConfigured: false,
      livekitConfigured: false,
      error: err instanceof Error ? err.message : 'Cannot reach AI backend',
    };
  }
}

export async function fetchLiveKitToken(): Promise<{ url: string; token: string; roomName: string }> {
  const baseUrl = await getBackendUrl();
  const token = await getClientToken();
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers['authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/v1/livekit/token`, { method: 'POST', headers });
  } catch {
    throw new AIServiceError('UNREACHABLE', `Cannot connect to SHAPER AI backend at ${baseUrl}.`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new AIServiceError(
      res.status === 503 ? 'UNCONFIGURED' : 'UPSTREAM',
      data?.error?.message || `LiveKit token error (${res.status})`
    );
  }
  return data as { url: string; token: string; roomName: string };
}

export interface ChatPayloadMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface ChatCompletionResponse {
  message: {
    role: 'assistant';
    content: string | null;
    tool_calls?: ToolCall[];
  };
  finish_reason?: string;
  model?: string;
}

export async function callChatCompletion(params: {
  messages: ChatPayloadMessage[];
  tools?: unknown[];
  temperature?: number;
  max_tokens?: number;
}): Promise<ChatCompletionResponse> {
  const baseUrl = await getBackendUrl();
  const token = await getClientToken();
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers['authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/v1/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages: params.messages,
        tools: params.tools,
        temperature: params.temperature ?? 0.6,
        max_tokens: params.max_tokens ?? 1200,
      }),
    });
  } catch {
    throw new AIServiceError(
      'UNREACHABLE',
      `Cannot connect to SHAPER AI backend at ${baseUrl}. Make sure the server is running or update the server URL in Settings.`
    );
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data?.error?.message || `AI server error (${res.status})`;
    if (res.status === 503) throw new AIServiceError('UNCONFIGURED', msg);
    if (res.status === 401) throw new AIServiceError('UNAUTHORIZED', msg);
    throw new AIServiceError('UPSTREAM', msg);
  }

  return data as ChatCompletionResponse;
}

export async function transcribeAudioFile(uri: string): Promise<string> {
  const baseUrl = await getBackendUrl();
  const token = await getClientToken();
  const headers: Record<string, string> = {
    'content-type': 'audio/m4a',
    'x-audio-filename': 'voice-input.m4a',
  };
  if (token) headers['authorization'] = `Bearer ${token}`;

  let body: BodyInit;
  if (Platform.OS === 'web') {
    const blobRes = await fetch(uri);
    body = await blobRes.blob();
  } else {
    const file = new File(uri);
    const bytes = await file.bytes();
    body = bytes;
  }

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/v1/transcribe`, { method: 'POST', headers, body });
  } catch {
    throw new AIServiceError('UNREACHABLE', `Cannot connect to SHAPER AI backend at ${baseUrl}.`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new AIServiceError(res.status === 503 ? 'UNCONFIGURED' : 'UPSTREAM', data?.error?.message || 'Transcription failed');
  }
  return String(data?.text ?? '').trim();
}
