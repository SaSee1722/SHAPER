/**
 * SHAPER secure AI backend.
 *
 * The mobile app never sees provider API keys. It talks to this service, which
 * forwards requests to any OpenAI-compatible LLM provider (OpenAI, Google Gemini's
 * OpenAI-compatible endpoint, OpenRouter, Groq, Together, a local Ollama, ...).
 *
 * Tool *execution* happens on the device (user data lives in on-device SQLite).
 * This server only relays the model's tool calls back to the app.
 *
 * Run:  node --env-file-if-exists=.env src/index.ts   (Node >= 22.18 / 24)
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { loadConfig, type ServerConfig } from './config.ts';
import { createLiveKitVoiceSession, isLiveKitConfigured } from './livekitVoice.ts';
import { SAFETY_POLICY } from './safety.ts';

const config = loadConfig();

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

class HttpError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type, authorization, x-shaper-client, x-audio-filename',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
  });
  res.end(payload);
}

async function readBody(req: IncomingMessage, limitBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limitBytes) throw new HttpError(413, `Request body exceeds ${limitBytes} bytes`);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

async function readJson<T>(req: IncomingMessage, limitBytes: number): Promise<T> {
  const raw = await readBody(req, limitBytes);
  try {
    return JSON.parse(raw.toString('utf8')) as T;
  } catch {
    throw new HttpError(400, 'Body must be valid JSON');
  }
}

// Basic per-IP fixed-window rate limiting (in-memory; replace with Redis in multi-instance deploys).
const hits = new Map<string, { count: number; windowStart: number }>();
function rateLimit(req: IncomingMessage, cfg: ServerConfig) {
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || now - entry.windowStart > 60_000) {
    hits.set(ip, { count: 1, windowStart: now });
    return;
  }
  entry.count += 1;
  if (entry.count > cfg.rateLimitPerMinute) throw new HttpError(429, 'Too many requests, slow down.');
}

function authorize(req: IncomingMessage, cfg: ServerConfig) {
  if (!cfg.clientToken) return;
  const header = req.headers['authorization'];
  if (header !== `Bearer ${cfg.clientToken}`) throw new HttpError(401, 'Invalid or missing client token');
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------

interface ChatRequest {
  messages: Array<Record<string, unknown>>;
  tools?: Array<Record<string, unknown>>;
  tool_choice?: unknown;
  temperature?: number;
  max_tokens?: number;
  response_format?: unknown;
}

async function handleChat(req: IncomingMessage, res: ServerResponse) {
  if (!config.llm.apiKey) {
    throw new HttpError(503, 'AI provider is not configured on the server (LLM_API_KEY missing).');
  }
  const body = await readJson<ChatRequest>(req, 1_500_000);
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    throw new HttpError(400, '`messages` must be a non-empty array');
  }
  if (body.messages.length > 300) throw new HttpError(400, 'Too many messages in a single request');
  if (body.tools && (!Array.isArray(body.tools) || body.tools.length > 64)) {
    throw new HttpError(400, '`tools` must be an array of at most 64 tool definitions');
  }

  const upstreamBody: Record<string, unknown> = {
    model: config.llm.model,
    messages: [{ role: 'system', content: SAFETY_POLICY }, ...body.messages],
    temperature: clamp(body.temperature ?? 0.6, 0, 1.5),
  };
  if (config.llm.reasoningEffort) upstreamBody.reasoning_effort = config.llm.reasoningEffort;
  if (body.max_tokens) upstreamBody.max_tokens = clamp(body.max_tokens, 64, 8192);
  if (body.tools?.length) {
    upstreamBody.tools = body.tools;
    upstreamBody.tool_choice = body.tool_choice ?? 'auto';
  }
  if (body.response_format) upstreamBody.response_format = body.response_format;

  const started = Date.now();
  const upstream = await fetchWithTimeout(
    `${config.llm.baseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${config.llm.apiKey}` },
      body: JSON.stringify(upstreamBody),
    },
    config.llm.timeoutMs
  );

  const text = await upstream.text();
  if (!upstream.ok) {
    console.error(`[chat] upstream ${upstream.status}: ${text.slice(0, 500)}`);
    throw new HttpError(502, `AI provider error (${upstream.status})`, safeParse(text));
  }
  const data = safeParse(text) as any;
  const choice = data?.choices?.[0];
  if (!choice?.message) throw new HttpError(502, 'AI provider returned an unexpected response');

  console.log(
    `[chat] ${config.llm.model} ${Date.now() - started}ms finish=${choice.finish_reason} tools=${choice.message.tool_calls?.length ?? 0}`
  );
  send(res, 200, {
    message: {
      role: 'assistant',
      content: choice.message.content ?? null,
      tool_calls: choice.message.tool_calls ?? undefined,
    },
    finish_reason: choice.finish_reason,
    usage: data.usage,
    model: data.model ?? config.llm.model,
  });
}

function isGeminiProvider() {
  return (
    config.llm.baseUrl.includes('generativelanguage.googleapis.com') ||
    Boolean(config.llm.apiKey?.startsWith('AIza') || config.llm.apiKey?.startsWith('AQ.'))
  );
}

async function handleTranscribe(req: IncomingMessage, res: ServerResponse) {
  const useOpenAICompat = Boolean(config.transcription.apiKey && config.transcription.model);
  const useGeminiNative = !useOpenAICompat && Boolean(config.llm.apiKey) && isGeminiProvider();

  if (!useOpenAICompat && !useGeminiNative) {
    throw new HttpError(503, 'Voice transcription is not configured on the server.');
  }

  const audio = await readBody(req, 20 * 1024 * 1024);
  if (audio.length < 1000) throw new HttpError(400, 'Audio recording is empty or too short');
  const filename = String(req.headers['x-audio-filename'] || 'recording.m4a').replace(/[^\w.\-]/g, '');
  const rawMime = String(req.headers['content-type'] || 'audio/mp4').split(';')[0].trim();

  if (useGeminiNative) {
    // Gemini expects standard IANA audio MIME types like audio/mp4 (rather than audio/m4a).
    const mime = rawMime === 'audio/m4a' || rawMime === 'audio/x-m4a' ? 'audio/mp4' : rawMime;
    const model = config.transcription.model || 'gemini-3.5-transcribe';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const upstream = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': config.llm.apiKey!,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Transcribe the exact spoken words in this audio. Output only the plain transcript text with normal punctuation. If there is no intelligible human speech, output an empty string.',
                },
                {
                  inline_data: {
                    mime_type: mime,
                    data: audio.toString('base64'),
                  },
                },
              ],
            },
          ],
        }),
      },
      60_000
    );
    const text = await upstream.text();
    if (!upstream.ok) {
      console.error(`[transcribe-gemini] upstream ${upstream.status}: ${text.slice(0, 500)}`);
      throw new HttpError(502, `Transcription provider error (${upstream.status})`);
    }
    const data = safeParse(text) as any;
    const parts = data?.candidates?.[0]?.content?.parts;
    const transcript = Array.isArray(parts)
      ? parts.map((p: any) => (typeof p?.text === 'string' ? p.text : '')).join(' ').trim()
      : '';
    return send(res, 200, { text: transcript });
  }

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: rawMime }), filename);
  form.append('model', config.transcription.model!);
  form.append('response_format', 'json');

  const upstream = await fetchWithTimeout(`${config.transcription.baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${config.transcription.apiKey}` },
    body: form,
  }, 60_000);
  const text = await upstream.text();
  if (!upstream.ok) {
    console.error(`[transcribe] upstream ${upstream.status}: ${text.slice(0, 500)}`);
    throw new HttpError(502, `Transcription provider error (${upstream.status})`);
  }
  const data = safeParse(text) as any;
  send(res, 200, { text: String(data?.text ?? '').trim() });
}

/**
 * Nutrition lookup backed by USDA FoodData Central (https://fdc.nal.usda.gov/).
 * Returns per-100g macro values taken directly from the database — never invented.
 */
