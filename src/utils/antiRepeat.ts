import type { Question } from '../types';

/**
 * Anti-repeat history ring buffer stored in localStorage so children never see
 * the same Math/Geometry/English/Hebrew exercise repeated back-to-back within a session
 * OR across consecutive practice sessions!
 */

const RECENT_KEY = 'or_ladaat_recent_q_v3';
const MAX_PER_BUCKET = 60;

let cache: Record<string, string[]> | null = null;

function loadCache(): Record<string, string[]> {
  if (cache) return cache;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(RECENT_KEY) : null;
    cache = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
  } catch {
    cache = {};
  }
  return cache;
}

function persistCache(): void {
  if (!cache) return;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(RECENT_KEY, JSON.stringify(cache));
    }
  } catch {
    // ignore storage quota errors
  }
}

/** Pick an item from `pool` avoiding recently shown keys in `bucket` */
export function pickNonRepeating<T>(
  bucket: string,
  pool: T[],
  keyFn: (item: T) => string
): T {
  if (pool.length <= 1) return pool[0];
  const map = loadCache();
  const recent = map[bucket] || [];
  const recentSet = new Set(recent);
  let candidates = pool.filter((item) => !recentSet.has(keyFn(item)));
  if (candidates.length === 0) {
    // Reset older portion of history once the full bank has been exhausted
    const keepRecent = recent.slice(-Math.max(1, Math.floor(pool.length / 3)));
    const keepSet = new Set(keepRecent);
    candidates = pool.filter((item) => !keepSet.has(keyFn(item)));
    if (candidates.length === 0) candidates = pool;
    map[bucket] = keepRecent;
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  const key = keyFn(chosen);
  map[bucket] = [...(map[bucket] || []).filter((k) => k !== key), key].slice(
    -Math.min(MAX_PER_BUCKET, Math.max(4, pool.length - 1))
  );
  persistCache();
  return chosen;
}

/** Canonical normalized content fingerprint for any generated question */
export function getQuestionFingerprint(q: Pick<Question, 'topicId' | 'promptHe' | 'stimulus' | 'correctAnswer' | 'subSkill'>): string {
  const norm = (s?: string) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  return `${q.topicId}|${norm(q.stimulus)}|${norm(q.promptHe)}|${norm(q.correctAnswer)}`;
}

/** Check if a fingerprint was seen recently in persistent history for a given topic bucket */
export function isFingerprintRecentlySeen(bucket: string, fp: string): boolean {
  const map = loadCache();
  const list = map[bucket] || [];
  return list.includes(fp);
}

/** Remember a shown question fingerprint persistently across sessions */
export function rememberQuestionFingerprint(bucket: string, fp: string): void {
  const map = loadCache();
  const list = (map[bucket] || []).filter((x) => x !== fp);
  list.push(fp);
  map[bucket] = list.slice(-MAX_PER_BUCKET);
  persistCache();
}

/**
 * Wraps any procedural/bank question generator so it retries up to `maxAttempts`
 * until producing a genuinely fresh exercise (never duplicating within the current session
 * AND avoiding recently seen exercises from localStorage history!).
 */
export function generateUniqueWithHistory(
  bucket: string,
  generator: () => Question,
  sessionSeen?: Set<string>,
  maxAttempts = 24
): Question {
  let bestFreshInSession: Question | null = null;
  let lastGenerated: Question | null = null;

  for (let i = 0; i < maxAttempts; i++) {
    const q = generator();
    lastGenerated = q;
    const fp = getQuestionFingerprint(q);
    const inSession = sessionSeen ? sessionSeen.has(fp) : false;
    const inHistory = isFingerprintRecentlySeen(bucket, fp);

    if (!inSession && !inHistory) {
      sessionSeen?.add(fp);
      rememberQuestionFingerprint(bucket, fp);
      return q;
    }
    if (!inSession && !bestFreshInSession) {
      bestFreshInSession = q;
    }
  }

  const chosen = bestFreshInSession || lastGenerated || generator();
  const chosenFp = getQuestionFingerprint(chosen);
  sessionSeen?.add(chosenFp);
  rememberQuestionFingerprint(bucket, chosenFp);
  return chosen;
}
