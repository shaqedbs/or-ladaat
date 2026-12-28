import { getTopicById, getTopicsBySubject } from '../data/curriculum';
import type { ChildProfile, GradeLevel, Question, Subject } from '../types';
import { gradeLabel, subjectLabel } from '../utils/hebrew';
import { sha256Hex } from '../utils/storage';
import { sanitizeHintNoSpoiler } from './teacherExplainer';

/**
 * Ordered fastest-first for Google AI Studio Free Tier (Dec 2026):
 * Flash-Lite models respond in ~0.8-2.5s (vs 15-30s on 3.8-flash with default medium thinking!).
 */
const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
] as const;

type GeminiSpeedProfile = 'ping' | 'questions' | 'explain';

interface CachedModelEntry {
  keyFingerprint: string;
  model: string;
  savedAt: number;
}

const LEGACY_FAST_CACHE_STORAGE_KEY = 'or_ladaat_gemini_fast_model_v1';
const FAST_CACHE_STORAGE_KEY = 'or_ladaat_gemini_fast_model_v2';
const FAST_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const MAX_SYLLABUS_CHARS = 4000;
const MAX_CUSTOM_REQUEST_CHARS = 600;
const MAX_TOPIC_TITLE_CHARS = 200;
const MAX_CATEGORY_CHARS = 200;
const MAX_EXPLAIN_FIELD_CHARS = 1000;
const MAX_RATE_LIMIT_ATTEMPTS = 2;
const DEFAULT_429_BACKOFF_MS = 1200;
const MAX_429_BACKOFF_MS = 3500;

let memoryModelCache: CachedModelEntry | null = null;

export interface GeminiTestResult {
  ok: boolean;
  modelUsed?: string;
  latencyMs?: number;
  replyHe?: string;
  errorHe?: string;
}

export interface AiSpeakingItem {
  en: string;
  he: string;
  category: string;
  phoneticHintHe?: string;
  minGrade: number;
}

/** Safe string coercer for untrusted AI JSON fields (never calls .trim() on non-strings, never returns '[object Object]'). */
export function asCleanString(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return '';
}

/** Fisher-Yates shuffle returning a new array so the correct answer is never pinned to index 0. */
function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Redacts any API key material (raw, URL-encoded, or known Google key shapes) from error messages and logs. */
export function redactApiKey(text: string, key: string): string {
  let out = typeof text === 'string' ? text : String(text ?? '');
  const cleanKey = (key || '').trim();
  if (cleanKey.length >= 6) {
    out = out.split(cleanKey).join('[REDACTED_API_KEY]');
    const encoded = encodeURIComponent(cleanKey);
    if (encoded !== cleanKey) {
      out = out.split(encoded).join('[REDACTED_API_KEY]');
    }
  }
  out = out
    .replace(/AIza[0-9A-Za-z_-]{16,}/g, '[REDACTED_API_KEY]')
    .replace(/AQ\.[0-9A-Za-z_-]{16,}/g, '[REDACTED_API_KEY]')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED_API_KEY]');
  return out;
}

/** Irreversible 16-hex-char fingerprint of an API key (contains zero raw characters from the key). */
export function keyFingerprint(cleanKey: string): string {
  return sha256Hex(`or-ladaat-gemini-fp-v1:${cleanKey.trim()}`).slice(0, 16);
}

