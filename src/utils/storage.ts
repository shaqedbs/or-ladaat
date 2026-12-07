import type {
  AppState,
  ChildId,
  ChildProfile,
  CloudSyncConfig,
  DiagnosticState,
  ExamPlan,
  GradeLevel,
  ParentNoteGift,
  PracticeSessionLog,
  Subject,
  TopicMastery,
  UserFeedbackReport,
} from '../types';
import { todayIso } from './hebrew';

const STORAGE_KEY = 'or_ladaat_state_v1';

export function createInitialDiagnostic(subject: Subject, startGrade: GradeLevel): DiagnosticState {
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
  const isTehila = id === 'tehila';
  return {
    id,
    name,
    grade,
    gender,
    themeId: isEliav ? 'space-explorer' : isTehila ? 'sunshine-garden' : 'botanical-nature',
    avatarId: isEliav ? 'portrait-eliav' : isTehila ? 'portrait-tehila' : 'portrait-hodaya',
    frameId: 'frame-classic',
    voiceProfile: isEliav ? 'male-energetic' : isTehila ? 'female-cheerful' : 'female-warm',
    unlockedSmileys: [],
    activeSmileyId: '',
    placedSmileys: [],
    coins: 40,
    totalCoinsEarned: 40,
    xp: 0,
    streakDays: 0,
    lastActiveDateIso: null,
    dailyGoalCount: isTehila ? 6 : 10,
    dailyGoalMinutes: isTehila ? 10 : 15,
    todayExercises: 0,
    todayMinutes: 0,
    todayDateIso: todayIso(),
    unlockedThemes: isTehila
      ? ['sunshine-garden', 'botanical-nature', 'space-explorer']
      : isEliav
        ? ['space-explorer', 'botanical-nature', 'sunshine-garden']
        : ['botanical-nature', 'space-explorer', 'sunshine-garden'],
    unlockedAvatars: isEliav
      ? ['portrait-eliav', 'lion', 'rocket']
      : isTehila
        ? ['portrait-tehila', 'butterfly', 'kinder-bunny']
        : ['portrait-hodaya', 'deer', 'owl'],
    unlockedFrames: ['frame-classic'],
    unlockedWorldItems: isEliav
      ? ['world-telescope', 'world-olive']
      : isTehila
        ? ['world-flowers', 'world-butterfly', 'world-rainbow']
        : ['world-flowers', 'world-olive'],
    placedWorldItems: isEliav
      ? [
          { itemId: 'world-olive', x: 18, y: 66 },
          { itemId: 'world-telescope', x: 72, y: 62 },
        ]
      : isTehila
        ? [
            { itemId: 'world-flowers', x: 26, y: 74 },
            { itemId: 'world-butterfly', x: 46, y: 38 },
            { itemId: 'world-rainbow', x: 64, y: 24 },
          ]
        : [
            { itemId: 'world-olive', x: 20, y: 66 },
            { itemId: 'world-flowers', x: 68, y: 72 },
          ],
    worldScene: isEliav ? 'space-station' : isTehila ? 'israel-day' : 'kinneret-sunset',
    unlockedScenes: isEliav
      ? ['space-station']
      : isTehila
        ? ['israel-day']
        : ['kinneret-sunset'],
    worldEffect: 'none',
    unlockedEffects: ['none'],
    baseStations: {},
    gameUpgrades: { magnet: 0, shield: 0, speed: 0, multiplier: 0 },
    worldHighScore: 0,
    worldMiniGameDateIso: null,
    reassessmentDismissedVer: {},
    pet: {
      petId: isEliav ? 'lion-cub' : isTehila ? 'golden-butterfly' : 'israel-deer',
      name: isEliav ? 'אריאל הגור' : isTehila ? 'פַּרְפָּרוֹן' : 'צְבִי הַגָּן',
      xp: 0,
      happiness: 80,
      lastFedDateIso: null,
    },
    parentNotes: [],
    dailyRiddleDoneDate: null,
    dailyChallengeDoneDate: null,
    badges: ['badge-welcome'],
    diagnostics: {
      math: createInitialDiagnostic('math', grade),
      geometry: createInitialDiagnostic('geometry', grade),
      english: createInitialDiagnostic('english', grade),
      hebrew: createInitialDiagnostic('hebrew', grade),
    },
    mastery: {},
    journeyStageIndex: { math: 0, geometry: 0, english: 0, hebrew: 0 },
    multiplicationStats: {},
    tracedLetters: [],
    sessions: [],
    // IMPORTANT: 0 ensures existing saved/cloud data ALWAYS wins over fresh defaults!
    updatedAt: 0,
  };
}

