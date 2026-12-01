import type {
  AppState,
  ChildId,
  ChildProfile,
  CloudSyncConfig,
  DiagnosticState,
  ExamPlan,
  GradeLevel,
  PracticeSessionLog,
  Subject,
  TopicMastery,
} from '../types';
import { todayIso } from './hebrew';

const STORAGE_KEY = 'or_ladaat_state_v1';

function createInitialDiagnostic(subject: Subject, startGrade: GradeLevel): DiagnosticState {
  return {
    subject,
    status: 'not-started',
    currentEstGrade: startGrade,
    strandEstimates: {},
    answers: [],
    recommendedTopicIds: [],
    strengths: [],
    areasToGrow: [],
    updatedAt: 0,
  };
}

function createInitialProfile(
  id: ChildId,
  name: string,
  grade: GradeLevel,
  gender: 'male' | 'female'
): ChildProfile {
  const isEliav = id === 'eliav';
  return {
    id,
    name,
    grade,
    gender,
    themeId: isEliav ? 'space-explorer' : 'botanical-nature',
    avatarId: isEliav ? 'portrait-eliav' : 'portrait-hodaya',
    frameId: 'frame-classic',
    coins: 40, // Warm welcome bonus so they can explore the shop soon!
    totalCoinsEarned: 40,
    xp: 0,
    streakDays: 0,
    lastActiveDateIso: null,
    dailyGoalCount: 10,
    dailyGoalMinutes: 15,
    todayExercises: 0,
    todayMinutes: 0,
    todayDateIso: todayIso(),
    unlockedThemes: isEliav
      ? ['space-explorer', 'botanical-nature']
      : ['botanical-nature', 'space-explorer'],
    unlockedAvatars: [
      isEliav ? 'portrait-eliav' : 'portrait-hodaya',
      'owl',
      'lion',
      'deer',
      'rocket',
      'butterfly',
    ],
    unlockedFrames: ['frame-classic'],
    unlockedWorldItems: isEliav ? ['world-telescope', 'world-olive'] : ['world-flowers', 'world-olive'],
    placedWorldItems: isEliav
      ? [
          { itemId: 'world-olive', x: 18, y: 66 },
          { itemId: 'world-telescope', x: 72, y: 62 },
        ]
      : [
          { itemId: 'world-olive', x: 20, y: 66 },
          { itemId: 'world-flowers', x: 68, y: 72 },
        ],
    badges: ['badge-welcome'],
    diagnostics: {
      math: createInitialDiagnostic('math', grade),
      english: createInitialDiagnostic('english', grade),
    },
    mastery: {},
    journeyStageIndex: { math: 0, english: 0 },
    multiplicationStats: {},
    sessions: [],
    updatedAt: Date.now(),
  };
}

export function createInitialAppState(): AppState {
  return {
    version: 1,
    profiles: {
      eliav: createInitialProfile('eliav', 'אליאב', 6, 'male'),
      hodaya: createInitialProfile('hodaya', 'הודיה', 4, 'female'),
    },
    exams: {},
    settings: {
      parentPin: '1234',
      soundEnabled: true,
      englishAccent: 'en-US',
      speechMicEnabled: true,
      geminiApiKey: '',
      sync: {
        provider: 'none',
        firebaseUrl: '',
        familyCode: 'eliav-hodaya',
        supabaseUrl: '',
        supabaseAnonKey: '',
        lastSyncedAt: null,
      },
      updatedAt: 0,
    },
  };
}

export function loadLocalState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createInitialAppState();
    return mergeAppStates(base, parsed as AppState);
  } catch {
    return createInitialAppState();
  }
}

export function saveLocalState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded - trim oldest sessions if needed
    try {
      const trimmed: AppState = {
        ...state,
        profiles: {
          eliav: { ...state.profiles.eliav, sessions: state.profiles.eliav.sessions.slice(-100) },
          hodaya: { ...state.profiles.hodaya, sessions: state.profiles.hodaya.sessions.slice(-100) },
        },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }
}

/**
 * Conflict-free deep merge between local and remote states!
 * Ensures Eliav on Windows PC and Hodaya on Android tablet NEVER overwrite each other.
 */
export function mergeAppStates(local: AppState, remote: AppState): AppState {
  if (!remote || !remote.profiles) return local;
  const mergedProfiles: Record<ChildId, ChildProfile> = {
    eliav: mergeProfile(local.profiles.eliav, remote.profiles.eliav),
    hodaya: mergeProfile(local.profiles.hodaya, remote.profiles.hodaya),
  };

  // Merge exams by id & updatedAt
  const mergedExams: Record<string, ExamPlan> = { ...(local.exams || {}) };
  for (const [id, rExam] of Object.entries(remote.exams || {})) {
    const lExam = mergedExams[id];
    if (!lExam || (rExam.updatedAt || 0) > (lExam.updatedAt || 0)) {
      mergedExams[id] = rExam;
    }
  }

  // Merge settings preferring newer non-empty updatedAt while preserving local sync config if remote has none
  const rSet = remote.settings || local.settings;
  const useRemoteSettings = (rSet.updatedAt || 0) > (local.settings.updatedAt || 0);
  const mergedSettings = useRemoteSettings
    ? {
        ...local.settings,
        ...rSet,
        sync:
          rSet.sync && rSet.sync.provider !== 'none'
            ? { ...local.settings.sync, ...rSet.sync }
            : local.settings.sync,
      }
    : {
        ...rSet,
        ...local.settings,
        sync:
          local.settings.sync.provider !== 'none'
            ? local.settings.sync
            : rSet.sync || local.settings.sync,
      };

  return {
    version: Math.max(local.version || 1, remote.version || 1),
    profiles: mergedProfiles,
    exams: mergedExams,
    settings: mergedSettings,
  };
}