function purgeLegacyKeyCache(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LEGACY_FAST_CACHE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function loadCachedModel(fp: string): CachedModelEntry | null {
  if (
    memoryModelCache &&
    memoryModelCache.keyFingerprint === fp &&
    Date.now() - memoryModelCache.savedAt < FAST_CACHE_TTL_MS
  ) {
    return memoryModelCache;
  }
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(FAST_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedModelEntry;
    if (
      parsed &&
      parsed.keyFingerprint === fp &&
      typeof parsed.model === 'string' &&
      parsed.model &&
      Date.now() - (parsed.savedAt || 0) < FAST_CACHE_TTL_MS
    ) {
      memoryModelCache = parsed;
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveCachedModel(fp: string, model: string): void {
  const entry: CachedModelEntry = { keyFingerprint: fp, model, savedAt: Date.now() };
  memoryModelCache = entry;
  purgeLegacyKeyCache();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(FAST_CACHE_STORAGE_KEY, JSON.stringify(entry));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function clearGeminiModelCache(): void {
  memoryModelCache = null;
  purgeLegacyKeyCache();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(FAST_CACHE_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

function validateGeminiKeyFormat(rawKey: string): string | null {
  const key = rawKey.trim();
  if (!key) {
    return 'לא הוזן מפתח API. הדביקו מפתח חינמי מ-Google AI Studio (מתחיל ב-AQ. או AIzaSy...).';
  }
  if (key.startsWith('sk-')) {
    return 'נראה שהדבקתם מפתח OpenAI (מתחיל ב-sk-). עבור תרגול וניתוח AI יש להדביק מפתח חינמי של Google Gemini מ-aistudio.google.com/apikey (מתחיל ב-AQ. או AIzaSy...).';
  }
  if (key.length < 20) {
    return 'המפתח קצר מדי — ודאו שהעתקתם את המפתח המלא מ-Google AI Studio בלי רווחים חסרים.';
  }
  return null;
}

/**
 * Extracts a clean JSON object or array even if the model wraps it in markdown fences
 * or adds a brief Hebrew sentence before/after the JSON payload.
 */
function extractJsonBlock(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  if (
    (candidate.startsWith('{') && candidate.endsWith('}')) ||
    (candidate.startsWith('[') && candidate.endsWith(']'))
  ) {
    return candidate;
  }
  const firstObj = candidate.indexOf('{');
  const lastObj = candidate.lastIndexOf('}');
  const firstArr = candidate.indexOf('[');
  const lastArr = candidate.lastIndexOf(']');
  if (firstObj !== -1 && lastObj > firstObj && (firstArr === -1 || firstObj < firstArr)) {
    return candidate.slice(firstObj, lastObj + 1);
  }
  if (firstArr !== -1 && lastArr > firstArr) {
    return candidate.slice(firstArr, lastArr + 1);
  }
  return candidate;
}

function parseAiJson<T>(raw: string): T {
  try {
    return JSON.parse(extractJsonBlock(raw)) as T;
  } catch {
    throw new Error('התקבלה תשובה לא מלאה מ-Gemini AI — לחצו שוב כדי לנסות מחדש (זה לרוב מצליח מיד!).');
  }
}

function buildGenerationConfig(
  model: string,
  expectJson: boolean,
  speedProfile: GeminiSpeedProfile,
  includeThinking = true
): Record<string, unknown> | undefined {
  const cfg: Record<string, unknown> = {};
  if (expectJson) {
    cfg.responseMimeType = 'application/json';
  }
  if (speedProfile === 'ping') {
    cfg.maxOutputTokens = 96;
  } else if (speedProfile === 'explain') {
    cfg.maxOutputTokens = 320;
  }

  if (includeThinking) {
    const lower = model.toLowerCase();
    if (/gemini-2\.5/.test(lower)) {
      cfg.thinkingConfig = { thinkingBudget: 0 };
    } else if (/gemini-3\.(1|5|6)/.test(lower)) {
      // 3.5-flash-lite / 3.1-flash-lite / 3.6-flash support MINIMAL (near-instant!) and LOW
      cfg.thinkingConfig = {
        thinkingLevel: speedProfile === 'questions' ? 'LOW' : 'MINIMAL',
      };
    } else if (/gemini-(3\.8|4)/.test(lower)) {
      // 3.8-flash & Gemini 4 accept LOW / MEDIUM / HIGH (MINIMAL returns 400!)
      cfg.thinkingConfig = { thinkingLevel: 'LOW' };
    }
  }

  return Object.keys(cfg).length > 0 ? cfg : undefined;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<{ res: Response } | { timedOut: true } | { userCancelled: true }> {
  if (externalSignal?.aborted) {
    return { userCancelled: true };
  }
  const controller = new AbortController();
  let timedOut = false;
  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    return { res };
  } catch (err) {
    if (externalSignal?.aborted) return { userCancelled: true };
    if (timedOut) return { timedOut: true };
    throw err;
  } finally {
    globalThis.clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

function parseRetryAfterMs(headerVal: string | null): number {
  if (!headerVal) return DEFAULT_429_BACKOFF_MS;
  const trimmed = headerVal.trim();
  const secs = Number(trimmed);
  if (Number.isFinite(secs) && secs >= 0) {
    return Math.max(500, Math.min(MAX_429_BACKOFF_MS, Math.round(secs * 1000)));
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const delta = dateMs - Date.now();
    return Math.max(500, Math.min(MAX_429_BACKOFF_MS, delta));
  }
  return DEFAULT_429_BACKOFF_MS;
}

async function sleepWithAbort(ms: number, externalSignal?: AbortSignal): Promise<boolean> {
  if (externalSignal?.aborted) return false;
  return new Promise<boolean>((resolve) => {
    const onAbort = () => {
      globalThis.clearTimeout(timer);
      resolve(false);
    };
    const timer = globalThis.setTimeout(() => {
      externalSignal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    externalSignal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function postGeminiModel(
  cleanKey: string,
  model: string,
  body: Record<string, unknown>,
  timeoutMs: number,
  externalSignal?: AbortSignal
) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
  return fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey,
      },
      body: JSON.stringify(body),
    },
    timeoutMs,
    externalSignal
  );
}

/** Dynamically discover active fast text-generation models available on this account! */
async function discoverAccountGeminiModels(
  cleanKey: string,
  exclude: Set<string>,
  externalSignal?: AbortSignal
): Promise<string[]> {
  try {
    const first = await fetchWithTimeout(
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',
      {
        method: 'GET',
        headers: { 'x-goog-api-key': cleanKey },
      },
      7000,
      externalSignal
    );
    if (!('res' in first)) return [];
    const res = first.res;
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    const blockedRe =
      /(tts|image|imagen|veo|embed|live|transcribe|robotics|aqa|audio|computer-use|deep-research|vision|bisect|learnlm)/i;

    const candidates = (data.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => asCleanString(m.name).replace(/^models\//, ''))
      .filter((id) => id && !exclude.has(id) && !blockedRe.test(id) && /^(gemini|gemma)-/i.test(id));

    // Prefer Flash-Lite & fast Flash models first so latency stays 1-3 seconds!
    const scoreModel = (id: string): number => {
      let s = 0;
      if (/flash-lite/i.test(id)) s += 75;
      else if (/flash/i.test(id)) s += 50;
      if (/hydrogen/i.test(id)) s += 42;
      if (/gemini-3\.5/i.test(id)) s += 28;
      else if (/gemini-3\.6/i.test(id)) s += 26;
      else if (/gemini-3\.1/i.test(id)) s += 24;
      else if (/gemini-3\.8/i.test(id)) s += 20;
      else if (/gemini-4/i.test(id)) s += 18;
      else if (/gemma/i.test(id)) s += 10;
      if (/preview|exp/i.test(id)) s -= 8;
      if (/pro|argon|carbon|neon|ultra/i.test(id)) s -= 30;
      return s;
    };

    return candidates.sort((a, b) => scoreModel(b) - scoreModel(a)).slice(0, 5);
  } catch {
    return [];
  }
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

function extractAnswerText(data: { candidates?: { content?: { parts?: GeminiPart[] } }[] }): string {
  const parts = data.candidates?.[0]?.content?.parts || [];
  // Filter out Gemini 3 internal thought parts so reasoning never pollutes Hebrew text or JSON!
  const nonThought = parts
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text || '')
    .join('')
    .trim();
  if (nonThought) return nonThought;
  return parts
    .map((p) => p.text || '')
    .join('')
    .trim();
}

async function callGeminiWithMeta(
  apiKey: string,
  prompt: string,
  expectJson = false,
  speedProfile: GeminiSpeedProfile = expectJson ? 'questions' : 'explain',
  externalSignal?: AbortSignal
): Promise<{ text: string; modelUsed: string }> {
  const keyErr = validateGeminiKeyFormat(apiKey);
  if (keyErr) throw new Error(keyErr);

  const cleanKey = apiKey.trim();
  const fp = keyFingerprint(cleanKey);
  const cached = loadCachedModel(fp);

  const initialQueue: string[] = [];
  if (cached?.model) {
    initialQueue.push(cached.model);
  }
  for (const m of GEMINI_MODELS) {
    if (!initialQueue.includes(m)) initialQueue.push(m);
  }

  const perRequestTimeoutMs =
    speedProfile === 'ping' ? 9000 : speedProfile === 'explain' ? 14000 : 18000;

  const tried = new Set<string>();
  let discoveredOnce = false;
  let rateLimitHits = 0;
  let lastError = 'לא הצלחנו להתחבר לשרתי Gemini כרגע.';
  let idx = 0;

  while (idx < initialQueue.length) {
    if (externalSignal?.aborted) {
      throw new Error('הבקשה בוטלה.');
    }
    const model = initialQueue[idx++];
    if (tried.has(model)) continue;
    tried.add(model);

    const buildBody = (withThinking: boolean, allowJsonMime = expectJson): Record<string, unknown> => {
      const body: Record<string, unknown> = {
        contents: [{ parts: [{ text: prompt }] }],
      };
      const genCfg = buildGenerationConfig(model, allowJsonMime, speedProfile, withThinking);
      if (genCfg) body.generationConfig = genCfg;
      return body;
    };

    const runAttempt = async (withThinking: boolean, allowJsonMime = expectJson) => {
      try {
        return await postGeminiModel(
          cleanKey,
          model,
          buildBody(withThinking, allowJsonMime),
          perRequestTimeoutMs,
          externalSignal
        );
      } catch {
        return null;
      }
    };

    const attempt = await runAttempt(true);

    if (!attempt) {
      throw new Error('אין חיבור אינטרנט כרגע או שהגישה ל-generativelanguage.googleapis.com חסומה ברשת.');
    }

    if ('userCancelled' in attempt) {
      throw new Error('הבקשה בוטלה.');
    }
    if ('timedOut' in attempt) {
      lastError = `מודל ${model} הגיב לאט מדי — עובר מיד למודל מהיר יותר...`;
      continue;
    }

    let res = attempt.res;

    // Self-heal HTTP 400 if a specific model rejects thinkingConfig or responseMimeType parameters
    if (res.status === 400) {
      let detail400 = '';
      try {
        const clone = res.clone();
        const errJson = (await clone.json()) as { error?: { message?: string } };
        detail400 = redactApiKey(asCleanString(errJson.error?.message), cleanKey);
      } catch {
        // ignore
      }
      if (/thinking|generationConfig|responseMimeType|INVALID_ARGUMENT/i.test(detail400)) {
        const dropJsonMime = /responseMimeType|json|mime|generationConfig/i.test(detail400);
        const cleanAttempt = await runAttempt(false, !dropJsonMime && expectJson);
        if (cleanAttempt && 'userCancelled' in cleanAttempt) throw new Error('הבקשה בוטלה.');
        if (cleanAttempt && 'res' in cleanAttempt) {
          res = cleanAttempt.res;
        }
      }
    }

    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: GeminiPart[] } }[];
      };
      const text = extractAnswerText(data);
      if (text) {
        saveCachedModel(fp, model);
        return { text, modelUsed: model };
      }
      lastError = 'התקבלה תשובה ריקה מהמודל — עובר למודל הבא...';
      continue;
    }

    let detail = '';
    try {
      const errJson = (await res.json()) as { error?: { message?: string; status?: string } };
      detail = redactApiKey(asCleanString(errJson.error?.message), cleanKey);
    } catch {
      // ignore
    }

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      if (/API_KEY_INVALID|API key not valid|expired/i.test(detail)) {
        clearGeminiModelCache();
        throw new Error(
          'מפתח ה-Gemini API אינו תקין או שפג תוקפו. צרו מפתח חינמי חדש ב-aistudio.google.com/apikey והדביקו אותו כאן.'
        );
      }
      if (/Generative Language API has not been used|not enabled/i.test(detail)) {
        throw new Error(
          'יש להפעיל את Generative Language API בחשבון Google Cloud / AI Studio, או ליצור מפתח חדש ישירות ב-aistudio.google.com/apikey.'
        );
      }
      if (/not found|not supported|unsupported/i.test(detail) && res.status === 400) {
        lastError = `מודל ${model} אינו נתמך בבקשה זו — עובר למודל הבא...`;
        continue;
      }
      if ((res.status === 401 || res.status === 403) && tried.size < 2 && !/PERMISSION_DENIED/i.test(detail)) {
        lastError = redactApiKey(
          `שגיאת הרשאה (${res.status}): ${detail || 'בדקו שמפתח ה-Gemini תקין ופעיל.'}`,
          cleanKey
        );
        continue;
      }
      throw new Error(
        redactApiKey(
          `שגיאת הרשאה (${res.status}): ${detail || 'בדקו שמפתח ה-Gemini תקין ופעיל.'}`,
          cleanKey
        )
      );
    }

    if (res.status === 404) {
      lastError = `מודל ${model} לא זמין בחשבון זה — עובר למודל הבא...`;
      if (idx >= initialQueue.length && !discoveredOnce) {
        discoveredOnce = true;
        const dynamicModels = await discoverAccountGeminiModels(cleanKey, tried, externalSignal);
        initialQueue.push(...dynamicModels);
      }
      continue;
    }

    if (res.status === 429) {
      rateLimitHits += 1;
      const quotaMsg = 'חרגתם ממכסת הבקשות החינמית לדקה ב-Gemini — המתינו כדקה ונסו שוב.';
      if (rateLimitHits >= MAX_RATE_LIMIT_ATTEMPTS) {
        throw new Error(quotaMsg);
      }
      lastError = quotaMsg;
      const retryDelayMs = parseRetryAfterMs(res.headers?.get('Retry-After') ?? null);
      const slept = await sleepWithAbort(retryDelayMs, externalSignal);
      if (!slept) {
        throw new Error('הבקשה בוטלה.');
      }
      continue;
    }

    if (res.status === 503 || res.status === 500) {
      lastError = `שרת המודל ${model} עמוס זמנית (${res.status}) — מנסה מודל מהיר אחר...`;
      if (idx >= initialQueue.length && !discoveredOnce) {
        discoveredOnce = true;
        const dynamicModels = await discoverAccountGeminiModels(cleanKey, tried, externalSignal);
        initialQueue.push(...dynamicModels);
      }
      continue;
    }

    lastError = redactApiKey(`שגיאת שרת Gemini (${res.status})${detail ? `: ${detail}` : ''}`, cleanKey);
  }

  throw new Error(redactApiKey(lastError, cleanKey));
}

async function callGemini(
  apiKey: string,
  prompt: string,
  expectJson = false,
  speedProfile: GeminiSpeedProfile = expectJson ? 'questions' : 'explain',
  externalSignal?: AbortSignal
): Promise<string> {
  const { text } = await callGeminiWithMeta(apiKey, prompt, expectJson, speedProfile, externalSignal);
  return text;
}

function normalizeAiQuestionOptions(
  rawOptions: unknown,
  rawCorrect: unknown
): { options: string[]; correctAnswer: string } {
  if (!Array.isArray(rawOptions)) {
    return { options: [], correctAnswer: '' };
  }
  const cleanOpts = Array.from(new Set(rawOptions.map((o) => asCleanString(o)).filter(Boolean)));
  if (cleanOpts.length < 2) {
    return { options: [], correctAnswer: '' };
  }

  let correct = asCleanString(rawCorrect);
  if (!cleanOpts.includes(correct)) {
    const asIdx = correct !== '' ? Number(correct) : NaN;
    if (Number.isInteger(asIdx) && asIdx >= 0 && asIdx < cleanOpts.length) {
      correct = cleanOpts[asIdx];
    } else {
      const fuzzy = correct
        ? cleanOpts.find((o) => o.toLowerCase() === correct.toLowerCase())
        : undefined;
      if (fuzzy) {
        correct = fuzzy;
      } else if (correct) {
        if (cleanOpts.length < 4) {
          cleanOpts.push(correct);
        } else {
          cleanOpts[cleanOpts.length - 1] = correct;
        }
      } else {
        correct = cleanOpts[0] || '';
      }
    }
  }

  if (!correct || !cleanOpts.includes(correct) || cleanOpts.length < 2) {
    return { options: [], correctAnswer: '' };
  }

  return {
    options: shuffleArray(cleanOpts),
    correctAnswer: correct,
  };
}

function sanitizeAiHints(
  rawHints: unknown,
  correctAnswer: string,
  childForGender: ChildProfile,
  fallbacks: [string, string]
): [string, string] {
  const list = Array.isArray(rawHints) ? rawHints.map((h) => asCleanString(h)).filter(Boolean) : [];
  const h1 = sanitizeHintNoSpoiler(list[0] || fallbacks[0], correctAnswer, childForGender);
  const h2 = sanitizeHintNoSpoiler(list[1] || fallbacks[1], correctAnswer, childForGender);
  return [h1, h2];
}

/** Live ultra-fast connection diagnostic for Parent Zone (~1-2s on Flash-Lite!). */
export async function testGeminiConnection(
  apiKey: string,
  externalSignal?: AbortSignal
): Promise<GeminiTestResult> {
  const formatErr = validateGeminiKeyFormat(apiKey);
  if (formatErr) {
    return { ok: false, errorHe: formatErr };
  }
  const started = Date.now();
  try {
    const { text, modelUsed } = await callGeminiWithMeta(
      apiKey,
      'ענה במשפט קצר ושמח אחד בעברית בלבד (עד 10 מילים): החיבור לבינה המלאכותית של אור לדעת עובד בהצלחה!',
      false,
      'ping',
      externalSignal
    );
    return {
      ok: true,
      modelUsed,
      latencyMs: Date.now() - started,
      replyHe: asCleanString(text).slice(0, 160),
    };
  } catch (err) {
    return {
      ok: false,
      errorHe: redactApiKey(
        err instanceof Error ? err.message : 'שגיאה בבדיקת החיבור ל-Gemini AI.',
        apiKey
      ),
    };
  }
}

export async function analyzeExamSyllabusWithAI(params: {
  apiKey: string;
  subject: Subject;
  grade: GradeLevel;
  syllabusText: string;
  gender?: 'male' | 'female';
  signal?: AbortSignal;
}): Promise<{ matchedTopicIds: string[]; customQuestions: Question[]; studyTipHe: string }> {
  const catalog = getTopicsBySubject(params.subject).map((t) => ({
    id: t.id,
    grade: t.grade,
    title: t.title,
  }));

  const safeSyllabus = asCleanString(params.syllabusText).slice(0, MAX_SYLLABUS_CHARS);

  const genderLine =
    params.gender === 'male'
      ? `התלמיד ב${gradeLabel(params.grade)} מתכונן למבחן ב${subjectLabel(params.subject)}. פנה אליו בלשון זכר בלבד (אסור לוכסנים!).`
      : params.gender === 'female'
        ? `התלמידה ב${gradeLabel(params.grade)} מתכוננת למבחן ב${subjectLabel(params.subject)}. פני אליה בלשון נקבה בלבד (אסור לוכסנים!).`
        : `התלמיד ב${gradeLabel(params.grade)} מתכונן למבחן ב${subjectLabel(params.subject)}.`;

  const prompt = `אתה מורה פרטי חינוכי, אמפטי ומקצועי בבית ספר יסודי ממלכתי דתי תורני בישראל (תוכנית משרד החינוך).
${genderLine}
חומר המבחן:
"""
${safeSyllabus}
"""

נושאים מובנים:
${JSON.stringify(catalog)}

החזר JSON תקין בלבד:
{
  "matchedTopicIds": ["id1", "id2"],
  "studyTipHe": "טיפ קצר ומעודד בעברית להכנה למבחן",
  "customQuestions": [
    {
      "promptHe": "ניסוח שאלה ברור בעברית",
      "stimulus": "ביטוי מתמטי או משפט באנגלית (אופציונלי)",
      "options": ["אפשרות 1", "אפשרות 2", "אפשרות 3", "אפשרות 4"],
      "correctAnswer": "אחת האפשרויות בדיוק",
      "hints": ["רמז עדין ראשון שלא מגלה תשובה", "רמז מכוון שני שלא מגלה תשובה"],
      "explanationSteps": ["שלב 1 ברור", "שלב 2 ברור"]
    }
  ]
}
צור 5 שאלות מדויקות ב-100% לחומר המבחן באווירה תורנית נעימה.`;

  const raw = await callGemini(params.apiKey, prompt, true, 'questions', params.signal);
  const parsed = parseAiJson<{
    matchedTopicIds?: unknown;
    studyTipHe?: unknown;
    customQuestions?: unknown;
  }>(raw);

  const validIds = new Set(catalog.map((c) => c.id));
  const matchedTopicIds = Array.isArray(parsed?.matchedTopicIds)
    ? Array.from(
        new Set(
          parsed.matchedTopicIds
            .map((id) => asCleanString(id))
            .filter((id) => Boolean(id) && validIds.has(id))
        )
      )
    : [];

  const childForHints = {
    gender: params.gender === 'female' ? 'female' : 'male',
    grade: params.grade,
    name: '',
  } as ChildProfile;

  const rawCustomList = Array.isArray(parsed?.customQuestions) ? parsed.customQuestions : [];

  const customQuestions: Question[] = rawCustomList
    .map((item, idx): Question | null => {
      if (!item || typeof item !== 'object') return null;
      const q = item as Record<string, unknown>;
      const promptText = asCleanString(q.promptHe) || asCleanString(q.question);
      if (!promptText) return null;

      const { options, correctAnswer } = normalizeAiQuestionOptions(q.options, q.correctAnswer);
      if (!correctAnswer || options.length < 2) return null;

      const stim = asCleanString(q.stimulus) || undefined;
      const hints = sanitizeAiHints(q.hints, correctAnswer, childForHints, [
        params.gender === 'female'
          ? 'קראי את השאלה לאט ובזהירות.'
          : 'קרא את השאלה לאט ובזהירות.',
        params.gender === 'female'
          ? 'נסי לפסול תשובות שאינן הגיוניות.'
          : 'נסה לפסול תשובות שאינן הגיוניות.',
      ]);

      const rawSteps = Array.isArray(q.explanationSteps)
        ? q.explanationSteps.map((s) => asCleanString(s)).filter(Boolean)
        : [];

      return {
        id: `ai_exam_${Date.now()}_${idx}`,
        topicId: matchedTopicIds[0] || catalog[0]?.id || 'math-add-sub-2',
        subject: params.subject,
        grade: params.grade,
        strand: 'exam',
        kind: 'multiple-choice' as const,
        promptHe: promptText,
        stimulus: stim,
        stimulusDir: (params.subject === 'hebrew' ? 'rtl' : 'ltr') as 'ltr' | 'rtl',
        audioText: params.subject === 'english' ? stim || correctAnswer : undefined,
        options,
        correctAnswer,
        hints,
        explanationSteps: rawSteps.length > 0 ? rawSteps : [`התשובה הנכונה היא ${correctAnswer}.`],
        isAiGenerated: true,
      };
    })
    .filter((q): q is Question => Boolean(q && q.correctAnswer && q.options && q.options.length >= 2));

  return {
    matchedTopicIds,
    customQuestions,
    studyTipHe:
      asCleanString(parsed?.studyTipHe) ||
      'תרגול קצר ורגוע בכל יום יביא להצלחה גדולה ובטוחה במבחן!',
  };
}

/**
 * Generates fresh, tailored, adaptive AI practice exercises specifically matching
 * the child's grade, diagnosed level, weak topics, gender addressing, and optional custom interest/topic!
 */
export async function generateAdaptiveAiQuestions(params: {
  apiKey: string;
  child: ChildProfile;
  subject: Subject;
  topicId?: string;
  customRequest?: string;
  count?: number;
  signal?: AbortSignal;
}): Promise<{ titleHe: string; focusNoteHe: string; questions: Question[]; modelUsed?: string }> {
  const count = Math.max(3, Math.min(8, params.count || 5));
  const child = params.child;
  const diag = child.diagnostics?.[params.subject];
  const subjectTopics = getTopicsBySubject(params.subject);
  const chosenTopic = params.topicId ? getTopicById(params.topicId) : undefined;

  const weakTopics = subjectTopics
    .filter((t) => {
      const m = child.mastery?.[t.id];
      return m && m.attempts > 0 && m.score < 78;
    })
    .slice(0, 4)
    .map((t) => `${t.title.slice(0, MAX_TOPIC_TITLE_CHARS)} (${child.mastery[t.id]?.score || 0}%)`);

  const diagAreas = (diag?.areasToGrow || []).slice(0, 3).map((a) => asCleanString(a).slice(0, MAX_TOPIC_TITLE_CHARS));
  const diagLevel = diag?.status === 'completed' ? diag.currentEstGrade : child.grade;
  const genderRule =
    child.gender === 'male'
      ? `פנה אל ${child.name} בלשון זכר בלבד (חשב, בחר, מצא) — אסור לוכסנים!`
      : `פני אל ${child.name} בלשון נקבה בלבד (חשבי, בחרי, מצאי) — אסור לוכסנים!`;

  const subjectGuidance =
    params.subject === 'english'
      ? 'באנגלית: אוצר מילים, דקדוק מתאים לכיתה והשלמת משפטים. המשפט באנגלית ב-stimulus וההוראה בעברית ב-promptHe.'
      : params.subject === 'geometry'
        ? 'בגאומטריה: נתונים מדויקים (זוויות, היקפים, שטחים, מצולעים/מעגל/נפח לפי הכיתה) וחישוב בדוק ב-100%.'
        : params.subject === 'hebrew'
          ? 'בקריאה וכתיבה לגן חובה: שאלות שמחות וקצרות עם ניקוד מלא!'
          : 'בחשבון: תרגילים ובעיות מילוליות מהחיים (טיולים בארץ, חברים, אפייה לשבת, ספורט) עם חישוב בדוק ב-100%!';

  const safeCustomRequest = asCleanString(params.customRequest).slice(0, MAX_CUSTOM_REQUEST_CHARS);
  const safeTopicTitle = chosenTopic ? asCleanString(chosenTopic.title).slice(0, MAX_TOPIC_TITLE_CHARS) : '';

  const focusContext = safeCustomRequest
    ? `בקשה מיוחדת לתרגול: "${safeCustomRequest}"`
    : safeTopicTitle
      ? `נושא ממוקד: ${safeTopicTitle}`
      : weakTopics.length > 0 || diagAreas.length > 0
        ? `נושאים לחיזוק אצל ${child.name}: ${[...weakTopics, ...diagAreas].join(', ')}`
        : `נושאי הליבה של ${gradeLabel(child.grade)} ב${subjectLabel(params.subject)}`;

  const prompt = `אתה מורה פרטי מעולה בממ״ד תורני בישראל (תוכנית משרד החינוך).
צור ${count} שאלות חדשות ומקוריות עבור ${child.name} (${gradeLabel(child.grade)}, רמה מוערכת ${diagLevel.toFixed(1)}) ב${subjectLabel(params.subject)}.
${focusContext}

כללים:
1. ${genderRule}
2. ${subjectGuidance}
3. אווירה חינוכית יהודית-תורנית צנועה ושמחה.
4. בכל שאלה 4 אפשרויות שונות, ו-correctAnswer זהה תו-לתו לאחת מ-options.
5. הרמזים לא מגלים את התשובה הסופית. ללא קוד LaTeX (כתוב שברים רגילים כמו 3/4).

החזר JSON תקין בלבד:
{
  "titleHe": "כותרת קצרה ומלהיבה (עד 6 מילים)",
  "focusNoteHe": "משפט קצר במה התרגול מתמקד",
  "questions": [
    {
      "promptHe": "שאלה בעברית",
      "stimulus": "ביטוי מתמטי או משפט באנגלית (או מחרוזת ריקה)",
      "options": ["אפשרות 1", "אפשרות 2", "אפשרות 3", "אפשרות 4"],
      "correctAnswer": "אחת מ-4 האפשרויות בדיוק",
      "hints": ["רמז 1", "רמז 2"],
      "explanationSteps": ["שלב 1", "שלב 2"]
    }
  ]
}`;

  const { text: raw, modelUsed } = await callGeminiWithMeta(
    params.apiKey,
    prompt,
    true,
    'questions',
    params.signal
  );

  const parsedRaw = parseAiJson<
    | unknown[]
    | {
        titleHe?: unknown;
        focusNoteHe?: unknown;
        questions?: unknown;
      }
  >(raw);

  const rawList: unknown[] = Array.isArray(parsedRaw)
    ? parsedRaw
    : parsedRaw && typeof parsedRaw === 'object' && Array.isArray(parsedRaw.questions)
      ? parsedRaw.questions
      : [];

  const fallbackTopicId =
    chosenTopic?.id ||
    diag?.recommendedTopicIds?.[0] ||
    subjectTopics.find((t) => t.grade === child.grade)?.id ||
    subjectTopics[0]?.id ||
    'math-add-sub-2';

  const fallbackHints: [string, string] = [
    child.gender === 'male' ? 'קרא שוב את הנתונים בשאלה לאט.' : 'קראי שוב את הנתונים בשאלה לאט.',
    child.gender === 'male'
      ? 'נסה לפסול קודם שתי תשובות שאינן מתאימות.'
      : 'נסי לפסול קודם שתי תשובות שאינן מתאימות.',
  ];

  const questions: Question[] = rawList
    .map((item, idx): Question | null => {
      if (!item || typeof item !== 'object') return null;
      const q = item as Record<string, unknown>;
      const promptText =
        asCleanString(q.promptHe) || asCleanString(q.question) || asCleanString(q.prompt);
      if (!promptText) return null;

      const { options, correctAnswer } = normalizeAiQuestionOptions(
        q.options,
        q.correctAnswer !== undefined ? q.correctAnswer : q.answer
      );
      if (!correctAnswer || options.length < 2) return null;

      const stim = asCleanString(q.stimulus) || undefined;
      const hints = sanitizeAiHints(q.hints, correctAnswer, child, fallbackHints);
      const rawSteps = Array.isArray(q.explanationSteps)
        ? q.explanationSteps.map((s) => asCleanString(s)).filter(Boolean)
        : [];

      return {
        id: `ai_adapt_${Date.now()}_${idx}`,
        topicId: fallbackTopicId,
        subject: params.subject,
        grade: child.grade,
        strand: 'ai-adaptive',
        kind: 'multiple-choice' as const,
        promptHe: promptText,
        audioHe: params.subject === 'hebrew' || child.grade === 0 ? promptText : undefined,
        stimulus: stim,
        stimulusDir: (params.subject === 'hebrew' ? 'rtl' : 'ltr') as 'ltr' | 'rtl',
        audioText: params.subject === 'english' ? stim || correctAnswer : undefined,
        options,
        correctAnswer,
        hints,
        explanationSteps: rawSteps.length > 0 ? rawSteps : [`התשובה הנכונה היא ${correctAnswer}.`],
        isAiGenerated: true,
      };
    })
    .filter((q): q is Question => Boolean(q && q.correctAnswer && q.options && q.options.length >= 2));

  if (questions.length === 0) {
    throw new Error('ה-AI לא החזיר שאלות תקינות הפעם — לחצו שוב או נסו ניסוח קצר יותר.');
  }

  const metaObj =
    parsedRaw && typeof parsedRaw === 'object' && !Array.isArray(parsedRaw) ? parsedRaw : undefined;
  return {
    titleHe: asCleanString(metaObj?.titleHe) || `✨ תרגול AI אישי ב${subjectLabel(params.subject)}`,
    focusNoteHe:
      asCleanString(metaObj?.focusNoteHe) ||
      `הותאם במיוחד ל${child.name} (${gradeLabel(child.grade)})`,
    questions,
    modelUsed,
  };
}

/** Generate fresh non-repeating English Speaking Studio words/phrases using Gemini AI */
export async function generateAiEnglishSpeakingWords(params: {
  apiKey: string;
  grade: GradeLevel;
  categoryLabel?: string;
  categoryHe?: string;
  existingWords?: string[];
  excludeWords?: string[];
  count?: number;
  signal?: AbortSignal;
}): Promise<AiSpeakingItem[]> {
  const count = Math.max(4, Math.min(10, params.count || 6));
  const categoryText = (
    asCleanString(params.categoryLabel) ||
    asCleanString(params.categoryHe) ||
    'מילים שימושיות ליום-יום'
  ).slice(0, MAX_CATEGORY_CHARS);
  const allExclude = (params.existingWords || params.excludeWords || [])
    .map((w) => asCleanString(w))
    .filter(Boolean);
  const excluded = allExclude.slice(-60).join(', ');
  const prompt = `You are a friendly Israeli elementary school English teacher (MoE curriculum, ${gradeLabel(params.grade)}).
Generate ${count} fresh, useful, child-friendly English words or short everyday sentences for pronunciation practice in category: "${categoryText}".
NEVER repeat any of these existing words: ${excluded || '(none)'}.
Keep content wholesome and respectful for religious Israeli families.
Return ONLY valid JSON:
{
  "items": [
    {
      "en": "short word or 3-6 word sentence in English",
      "he": "תרגום ברור ומדויק לעברית",
      "phoneticHintHe": "טיפ הגייה קצר בעברית איך לבטא נכון (עד 6 מילים)"
    }
  ]
}`;

  const raw = await callGemini(params.apiKey, prompt, true, 'questions', params.signal);
  const parsed = parseAiJson<{ items?: unknown }>(raw);
  const excludeLower = new Set(allExclude.map((w) => w.toLowerCase()));
  const rawItems = Array.isArray(parsed?.items) ? parsed.items : [];
  const seenEn = new Set<string>();

  const items: AiSpeakingItem[] = [];
  for (const rawIt of rawItems) {
    if (!rawIt || typeof rawIt !== 'object') continue;
    const it = rawIt as Record<string, unknown>;
    const en = asCleanString(it.en);
    const he = asCleanString(it.he);
    if (!en || !he) continue;
    const lowerEn = en.toLowerCase();
    if (excludeLower.has(lowerEn) || seenEn.has(lowerEn)) continue;
    seenEn.add(lowerEn);
    const phoneticHintHe = asCleanString(it.phoneticHintHe) || undefined;
    items.push({
      en,
      he,
      category: 'ai-fresh',
      phoneticHintHe,
      minGrade: Math.max(3, params.grade || 4),
    });
  }

  if (items.length === 0) {
    throw new Error('לא הצלחנו ליצור מילים חדשות כרגע — נסו שוב.');
  }
  return items;
}

export async function getExtraAiExplanation(params: {
  apiKey: string;
  child: ChildProfile;
  question: Question;
  signal?: AbortSignal;
}): Promise<string> {
  const genderRule =
    params.child.gender === 'male'
      ? `פנה אל ${params.child.name} בלשון זכר בלבד.`
      : `פני אל ${params.child.name} בלשון נקבה בלבד.`;
  const safePromptHe = asCleanString(params.question.promptHe).slice(0, MAX_EXPLAIN_FIELD_CHARS);
  const safeStimulus = asCleanString(params.question.stimulus).slice(0, MAX_EXPLAIN_FIELD_CHARS);
  const safeAnswer = asCleanString(params.question.correctAnswer).slice(0, MAX_EXPLAIN_FIELD_CHARS);
  const prompt = `אתה מורה פרטי סבלני, חם ומעודד לתלמיד/ה ב${gradeLabel(params.child.grade)}. ${genderRule}
הסבר בעברית פשוטה, ב-3 שורות קצרות וברורות, איך פותרים את השאלה הזו עם דוגמה קטנה מהחיים:
שאלה: ${safePromptHe} ${safeStimulus}
תשובה נכונה: ${safeAnswer}
אל תשתמש בסימוני Markdown מורכבים.`;

  return callGemini(params.apiKey, prompt, false, 'explain', params.signal);
}
