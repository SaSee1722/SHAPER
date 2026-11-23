export interface ServerConfig {
  host: string;
  port: number;
  clientToken: string | null;
  rateLimitPerMinute: number;
  llm: {
    apiKey: string | null;
    baseUrl: string;
    model: string;
    reasoningEffort: string | null;
    timeoutMs: number;
  };
  transcription: { apiKey: string | null; baseUrl: string; model: string | null };
  livekit: {
    url: string | null;
    apiKey: string | null;
    apiSecret: string | null;
    sttModel: string;
  };
  fdcApiKey: string;
}

const trimSlash = (s: string) => s.replace(/\/+$/, '');

function defaultBaseUrl(model: string, apiKey: string | null): string {
  if (model.startsWith('gemini') || apiKey?.startsWith('AIza') || apiKey?.startsWith('AQ.')) {
    return 'https://generativelanguage.googleapis.com/v1beta/openai';
  }
  return 'https://api.openai.com/v1';
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const llmKey = env.LLM_API_KEY?.trim() || null;
  const llmModel = env.LLM_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const llmBase = trimSlash(env.LLM_BASE_URL?.trim() || defaultBaseUrl(llmModel, llmKey));
  return {
    host: env.HOST || '0.0.0.0',
    port: Number(env.PORT || 8787),
    clientToken: env.APP_CLIENT_TOKEN?.trim() || null,
    rateLimitPerMinute: Number(env.RATE_LIMIT_PER_MINUTE || 60),
    llm: {
      apiKey: llmKey,
      baseUrl: llmBase,
      model: llmModel,
      reasoningEffort: env.LLM_REASONING_EFFORT?.trim() || null,
      timeoutMs: Number(env.LLM_TIMEOUT_MS || 45_000),
    },
    transcription: {
      apiKey: env.TRANSCRIBE_API_KEY?.trim() || llmKey,
      baseUrl: trimSlash(env.TRANSCRIBE_BASE_URL?.trim() || llmBase),
      model: env.TRANSCRIBE_MODEL?.trim() || null,
    },
    livekit: {
      url: env.LIVEKIT_URL?.trim() || null,
      apiKey: env.LIVEKIT_API_KEY?.trim() || null,
      apiSecret: env.LIVEKIT_API_SECRET?.trim() || null,
      sttModel: env.LIVEKIT_STT_MODEL?.trim() || 'deepgram/nova-3:multi',
    },
    fdcApiKey: env.FDC_API_KEY?.trim() || 'DEMO_KEY',
  };
}