function mergeProfile(local: ChildProfile, remote?: ChildProfile): ChildProfile {
  if (!remote) return local;
  const newer = (remote.updatedAt || 0) > (local.updatedAt || 0) ? remote : local;

  // Union of sessions by id
  const sessionMap = new Map<string, PracticeSessionLog>();
  for (const s of local.sessions || []) sessionMap.set(s.id, s);
  for (const s of remote.sessions || []) sessionMap.set(s.id, s);
  const sessions = Array.from(sessionMap.values())
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-250);

  // Merge topic mastery by newest timestamp or higher attempts
  const mastery: Record<string, TopicMastery> = { ...(local.mastery || {}) };
  for (const [tid, rm] of Object.entries(remote.mastery || {})) {
    const lm = mastery[tid];
    if (!lm) {
      mastery[tid] = rm;
    } else if ((rm.updatedAt || 0) > (lm.updatedAt || 0)) {
      mastery[tid] = {
        ...rm,
        attempts: Math.max(lm.attempts, rm.attempts),
        correct: Math.max(lm.correct, rm.correct),
        stars: Math.max(lm.stars, rm.stars) as 0 | 1 | 2 | 3,
      };
    } else {
      mastery[tid] = {
        ...lm,
        attempts: Math.max(lm.attempts, rm.attempts),
        correct: Math.max(lm.correct, rm.correct),
        stars: Math.max(lm.stars, rm.stars) as 0 | 1 | 2 | 3,
      };
    }
  }

  // Merge multiplication stats taking max attempts/correct
  const multiplicationStats: Record<string, { correct: number; attempts: number }> = {
    ...(local.multiplicationStats || {}),
  };
  for (const [k, rv] of Object.entries(remote.multiplicationStats || {})) {
    const lv = multiplicationStats[k];
    multiplicationStats[k] = lv
      ? { correct: Math.max(lv.correct, rv.correct), attempts: Math.max(lv.attempts, rv.attempts) }
      : rv;
  }

  // Merge diagnostics per subject by updatedAt (prefer completed over in-progress if same time)
  const mergeDiag = (sub: Subject): DiagnosticState => {
    const ld = local.diagnostics[sub];
    const rd = remote.diagnostics?.[sub];
    if (!rd) return ld;
    if ((rd.updatedAt || 0) > (ld.updatedAt || 0)) return rd;
    if ((ld.updatedAt || 0) > (rd.updatedAt || 0)) return ld;
    if (rd.status === 'completed' && ld.status !== 'completed') return rd;
    return ld;
  };

  const today = todayIso();
  const localTodayEx = local.todayDateIso === today ? local.todayExercises : 0;
  const remoteTodayEx = remote.todayDateIso === today ? remote.todayExercises : 0;
  const localTodayMin = local.todayDateIso === today ? local.todayMinutes : 0;
  const remoteTodayMin = remote.todayDateIso === today ? remote.todayMinutes : 0;

  return {
    ...newer,
    xp: Math.max(local.xp || 0, remote.xp || 0),
    totalCoinsEarned: Math.max(local.totalCoinsEarned || 0, remote.totalCoinsEarned || 0),
    coins: newer.coins,
    streakDays: Math.max(local.streakDays || 0, remote.streakDays || 0),
    todayDateIso: today,
    todayExercises: Math.max(localTodayEx, remoteTodayEx),
    todayMinutes: Math.max(localTodayMin, remoteTodayMin),
    unlockedThemes: Array.from(new Set([...(local.unlockedThemes || []), ...(remote.unlockedThemes || [])])),
    unlockedAvatars: Array.from(new Set([...(local.unlockedAvatars || []), ...(remote.unlockedAvatars || [])])),
    unlockedFrames: Array.from(new Set([...(local.unlockedFrames || []), ...(remote.unlockedFrames || [])])),
    unlockedWorldItems: Array.from(
      new Set([...(local.unlockedWorldItems || []), ...(remote.unlockedWorldItems || [])])
    ),
    badges: Array.from(new Set([...(local.badges || []), ...(remote.badges || [])])),
    diagnostics: {
      math: mergeDiag('math'),
      english: mergeDiag('english'),
    },
    mastery,
    journeyStageIndex: {
      math: Math.max(local.journeyStageIndex?.math || 0, remote.journeyStageIndex?.math || 0),
      english: Math.max(local.journeyStageIndex?.english || 0, remote.journeyStageIndex?.english || 0),
    },
    multiplicationStats,
    sessions,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0),
  };
}

