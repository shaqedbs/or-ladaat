/**
 * Anti-repeat history ring buffer stored in localStorage so children never see
 * the same English/Hebrew/Math item repeated back-to-back across practice sessions!
 */

const RECENT_KEY = 'or_ladaat_recent_q_v2';
const MAX_PER_BUCKET = 24;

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
    // Reset older half of history once the full bank has been seen
    const keepHalf = recent.slice(-Math.max(1, Math.floor(pool.length / 3)));
    const halfSet = new Set(keepHalf);
    candidates = pool.filter((item) => !halfSet.has(keyFn(item)));
    if (candidates.length === 0) candidates = pool;
    map[bucket] = keepHalf;
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  const key = keyFn(chosen);
  map[bucket] = [...(map[bucket] || []).filter((k) => k !== key), key].slice(-Math.min(MAX_PER_BUCKET, Math.max(4, pool.length - 1)));
  persistCache();
  return chosen;
}