async function handleNutrition(url: URL, res: ServerResponse) {
  const query = (url.searchParams.get('query') || '').trim();
  if (query.length < 2 || query.length > 100) throw new HttpError(400, '`query` must be 2-100 characters');

  const endpoint = new URL('https://api.nal.usda.gov/fdc/v1/foods/search');
  endpoint.searchParams.set('api_key', config.fdcApiKey);
  endpoint.searchParams.set('query', query);
  endpoint.searchParams.set('pageSize', '5');
  endpoint.searchParams.set('dataType', 'Foundation,SR Legacy,Survey (FNDDS)');

  const upstream = await fetchWithTimeout(endpoint.toString(), { method: 'GET' }, 15_000);
  if (!upstream.ok) throw new HttpError(502, `Nutrition database error (${upstream.status})`);
  const data = (await upstream.json()) as any;

  const pick = (nutrients: any[], ...names: string[]) => {
    const n = nutrients.find((x) => names.some((name) => String(x.nutrientName).toLowerCase().startsWith(name)));
    return n ? { value: Number(n.value), unit: String(n.unitName).toLowerCase() } : null;
  };

  const foods = (data.foods ?? []).map((f: any) => {
    const nutrients = f.foodNutrients ?? [];
    return {
      fdcId: f.fdcId,
      description: f.description,
      dataType: f.dataType,
      per: '100 g',
      energyKcal: pick(nutrients, 'energy')?.value ?? null,
      protein: pick(nutrients, 'protein'),
      carbohydrate: pick(nutrients, 'carbohydrate, by difference', 'carbohydrate'),
      fat: pick(nutrients, 'total lipid (fat)', 'total fat'),
      fiber: pick(nutrients, 'fiber, total dietary', 'fiber'),
    };
  });
  send(res, 200, { source: 'USDA FoodData Central', query, foods });
}