async function hashFamilyCode(code: string): Promise<string> {
  const clean = (code || 'or-ladaat-family').trim().toLowerCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`or-ladaat-v1:${clean}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  }
  // Fallback deterministic hash for non-HTTPS contexts
  let h = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fam_${(h >>> 0).toString(16)}`;
}

function normalizeFirebaseBase(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export async function syncWithCloud(
  localState: AppState
): Promise<{ ok: boolean; mergedState?: AppState; error?: string }> {
  const cfg = localState.settings.sync;
  if (!cfg || cfg.provider === 'none') {
    return { ok: false, error: 'unconfigured' };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, error: 'offline' };
  }

  const familyHash = await hashFamilyCode(cfg.familyCode);

  try {
    if (cfg.provider === 'firebase-rtdb') {
      const base = normalizeFirebaseBase(cfg.firebaseUrl);
      if (!base.startsWith('https://')) {
        return { ok: false, error: 'כתובת Firebase חייבת להתחיל ב-https://' };
      }
      const endpoint = `${base}/or_ladaat_families/${familyHash}.json`;
      const getRes = await fetch(endpoint, { method: 'GET' });
      if (!getRes.ok) {
        return { ok: false, error: `שגיאת קריאה מ-Firebase (קוד ${getRes.status}) — בדקו את כללי הגישה (Rules)` };
      }
      const remoteData = (await getRes.json()) as AppState | null;
      const merged = remoteData ? mergeAppStates(localState, remoteData) : localState;
      const stamped: AppState = {
        ...merged,
        settings: {
          ...merged.settings,
          sync: { ...merged.settings.sync, lastSyncedAt: Date.now() },
        },
      };
      const putRes = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stamped),
      });
      if (!putRes.ok) {
        return { ok: false, error: `שגיאת שמירה ל-Firebase (קוד ${putRes.status})` };
      }
      return { ok: true, mergedState: stamped };
    }

    if (cfg.provider === 'supabase') {
      const base = cfg.supabaseUrl.trim().replace(/\/+$/, '');
      const key = cfg.supabaseAnonKey.trim();
      if (!base.startsWith('https://') || !key) {
        return { ok: false, error: 'יש למלא כתובת Supabase ו-Anon Key' };
      }
      const headers = {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      };
      const getRes = await fetch(
        `${base}/rest/v1/or_ladaat_sync?family_hash=eq.${encodeURIComponent(familyHash)}&select=payload`,
        { headers }
      );
      if (!getRes.ok) {
        return { ok: false, error: `שגיאת קריאה מ-Supabase (קוד ${getRes.status}) — ודאו שהטבלה or_ladaat_sync נוצרה` };
      }
      const rows = (await getRes.json()) as { payload?: AppState }[];
      const remoteData = rows?.[0]?.payload || null;
      const merged = remoteData ? mergeAppStates(localState, remoteData) : localState;
      const stamped: AppState = {
        ...merged,
        settings: {
          ...merged.settings,
          sync: { ...merged.settings.sync, lastSyncedAt: Date.now() },
        },
      };
      const upsertRes = await fetch(`${base}/rest/v1/or_ladaat_sync?on_conflict=family_hash`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          family_hash: familyHash,
          payload: stamped,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!upsertRes.ok) {
        return { ok: false, error: `שגיאת שמירה ל-Supabase (קוד ${upsertRes.status})` };
      }
      return { ok: true, mergedState: stamped };
    }

    return { ok: false, error: 'ספק ענן לא מוכר' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'שגיאת תקשורת בענן',
    };
  }
}

/** Encode sync config into a compact pairing string (for QR code or WhatsApp/copy-paste to child's phone!) */
export function encodePairingCode(sync: CloudSyncConfig, geminiApiKey?: string): string {
  const payload = {
    v: 1,
    p: sync.provider,
    f: sync.firebaseUrl,
    c: sync.familyCode,
    s: sync.supabaseUrl,
    k: sync.supabaseAnonKey,
    g: geminiApiKey || '',
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return 'ORLADAAT:' + btoa(bin);
}

export function decodePairingCode(code: string): { sync: CloudSyncConfig; geminiApiKey?: string } | null {
  try {
    const trimmed = code.trim();
    const rawB64 = trimmed.startsWith('ORLADAAT:') ? trimmed.slice(9) : trimmed;
    const bin = atob(rawB64);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const obj = JSON.parse(json) as {
      p?: CloudSyncConfig['provider'];
      f?: string;
      c?: string;
      s?: string;
      k?: string;
      g?: string;
    };
    if (!obj.p || obj.p === 'none') return null;
    return {
      sync: {
        provider: obj.p,
        firebaseUrl: obj.f || '',
        familyCode: obj.c || 'eliav-hodaya',
        supabaseUrl: obj.s || '',
        supabaseAnonKey: obj.k || '',
        lastSyncedAt: null,
      },
      geminiApiKey: obj.g || '',
    };
  } catch {
    return null;
  }
}
