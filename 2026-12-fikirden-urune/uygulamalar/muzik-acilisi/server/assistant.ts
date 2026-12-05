import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { ASSISTANT_SYSTEM, AssistantWire, sanitizeAssistantOutput, songSummary } from '../src/core/commands/schema';
import type { SongState } from '../src/core/song';

export type ClaudeCall = (system: string, user: string) => Promise<unknown>;
export interface AssistantDeps {
  apiKey: string | undefined;
  call: ClaudeCall;
}
export interface AssistantResponse {
  status: number;
  body: unknown;
}

const MAX_TEXT = 500;
const MAX_BODY_BYTES = 64 * 1024;

const isSong = (v: unknown): v is SongState =>
  typeof v === 'object' && v !== null && Array.isArray((v as SongState).channels);

/** /api/assistant isteğini işler; Claude çağrısı enjekte edilir (test edilebilir) */
export async function handleAssistant(body: unknown, deps: AssistantDeps): Promise<AssistantResponse> {
  if (!deps.apiKey) return { status: 503, body: { error: 'no-key' } };
  const { text, song, applied } = (body ?? {}) as { text?: unknown; song?: unknown; applied?: unknown };
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT || !isSong(song)) {
    return { status: 400, body: { error: 'bad-request' } };
  }
  const done = Array.isArray(applied) ? applied.filter((a): a is string => typeof a === 'string').slice(0, 20) : [];
  const user = [
    `Parçanın şu anki durumu:\n${songSummary(song)}`,
    `Kullanıcının tam isteği: ${text.trim()}`,
    done.length
      ? `Kural motoru bu kısımları zaten uyguladı (tekrarlama, sadece kalanı yap): ${done.join('; ')}`
      : 'Kural motoru bu isteğin hiçbir kısmını uygulayamadı.',
  ].join('\n\n');
  try {
    const out = sanitizeAssistantOutput(await deps.call(ASSISTANT_SYSTEM, user));
    return { status: 200, body: out };
  } catch (e) {
    return { status: 502, body: { error: 'assistant-failed', message: e instanceof Error ? e.message : String(e) } };
  }
}

/**
 * Gerçek Claude çağrısı: yapılandırılmış çıktı (JSON şeması) ile tek istek.
 * `parse` yerine `create` + elle JSON okuma: tek bir hatalı alan tüm yanıtı düşürmesin (sanitize eder),
 * ret (refusal) durumunda da anlaşılır Türkçe mesaj verilebilsin.
 */
export function createClaudeCall(apiKey: string): ClaudeCall {
  const client = new Anthropic({ apiKey, timeout: 30_000, maxRetries: 1 });
  return async (system, user) => {
    const response = await client.messages.create({
      model: 'claude-opus-5',
      max_tokens: 16000,
      output_config: { format: zodOutputFormat(AssistantWire), effort: 'low' },
      system,
      messages: [{ role: 'user', content: user }],
    });
    if (response.stop_reason === 'refusal') throw new Error('Asistan bu isteği yanıtlamadı.');
    if (response.stop_reason === 'max_tokens') throw new Error('Asistanın yanıtı yarıda kesildi.');
    const text = response.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') throw new Error('Asistan yanıt vermedi.');
    try {
      return JSON.parse(text.text);
    } catch {
      throw new Error('Asistanın yanıtı okunamadı.');
    }
  };
}

/** Başka sitelerin tarayıcı üzerinden API anahtarını kullanmasını engeller. Uygunsa null, değilse HTTP kodu. */
export function checkRequest(r: {
  method?: string;
  contentType?: string;
  origin?: string;
  host?: string;
  secFetchSite?: string;
}): number | null {
  if (r.method !== 'POST') return 405;
  // application/json zorunlu: basit (preflight'sız) çapraz site isteklerini dışarıda bırakır
  if (!r.contentType?.toLowerCase().startsWith('application/json')) return 415;
  if (r.secFetchSite && r.secFetchSite !== 'same-origin' && r.secFetchSite !== 'none') return 403;
  if (r.origin && r.host) {
    try {
      if (new URL(r.origin).host !== r.host) return 403;
    } catch {
      return 403;
    }
  }
  return null;
}

function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        resolve(undefined);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      // Parçaları birleştirip tek seferde çöz: Türkçe karakterler parça sınırında bölünmesin
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { resolve(undefined); }
    });
    req.on('error', () => resolve(undefined));
    req.on('aborted', () => resolve(undefined));
  });
}

/** Vite geliştirme sunucusuna /api/assistant uç noktasını ekler. API anahtarı sunucuda kalır, tarayıcıya gitmez. */
export function assistantPlugin(apiKey: string | undefined): Plugin {
  const deps: AssistantDeps = { apiKey, call: apiKey ? createClaudeCall(apiKey) : async () => undefined };
  return {
    name: 'musicai-assistant',
    configureServer(server) {
      server.middlewares.use('/api/assistant', async (req: IncomingMessage, res: ServerResponse) => {
        if (req.method === 'GET') {
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ available: Boolean(apiKey) }));
          return;
        }
        const refused = checkRequest({
          method: req.method,
          contentType: req.headers['content-type'],
          origin: req.headers.origin,
          host: req.headers.host,
          secFetchSite: req.headers['sec-fetch-site'] as string | undefined,
        });
        if (refused) { res.statusCode = refused; res.end(); return; }
        const result = await handleAssistant(await readJson(req), deps);
        res.statusCode = result.status;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(result.body));
      });
    },
  };
}