async function handleLiveKitToken(res: ServerResponse) {
  if (!isLiveKitConfigured(config)) {
    throw new HttpError(503, 'LiveKit is not configured on the server (LIVEKIT_URL/KEY/SECRET missing).');
  }
  const roomName = `shaper-voice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const session = await createLiveKitVoiceSession(roomName, config);
  send(res, 200, {
    url: session.url,
    token: session.userToken,
    roomName: session.roomName,
    sttModel: config.livekit.sttModel,
  });
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  try {
    if (req.method === 'OPTIONS') return send(res, 204, {});
    if (req.method === 'GET' && url.pathname === '/health') {
      const livekitReady = isLiveKitConfigured(config);
      return send(res, 200, {
        ok: true,
        service: 'shaper-ai-backend',
        ai: { configured: Boolean(config.llm.apiKey), model: config.llm.apiKey ? config.llm.model : null },
        transcription: {
          configured: Boolean(
            livekitReady ||
            (config.transcription.apiKey && config.transcription.model) ||
            (config.llm.apiKey && isGeminiProvider())
          ),
        },
        livekit: {
          configured: livekitReady,
          sttModel: livekitReady ? config.livekit.sttModel : null,
        },
        nutrition: { source: 'USDA FoodData Central', usingDemoKey: config.fdcApiKey === 'DEMO_KEY' },
        requiresClientToken: Boolean(config.clientToken),
      });
    }

    rateLimit(req, config);
    authorize(req, config);

    if (req.method === 'POST' && url.pathname === '/v1/chat') return await handleChat(req, res);
    if (req.method === 'POST' && url.pathname === '/v1/livekit/token') return await handleLiveKitToken(res);
    if (req.method === 'POST' && url.pathname === '/v1/transcribe') return await handleTranscribe(req, res);
    if (req.method === 'GET' && url.pathname === '/v1/nutrition') return await handleNutrition(url, res);

    throw new HttpError(404, 'Not found');
  } catch (err) {
    if (err instanceof HttpError) {
      return send(res, err.status, { error: { message: err.message, details: err.details } });
    }
    const message = err instanceof Error && err.name === 'AbortError' ? 'Upstream request timed out' : 'Internal server error';
    console.error('[server]', err);
    send(res, err instanceof Error && err.name === 'AbortError' ? 504 : 500, { error: { message } });
  }
});

server.listen(config.port, config.host, () => {
  console.log(`SHAPER AI backend listening on http://${config.host}:${config.port}`);
  console.log(`  LLM: ${config.llm.apiKey ? `${config.llm.model} @ ${config.llm.baseUrl}` : 'NOT CONFIGURED (set LLM_API_KEY)'}`);
  console.log(`  Transcription: ${config.transcription.apiKey && config.transcription.model ? config.transcription.model : 'not configured'}`);
  console.log(`  Client token required: ${Boolean(config.clientToken)}`);
});

// ---------------------------------------------------------------------------

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number(n) || min));
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.slice(0, 500);
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