export function createInitialAppState(): AppState {
  const now = new Date();
  const defaultSchoolYearStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return {
    version: 6,
    profiles: {
      eliav: createInitialProfile('eliav', 'אליאב', 6, 'male'),
      hodaya: createInitialProfile('hodaya', 'הודיה', 4, 'female'),
      tehila: createInitialProfile('tehila', 'תהילה', 0, 'female'),
    },
    exams: {},
    feedbackReports: [],
    settings: {
      parentPin: '1234',
      soundEnabled: true,
      englishAccent: 'en-US',
      englishSpeechRate: 0.74,
      hebrewSpeechRate: 0.78,
      englishVoiceName: '',
      hebrewVoiceName: '',
      voiceProfile: 'female-warm',
      externalTtsProvider: 'builtin',
      externalTtsApiKey: '',
      speechMicEnabled: true,
      schoolYearStartYear: defaultSchoolYearStart,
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
    try {
      const trimmed: AppState = {
        ...state,
        profiles: {
          eliav: { ...state.profiles.eliav, sessions: state.profiles.eliav.sessions.slice(-100) },
          hodaya: { ...state.profiles.hodaya, sessions: state.profiles.hodaya.sessions.slice(-100) },
          tehila: { ...state.profiles.tehila, sessions: state.profiles.tehila.sessions.slice(-100) },
        },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }
}

/**
 * Firebase Realtime Database automatically strips empty arrays `[]` and empty objects `{}`
 * from JSON! These sanitizers guarantee every array and map is ALWAYS safely restored
 * after reading local storage or syncing from Firebase/Supabase.
 */
function sanitizeDiagnostic(
  raw: Partial<DiagnosticState> | undefined,
  subject: Subject,
  fallbackGrade: GradeLevel
): DiagnosticState {
  const base = createInitialDiagnostic(subject, fallbackGrade);
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    subject,
    status: raw.status === 'completed' || raw.status === 'in-progress' ? raw.status : 'not-started',
    diagnosticVersion: typeof raw.diagnosticVersion === 'number' ? raw.diagnosticVersion : 1,
    currentEstGrade: typeof raw.currentEstGrade === 'number' && !Number.isNaN(raw.currentEstGrade)
      ? raw.currentEstGrade
      : fallbackGrade,
    strandEstimates: raw.strandEstimates && typeof raw.strandEstimates === 'object' ? { ...raw.strandEstimates } : {},
    answers: Array.isArray(raw.answers) ? raw.answers : [],
    recommendedTopicIds: Array.isArray(raw.recommendedTopicIds) ? raw.recommendedTopicIds : [],
    strengths: Array.isArray(raw.strengths) ? raw.strengths : [],
    areasToGrow: Array.isArray(raw.areasToGrow) ? raw.areasToGrow : [],
    topicBreakdown:
      raw.topicBreakdown && typeof raw.topicBreakdown === 'object' ? { ...raw.topicBreakdown } : undefined,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
}

function sanitizeExamPlan(raw: Partial<ExamPlan> | undefined): ExamPlan | null {
  if (!raw || typeof raw !== 'object' || !raw.id || !raw.childId) return null;
  return {
    id: raw.id,
    childId: raw.childId,
    subject: raw.subject || 'math',
    title: raw.title || 'מבחן',
    examDateIso: raw.examDateIso || todayIso(),
    examDateHebrew: raw.examDateHebrew,
    examKind: raw.examKind === 'independent-summer' ? 'independent-summer' : 'school',
    questionCount: typeof raw.questionCount === 'number' ? raw.questionCount : 12,
    difficultyMode:
      raw.difficultyMode === 'grade' || raw.difficultyMode === 'challenge' ? raw.difficultyMode : 'adaptive',
    syllabusText: raw.syllabusText || '',
    topicIds: Array.isArray(raw.topicIds) ? raw.topicIds : [],
    customVocabWords: Array.isArray(raw.customVocabWords) ? raw.customVocabWords : [],
    createdBy: raw.createdBy === 'parent' ? 'parent' : 'child',
    studyDays: Array.isArray(raw.studyDays)
      ? raw.studyDays.map((d, idx) => ({
          dayIndex: typeof d?.dayIndex === 'number' ? d.dayIndex : idx + 1,
          dateIso: d?.dateIso || todayIso(),
          title: d?.title || `יום ${idx + 1}`,
          topicIds: Array.isArray(d?.topicIds) ? d.topicIds : [],
          activityType: d?.activityType || 'summary-and-practice',
          completed: Boolean(d?.completed),
        }))
      : [],
    mockResults: Array.isArray(raw.mockResults)
      ? raw.mockResults.map((m, idx) => ({
          id: m?.id || `mock_${idx}`,
          takenAt: typeof m?.takenAt === 'number' ? m.takenAt : Date.now(),
          scorePercent: typeof m?.scorePercent === 'number' ? m.scorePercent : 0,
          totalQuestions: typeof m?.totalQuestions === 'number' ? m.totalQuestions : 0,
          correctCount: typeof m?.correctCount === 'number' ? m.correctCount : 0,
          missedTopicIds: Array.isArray(m?.missedTopicIds) ? m.missedTopicIds : [],
          missedQuestions: Array.isArray(m?.missedQuestions) ? m.missedQuestions : [],
          detailedAnswers: Array.isArray(m?.detailedAnswers) ? m.detailedAnswers : undefined,
        }))
      : [],
    customAiQuestions: Array.isArray(raw.customAiQuestions) ? raw.customAiQuestions : undefined,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
  };
}

function sanitizeProfile(raw: Partial<ChildProfile> | undefined, fallback: ChildProfile): ChildProfile {
  if (!raw || typeof raw !== 'object') return fallback;
  const grade = typeof raw.grade === 'number' ? (raw.grade as GradeLevel) : fallback.grade;
  const rawDiag = raw.diagnostics || ({} as Partial<Record<Subject, DiagnosticState>>);
  return {
    ...fallback,
    ...raw,
    id: fallback.id,
    grade,
    coins: typeof raw.coins === 'number' ? raw.coins : fallback.coins,
    totalCoinsEarned: typeof raw.totalCoinsEarned === 'number' ? raw.totalCoinsEarned : fallback.totalCoinsEarned,
    xp: typeof raw.xp === 'number' ? raw.xp : fallback.xp,
    streakDays: typeof raw.streakDays === 'number' ? raw.streakDays : fallback.streakDays,
    dailyGoalCount: typeof raw.dailyGoalCount === 'number' ? raw.dailyGoalCount : fallback.dailyGoalCount,
    dailyGoalMinutes: typeof raw.dailyGoalMinutes === 'number' ? raw.dailyGoalMinutes : fallback.dailyGoalMinutes,
    todayExercises: typeof raw.todayExercises === 'number' ? raw.todayExercises : 0,
    todayMinutes: typeof raw.todayMinutes === 'number' ? raw.todayMinutes : 0,
    unlockedThemes: Array.isArray(raw.unlockedThemes) ? raw.unlockedThemes : fallback.unlockedThemes,
    unlockedAvatars: Array.isArray(raw.unlockedAvatars) ? raw.unlockedAvatars : fallback.unlockedAvatars,
    unlockedFrames: Array.isArray(raw.unlockedFrames) ? raw.unlockedFrames : fallback.unlockedFrames,
    voiceProfile: raw.voiceProfile || fallback.voiceProfile,
    unlockedSmileys: Array.isArray(raw.unlockedSmileys) ? raw.unlockedSmileys : [],
    activeSmileyId: typeof raw.activeSmileyId === 'string' ? raw.activeSmileyId : '',
    placedSmileys: Array.isArray(raw.placedSmileys) ? raw.placedSmileys : [],
    unlockedWorldItems: Array.isArray(raw.unlockedWorldItems) ? raw.unlockedWorldItems : fallback.unlockedWorldItems,
    placedWorldItems: Array.isArray(raw.placedWorldItems) ? raw.placedWorldItems : fallback.placedWorldItems,
    unlockedScenes: Array.isArray(raw.unlockedScenes) ? raw.unlockedScenes : fallback.unlockedScenes,
    unlockedEffects: Array.isArray(raw.unlockedEffects) ? raw.unlockedEffects : fallback.unlockedEffects,
    baseStations: raw.baseStations && typeof raw.baseStations === 'object' ? { ...raw.baseStations } : {},
    gameUpgrades: {
      magnet: typeof raw.gameUpgrades?.magnet === 'number' ? raw.gameUpgrades.magnet : 0,
      shield: typeof raw.gameUpgrades?.shield === 'number' ? raw.gameUpgrades.shield : 0,
      speed: typeof raw.gameUpgrades?.speed === 'number' ? raw.gameUpgrades.speed : 0,
      multiplier: typeof raw.gameUpgrades?.multiplier === 'number' ? raw.gameUpgrades.multiplier : 0,
    },
    savedPractice:
      raw.savedPractice && typeof raw.savedPractice === 'object' && Array.isArray(raw.savedPractice.questions)
        ? raw.savedPractice
        : undefined,
    savedLesson:
      raw.savedLesson && typeof raw.savedLesson === 'object' && raw.savedLesson.topicId
        ? raw.savedLesson
        : undefined,
    worldHighScore: typeof raw.worldHighScore === 'number' ? raw.worldHighScore : 0,
    worldMiniGameDateIso: raw.worldMiniGameDateIso ?? null,
    reassessmentDismissedVer:
      raw.reassessmentDismissedVer && typeof raw.reassessmentDismissedVer === 'object'
        ? { ...raw.reassessmentDismissedVer }
        : {},
    parentNotes: Array.isArray(raw.parentNotes) ? raw.parentNotes : [],
    badges: Array.isArray(raw.badges) ? raw.badges : fallback.badges,
    tracedLetters: Array.isArray(raw.tracedLetters) ? raw.tracedLetters : [],
    diagnostics: {
      math: sanitizeDiagnostic(rawDiag.math, 'math', grade),
      geometry: sanitizeDiagnostic(rawDiag.geometry, 'geometry', grade),
      english: sanitizeDiagnostic(rawDiag.english, 'english', grade),
      hebrew: sanitizeDiagnostic(rawDiag.hebrew, 'hebrew', grade),
    },
    mastery: raw.mastery && typeof raw.mastery === 'object' ? { ...raw.mastery } : {},
    journeyStageIndex: {
      math: raw.journeyStageIndex?.math || 0,
      geometry: raw.journeyStageIndex?.geometry || 0,
      english: raw.journeyStageIndex?.english || 0,
      hebrew: raw.journeyStageIndex?.hebrew || 0,
    },
    multiplicationStats:
      raw.multiplicationStats && typeof raw.multiplicationStats === 'object' ? { ...raw.multiplicationStats } : {},
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
}

function sanitizeFeedbackReport(raw: Partial<UserFeedbackReport> | undefined): UserFeedbackReport | null {
  if (!raw || typeof raw !== 'object' || !raw.id || !raw.message) return null;
  return {
    id: String(raw.id),
    childId: raw.childId || 'guest',
    childName: raw.childName || 'אורח',
    childGrade: typeof raw.childGrade === 'number' ? (raw.childGrade as GradeLevel) : undefined,
    screenId: raw.screenId || 'unknown',
    screenLabel: raw.screenLabel || 'מסך לא ידוע',
    subject: raw.subject,
    topicId: raw.topicId,
    topicTitle: raw.topicTitle,
    questionSnapshot: raw.questionSnapshot,
    screenshotDataUrl:
      typeof raw.screenshotDataUrl === 'string' && raw.screenshotDataUrl.startsWith('data:image/')
        ? raw.screenshotDataUrl
        : undefined,
    category:
      raw.category === 'question-unclear' || raw.category === 'audio-mic' || raw.category === 'idea'
        ? raw.category
        : 'bug',
    message: String(raw.message),
    appVersion: raw.appVersion || '3.2.2',
    platform: raw.platform || 'Web',
    viewport: raw.viewport || '',
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    status: raw.status === 'reviewed' || raw.status === 'resolved' ? raw.status : 'new',
  };
}

function mergeTombstones(
  localMap?: Record<string, number>,
  remoteMap?: Record<string, number>
): Record<string, number> {
  const merged: Record<string, number> = {};
  for (const [id, ts] of Object.entries(localMap || {})) {
    if (typeof ts === 'number' && ts > 0) merged[id] = ts;
  }
  for (const [id, ts] of Object.entries(remoteMap || {})) {
    if (typeof ts === 'number' && ts > 0) merged[id] = Math.max(merged[id] || 0, ts);
  }
  // Keep newest 200 tombstones so payload stays compact
  const entries = Object.entries(merged)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 200);
  return Object.fromEntries(entries);
}

function mergeFeedbackReports(
  localArr: UserFeedbackReport[] | undefined,
  remoteArr: UserFeedbackReport[] | undefined,
  deletedIds?: Record<string, number>
): UserFeedbackReport[] {
  const map = new Map<string, UserFeedbackReport>();
  for (const r of localArr || []) {
    const clean = sanitizeFeedbackReport(r);
    if (clean) map.set(clean.id, clean);
  }
  for (const r of remoteArr || []) {
    const clean = sanitizeFeedbackReport(r);
    if (!clean) continue;
    const prev = map.get(clean.id);
    if (!prev || (clean.updatedAt || 0) >= (prev.updatedAt || 0)) {
      map.set(clean.id, {
        ...clean,
        screenshotDataUrl: clean.screenshotDataUrl || prev?.screenshotDataUrl,
      });
    }
  }
  if (deletedIds) {
    for (const [id, delTs] of Object.entries(deletedIds)) {
      const existing = map.get(id);
      if (existing && delTs >= (existing.updatedAt || existing.createdAt || 0)) {
        map.delete(id);
      }
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 120)
    .map((rep, idx) => (idx < 25 ? rep : { ...rep, screenshotDataUrl: undefined }));
}

/**
 * Conflict-free deep merge between local and remote states!
 * 100% backward-compatible with earlier cloud data — seamlessly adds geometry, tombstones & feedbackReports
 * while preserving all existing cloud progress & sync settings!
 */
export function mergeAppStates(local: AppState, remote: AppState): AppState {
  const defaults = createInitialAppState();
  const safeLocalProfiles = {
    eliav: sanitizeProfile(local.profiles?.eliav, defaults.profiles.eliav),
    hodaya: sanitizeProfile(local.profiles?.hodaya, defaults.profiles.hodaya),
    tehila: sanitizeProfile(local.profiles?.tehila, defaults.profiles.tehila),
  };

  if (!remote || !remote.profiles) {
    const cleanLocalExams: Record<string, ExamPlan> = {};
    for (const [id, ex] of Object.entries(local.exams || {})) {
      const clean = sanitizeExamPlan(ex);
      if (clean) cleanLocalExams[id] = clean;
    }
    return {
      ...local,
      profiles: safeLocalProfiles,
      exams: cleanLocalExams,
      deletedExamIds: mergeTombstones(local.deletedExamIds, undefined),
      deletedFeedbackIds: mergeTombstones(local.deletedFeedbackIds, undefined),
      feedbackReports: mergeFeedbackReports(local.feedbackReports, [], local.deletedFeedbackIds),
    };
  }

  const mergedProfiles: Record<ChildId, ChildProfile> = {
    eliav: mergeProfile(safeLocalProfiles.eliav, remote.profiles.eliav, defaults.profiles.eliav),
    hodaya: mergeProfile(safeLocalProfiles.hodaya, remote.profiles.hodaya, defaults.profiles.hodaya),
    tehila: mergeProfile(safeLocalProfiles.tehila, remote.profiles.tehila, defaults.profiles.tehila),
  };

  const deletedExamIds = mergeTombstones(local.deletedExamIds, remote.deletedExamIds);
  const deletedFeedbackIds = mergeTombstones(local.deletedFeedbackIds, remote.deletedFeedbackIds);

  // Merge exams by id & updatedAt, honoring deletion tombstones!
  const mergedExams: Record<string, ExamPlan> = {};
  for (const [id, lExam] of Object.entries(local.exams || {})) {
    const clean = sanitizeExamPlan(lExam);
    if (clean) mergedExams[id] = clean;
  }
  for (const [id, rExam] of Object.entries(remote.exams || {})) {
    const cleanR = sanitizeExamPlan(rExam);
    if (!cleanR) continue;
    const lExam = mergedExams[id];
    if (!lExam || (cleanR.updatedAt || 0) > (lExam.updatedAt || 0)) {
      mergedExams[id] = cleanR;
    }
  }
  for (const [id, delTs] of Object.entries(deletedExamIds)) {
    const ex = mergedExams[id];
    if (ex && delTs >= (ex.updatedAt || ex.createdAt || 0)) {
      delete mergedExams[id];
    }
  }

  // Merge settings preferring newer updatedAt; allow intentional empty-string clearing on newer side!
  const lSet = local.settings || defaults.settings;
  const rSet = remote.settings || lSet;
  const lUpdated = lSet.updatedAt || 0;
  const rUpdated = rSet.updatedAt || 0;
  const useRemoteSettings = rUpdated > lUpdated;
  const chosenBase = useRemoteSettings ? { ...lSet, ...rSet } : { ...rSet, ...lSet };
  const newerSide = useRemoteSettings ? rSet : lSet;
  const olderSide = useRemoteSettings ? lSet : rSet;
  const resolveApiKey = (newerVal: string | undefined, olderVal: string | undefined): string => {
    // If newer side has a newer timestamp and explicitly set '' (cleared), keep ''!
    // If timestamps are tied (e.g. fresh device with updatedAt=0 pairing to cloud), inherit non-empty key!
    if (Math.max(lUpdated, rUpdated) > 0 && lUpdated !== rUpdated && typeof newerVal === 'string') {
      return newerVal;
    }
    return newerVal || olderVal || '';
  };

  const mergedSettings = {
    ...chosenBase,
    geminiApiKey: resolveApiKey(newerSide.geminiApiKey, olderSide.geminiApiKey),
    externalTtsApiKey: resolveApiKey(newerSide.externalTtsApiKey, olderSide.externalTtsApiKey),
    voiceProfile: chosenBase.voiceProfile || defaults.settings.voiceProfile,
    externalTtsProvider: chosenBase.externalTtsProvider || 'builtin',
    sync:
      lSet.sync && lSet.sync.provider !== 'none'
        ? { ...rSet.sync, ...lSet.sync }
        : rSet.sync && rSet.sync.provider !== 'none'
          ? { ...lSet.sync, ...rSet.sync }
          : lSet.sync || defaults.settings.sync,
  };

  return {
    version: Math.max(6, local.version || 1, remote.version || 1),
    profiles: mergedProfiles,
    exams: mergedExams,
    deletedExamIds,
    deletedFeedbackIds,
    feedbackReports: mergeFeedbackReports(local.feedbackReports, remote.feedbackReports, deletedFeedbackIds),
    settings: mergedSettings,
  };
}

function mergeProfile(localRaw: ChildProfile, remoteRaw: ChildProfile | undefined, fallback: ChildProfile): ChildProfile {
  const local = sanitizeProfile(localRaw, fallback);
  if (!remoteRaw) return local;
  const remote = sanitizeProfile(remoteRaw, fallback);

  const localTs = local.updatedAt || 0;
  const remoteTs = remote.updatedAt || 0;
  const newer = remoteTs >= localTs && remoteTs > 0 ? remote : localTs > 0 ? local : remote;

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

  // Merge upgradeable base stations taking max level per station
  const baseStations: Record<string, number> = { ...(local.baseStations || {}) };
  for (const [sid, lvl] of Object.entries(remote.baseStations || {})) {
    baseStations[sid] = Math.max(baseStations[sid] || 0, typeof lvl === 'number' ? lvl : 0);
  }

  const gameUpgrades = {
    magnet: Math.max(local.gameUpgrades?.magnet || 0, remote.gameUpgrades?.magnet || 0),
    shield: Math.max(local.gameUpgrades?.shield || 0, remote.gameUpgrades?.shield || 0),
    speed: Math.max(local.gameUpgrades?.speed || 0, remote.gameUpgrades?.speed || 0),
    multiplier: Math.max(local.gameUpgrades?.multiplier || 0, remote.gameUpgrades?.multiplier || 0),
  };

  // Merge diagnostics per subject safely (ALWAYS sanitized against Firebase-stripped empty arrays!)
  const mergeDiag = (sub: Subject): DiagnosticState => {
    const ld = sanitizeDiagnostic(local.diagnostics?.[sub], sub, local.grade);
    const rd = sanitizeDiagnostic(remote.diagnostics?.[sub], sub, remote.grade);
    if ((rd.updatedAt || 0) > (ld.updatedAt || 0)) return rd;
    if ((ld.updatedAt || 0) > (rd.updatedAt || 0)) return ld;
    if (rd.status === 'completed' && ld.status !== 'completed') return rd;
    if ((rd.answers?.length || 0) > (ld.answers?.length || 0)) return rd;
    return ld;
  };

  const today = todayIso();
  const localTodayEx = local.todayDateIso === today ? local.todayExercises : 0;
  const remoteTodayEx = remote.todayDateIso === today ? remote.todayExercises : 0;
  const localTodayMin = local.todayDateIso === today ? local.todayMinutes : 0;
  const remoteTodayMin = remote.todayDateIso === today ? remote.todayMinutes : 0;

  // Merge parent gift notes by id (preserving seen=true if seen on either device!)
  const noteMap = new Map<string, ParentNoteGift>();
  for (const n of local.parentNotes || []) noteMap.set(n.id, n);
  for (const n of remote.parentNotes || []) {
    const prev = noteMap.get(n.id);
    noteMap.set(n.id, prev ? { ...n, seen: prev.seen || n.seen } : n);
  }
  const parentNotes = Array.from(noteMap.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 30);

  // Merge companion pet taking higher growth points & newer pet selection
  const basePet = newer.pet || local.pet || remote.pet;
  const mergedPet = basePet
    ? {
        ...basePet,
        xp: Math.max(local.pet?.xp || 0, remote.pet?.xp || 0),
        happiness: Math.max(local.pet?.happiness || 60, remote.pet?.happiness || 60),
      }
    : undefined;

  const pickLatestIso = (a?: string | null, b?: string | null) => {
    if (!a) return b || null;
    if (!b) return a;
    return a >= b ? a : b;
  };

  return {
    ...local,
    ...newer,
    xp: Math.max(local.xp || 0, remote.xp || 0),
    totalCoinsEarned: Math.max(local.totalCoinsEarned || 0, remote.totalCoinsEarned || 0),
    coins: newer.coins ?? local.coins,
    streakDays: Math.max(local.streakDays || 0, remote.streakDays || 0),
    todayDateIso: today,
    todayExercises: Math.max(localTodayEx, remoteTodayEx),
    todayMinutes: Math.max(localTodayMin, remoteTodayMin),
    unlockedThemes: Array.from(new Set([...(local.unlockedThemes || []), ...(remote.unlockedThemes || [])])),
    unlockedAvatars: Array.from(new Set([...(local.unlockedAvatars || []), ...(remote.unlockedAvatars || [])])),
    unlockedFrames: Array.from(new Set([...(local.unlockedFrames || []), ...(remote.unlockedFrames || [])])),
    voiceProfile: newer.voiceProfile || local.voiceProfile || fallback.voiceProfile,
    unlockedSmileys: Array.from(new Set([...(local.unlockedSmileys || []), ...(remote.unlockedSmileys || [])])),
    activeSmileyId: newer.activeSmileyId ?? local.activeSmileyId ?? '',
    placedSmileys: Array.isArray(newer.placedSmileys)
      ? newer.placedSmileys
      : Array.isArray(local.placedSmileys)
        ? local.placedSmileys
        : [],
    unlockedWorldItems: Array.from(
      new Set([...(local.unlockedWorldItems || []), ...(remote.unlockedWorldItems || [])])
    ),
    placedWorldItems: Array.isArray(newer.placedWorldItems)
      ? newer.placedWorldItems
      : Array.isArray(local.placedWorldItems)
        ? local.placedWorldItems
        : [],
    unlockedScenes: Array.from(
      new Set([...(local.unlockedScenes || fallback.unlockedScenes || ['israel-day']), ...(remote.unlockedScenes || [])])
    ),
    reassessmentDismissedVer: {
      math: Math.max(local.reassessmentDismissedVer?.math || 0, remote.reassessmentDismissedVer?.math || 0),
      geometry: Math.max(local.reassessmentDismissedVer?.geometry || 0, remote.reassessmentDismissedVer?.geometry || 0),
      english: Math.max(local.reassessmentDismissedVer?.english || 0, remote.reassessmentDismissedVer?.english || 0),
      hebrew: Math.max(local.reassessmentDismissedVer?.hebrew || 0, remote.reassessmentDismissedVer?.hebrew || 0),
    },
    unlockedEffects: Array.from(
      new Set([...(local.unlockedEffects || ['none']), ...(remote.unlockedEffects || [])])
    ),
    worldScene: newer.worldScene || local.worldScene || fallback.worldScene || 'israel-day',
    worldEffect: newer.worldEffect || local.worldEffect || 'none',
    baseStations,
    gameUpgrades,
    savedPractice: newer.savedPractice,
    savedLesson: newer.savedLesson,
    worldHighScore: Math.max(local.worldHighScore || 0, remote.worldHighScore || 0),
    worldMiniGameDateIso: pickLatestIso(local.worldMiniGameDateIso, remote.worldMiniGameDateIso),
    pet: mergedPet,
    parentNotes,
    dailyRiddleDoneDate: pickLatestIso(local.dailyRiddleDoneDate, remote.dailyRiddleDoneDate),
    dailyChallengeDoneDate: pickLatestIso(local.dailyChallengeDoneDate, remote.dailyChallengeDoneDate),
    badges: Array.from(new Set([...(local.badges || []), ...(remote.badges || [])])),
    tracedLetters: Array.from(new Set([...(local.tracedLetters || []), ...(remote.tracedLetters || [])])),
    diagnostics: {
      math: mergeDiag('math'),
      geometry: mergeDiag('geometry'),
      english: mergeDiag('english'),
      hebrew: mergeDiag('hebrew'),
    },
    mastery,
    journeyStageIndex: {
      math: Math.max(local.journeyStageIndex?.math || 0, remote.journeyStageIndex?.math || 0),
      geometry: Math.max(local.journeyStageIndex?.geometry || 0, remote.journeyStageIndex?.geometry || 0),
      english: Math.max(local.journeyStageIndex?.english || 0, remote.journeyStageIndex?.english || 0),
      hebrew: Math.max(local.journeyStageIndex?.hebrew || 0, remote.journeyStageIndex?.hebrew || 0),
    },
    multiplicationStats,
    sessions,
    updatedAt: Math.max(localTs, remoteTs),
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
