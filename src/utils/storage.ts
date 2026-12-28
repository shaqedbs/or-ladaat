import type {
  AppState,
  ChildId,
  ChildProfile,
  CloudSyncConfig,
  DiagnosticState,
  ExamPlan,
  ExamStudyDay,
  GradeLevel,
  MockExamResult,
  ParentNoteGift,
  PracticeSessionLog,
  QuestionDifficulty,
  Subject,
  TopicMastery,
  TopicSessionResult,
  UserFeedbackReport,
} from '../types';
import { todayIso } from './hebrew';

const STORAGE_KEY = 'or_ladaat_state_v1';
export const CORRUPT_BACKUP_STORAGE_KEY = 'or_ladaat_state_corrupt_backup';
const CLOUD_FETCH_TIMEOUT_MS = 12_000;
const MAX_IMPORT_JSON_BYTES = 5 * 1024 * 1024;
const MAX_SCREENSHOT_DATA_URL_LEN = 280 * 1024;
const SAFE_SCREENSHOT_DATA_URL_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.2.2';

export interface StorageWarning {
  code: 'quota-trimmed' | 'quota-exceeded' | 'corrupt-backup';
  messageHe: string;
  timestamp: number;
}

const storageWarningListeners = new Set<(warning: StorageWarning) => void>();
let lastStorageWarning: StorageWarning | null = null;

function emitStorageWarning(code: StorageWarning['code'], messageHe: string): void {
  const warning: StorageWarning = { code, messageHe, timestamp: Date.now() };
  lastStorageWarning = warning;
  storageWarningListeners.forEach((fn) => {
    try {
      fn(warning);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeStorageWarning(listener: (warning: StorageWarning) => void): () => void {
  storageWarningListeners.add(listener);
  return () => {
    storageWarningListeners.delete(listener);
  };
}

export function getLastStorageWarning(): StorageWarning | null {
  return lastStorageWarning;
}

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
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createInitialAppState();
    return mergeAppStates(base, parsed as AppState);
  } catch {
    if (raw) {
      try {
        localStorage.setItem(CORRUPT_BACKUP_STORAGE_KEY, raw);
      } catch {
        // ignore backup quota errors
      }
      emitStorageWarning(
        'corrupt-backup',
        'נמצא קובץ מצב מקומי פגום — גיבוי נשמר במכשיר והאפליקציה אופסה למצב בטוח.'
      );
    }
    return createInitialAppState();
  }
}

function stripFeedbackScreenshots(state: AppState): AppState {
  if (!Array.isArray(state.feedbackReports) || state.feedbackReports.length === 0) return state;
  return {
    ...state,
    feedbackReports: state.feedbackReports.map((rep) => ({ ...rep, screenshotDataUrl: undefined })),
  };
}

function trimHeavyHistory(state: AppState): AppState {
  const base = stripFeedbackScreenshots(state);
  const trimProfile = (p: ChildProfile): ChildProfile => ({
    ...p,
    sessions: Array.isArray(p.sessions) ? p.sessions.slice(-80) : [],
    savedPractice: p.savedPractice
      ? {
          ...p.savedPractice,
          detailedAnswers: [],
        }
      : p.savedPractice,
  });
  const trimmedExams: Record<string, ExamPlan> = {};
  for (const [id, ex] of Object.entries(base.exams || {})) {
    trimmedExams[id] = {
      ...ex,
      mockResults: Array.isArray(ex.mockResults)
        ? ex.mockResults.map((m) => ({ ...m, detailedAnswers: undefined }))
        : [],
    };
  }
  return {
    ...base,
    exams: trimmedExams,
    profiles: {
      eliav: trimProfile(base.profiles.eliav),
      hodaya: trimProfile(base.profiles.hodaya),
      tehila: trimProfile(base.profiles.tehila),
    },
  };
}

export function saveLocalState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Fallback 1: omit large screenshot data URLs from feedbackReports first
    try {
      const withoutScreenshots = stripFeedbackScreenshots(state);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutScreenshots));
      emitStorageWarning(
        'quota-trimmed',
        'האחסון המקומי כמעט מלא — צילומי המסך בדיווחים הוסרו כדי לשמור את ההתקדמות.'
      );
      return true;
    } catch {
      // Fallback 2: also trim detailedAnswers & older sessions
      try {
        const trimmed = trimHeavyHistory(state);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
        emitStorageWarning(
          'quota-trimmed',
          'האחסון המקומי מלא — היסטוריה מפורטת קוצצה כדי להמשיך לשמור את ההתקדמות.'
        );
        return true;
      } catch {
        emitStorageWarning(
          'quota-exceeded',
          'האחסון במכשיר מלא ולא ניתן לשמור שינויים מקומיים. מומלץ לייצא גיבוי או לפנות מקום.'
        );
        return false;
      }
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

const VALID_SUBJECTS: readonly Subject[] = ['math', 'geometry', 'english', 'hebrew'];
const VALID_DIFFICULTIES: readonly QuestionDifficulty[] = ['basic', 'standard', 'challenge'];

function isValidSubject(val: unknown): val is Subject {
  return typeof val === 'string' && (VALID_SUBJECTS as readonly string[]).includes(val);
}

function toNonNegInt(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : fallback;
}

export function sanitizeTopicMastery(
  topicId: string,
  raw: Partial<TopicMastery> | undefined
): TopicMastery | null {
  if (!raw || typeof raw !== 'object') return null;
  const cleanId = typeof raw.topicId === 'string' && raw.topicId.trim() ? raw.topicId.trim() : topicId;
  if (!cleanId) return null;

  const rawStars =
    typeof raw.stars === 'number' && Number.isFinite(raw.stars)
      ? Math.max(0, Math.min(3, Math.round(raw.stars)))
      : 0;
  const rawScore =
    typeof raw.score === 'number' && Number.isFinite(raw.score)
      ? Math.max(0, Math.min(100, Math.round(raw.score)))
      : 0;

  const masteredSubSkills = Array.isArray(raw.masteredSubSkills)
    ? Array.from(
        new Set(
          raw.masteredSubSkills
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .map((s) => s.trim())
        )
      )
    : [];

  const difficultyTier: QuestionDifficulty | undefined =
    typeof raw.difficultyTier === 'string' &&
    (VALID_DIFFICULTIES as readonly string[]).includes(raw.difficultyTier)
      ? (raw.difficultyTier as QuestionDifficulty)
      : undefined;

  const cleanCorrect =
    typeof raw.cleanCorrect === 'number' && Number.isFinite(raw.cleanCorrect) && raw.cleanCorrect >= 0
      ? Math.floor(raw.cleanCorrect)
      : undefined;

  const hintedCorrect =
    typeof raw.hintedCorrect === 'number' && Number.isFinite(raw.hintedCorrect) && raw.hintedCorrect >= 0
      ? Math.floor(raw.hintedCorrect)
      : undefined;

  const needsReinforcement =
    typeof raw.needsReinforcement === 'boolean' ? raw.needsReinforcement : undefined;

  const result: TopicMastery = {
    topicId: cleanId,
    attempts: toNonNegInt(raw.attempts, 0),
    correct: toNonNegInt(raw.correct, 0),
    dontKnow: toNonNegInt(raw.dontKnow, 0),
    score: rawScore,
    stars: rawStars as 0 | 1 | 2 | 3,
    masteredSubSkills,
    updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
  };

  if (difficultyTier !== undefined) result.difficultyTier = difficultyTier;
  if (needsReinforcement !== undefined) result.needsReinforcement = needsReinforcement;
  if (cleanCorrect !== undefined) result.cleanCorrect = cleanCorrect;
  if (hintedCorrect !== undefined) result.hintedCorrect = hintedCorrect;

  return result;
}

export function sanitizeSavedPractice(
  raw: Partial<NonNullable<ChildProfile['savedPractice']>> | null | undefined
): ChildProfile['savedPractice'] {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.questions)) return undefined;
  const questions = raw.questions.filter((q) => q && typeof q === 'object');
  if (questions.length === 0) return undefined;

  const modeType: NonNullable<ChildProfile['savedPractice']>['modeType'] =
    raw.modeType === 'exam-practice' ||
    raw.modeType === 'mock-exam' ||
    raw.modeType === 'daily-challenge'
      ? raw.modeType
      : 'topic';

  const topicResults: Record<string, TopicSessionResult> = {};
  if (raw.topicResults && typeof raw.topicResults === 'object' && !Array.isArray(raw.topicResults)) {
    for (const [tid, tr] of Object.entries(raw.topicResults)) {
      if (!tr || typeof tr !== 'object') continue;
      const entry: TopicSessionResult = {
        correct: toNonNegInt(tr.correct, 0),
        total: toNonNegInt(tr.total, 0),
        dontKnow: toNonNegInt(tr.dontKnow, 0),
        cleanSubSkills: Array.isArray(tr.cleanSubSkills)
          ? Array.from(
              new Set(
                tr.cleanSubSkills
                  .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
                  .map((s) => s.trim())
              )
            )
          : [],
      };
      if (typeof tr.weightedCorrect === 'number' && Number.isFinite(tr.weightedCorrect) && tr.weightedCorrect >= 0) {
        entry.weightedCorrect = tr.weightedCorrect;
      }
      if (typeof tr.cleanCorrect === 'number' && Number.isFinite(tr.cleanCorrect) && tr.cleanCorrect >= 0) {
        entry.cleanCorrect = Math.floor(tr.cleanCorrect);
      }
      if (typeof tr.hintedCorrect === 'number' && Number.isFinite(tr.hintedCorrect) && tr.hintedCorrect >= 0) {
        entry.hintedCorrect = Math.floor(tr.hintedCorrect);
      }
      topicResults[tid] = entry;
    }
  }

  const rawStep = toNonNegInt(raw.stepIndex, 0);
  const clampedStep = Math.max(0, Math.min(questions.length - 1, rawStep));

  return {
    subject: isValidSubject(raw.subject) ? raw.subject : 'math',
    modeType,
    topicId: typeof raw.topicId === 'string' ? raw.topicId : undefined,
    examId: typeof raw.examId === 'string' ? raw.examId : undefined,
    examDayIndex:
      typeof raw.examDayIndex === 'number' && Number.isFinite(raw.examDayIndex)
        ? Math.floor(raw.examDayIndex)
        : undefined,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : 'תרגול',
    isJourney: typeof raw.isJourney === 'boolean' ? raw.isJourney : undefined,
    questions,
    stepIndex: clampedStep,
    correctCount: toNonNegInt(raw.correctCount, 0),
    dontKnowCount: toNonNegInt(raw.dontKnowCount, 0),
    missedQuestions: Array.isArray(raw.missedQuestions)
      ? raw.missedQuestions.filter((q) => q && typeof q === 'object')
      : [],
    detailedAnswers: Array.isArray(raw.detailedAnswers)
      ? raw.detailedAnswers.filter((a) => a && typeof a === 'object')
      : [],
    topicResults,
    savedAt: typeof raw.savedAt === 'number' && Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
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

function mergeExamPlan(localExam: ExamPlan, remoteExam: ExamPlan): ExamPlan {
  const remoteNewer = (remoteExam.updatedAt || 0) > (localExam.updatedAt || 0);
  const primary = remoteNewer ? remoteExam : localExam;
  const secondary = remoteNewer ? localExam : remoteExam;

  // Deep merge studyDays: OR on completed matched by dayIndex or dateIso
  const secondaryByIndex = new Map<number, ExamStudyDay>();
  const secondaryByDate = new Map<string, ExamStudyDay>();
  for (const d of secondary.studyDays || []) {
    secondaryByIndex.set(d.dayIndex, d);
    if (d.dateIso) secondaryByDate.set(d.dateIso, d);
  }
  const seenDayIndices = new Set<number>();
  const studyDays: ExamStudyDay[] = (primary.studyDays || []).map((d) => {
    seenDayIndices.add(d.dayIndex);
    const match = secondaryByIndex.get(d.dayIndex) || (d.dateIso ? secondaryByDate.get(d.dateIso) : undefined);
    return match ? { ...d, completed: Boolean(d.completed || match.completed) } : d;
  });
  for (const d of secondary.studyDays || []) {
    if (!seenDayIndices.has(d.dayIndex)) {
      seenDayIndices.add(d.dayIndex);
      studyDays.push(d);
    }
  }
  studyDays.sort((a, b) => a.dayIndex - b.dayIndex);

  // Union mockResults by id
  const mockMap = new Map<string, MockExamResult>();
  for (const m of secondary.mockResults || []) {
    if (m?.id) mockMap.set(m.id, m);
  }
  for (const m of primary.mockResults || []) {
    if (!m?.id) continue;
    const prev = mockMap.get(m.id);
    if (!prev) {
      mockMap.set(m.id, m);
    } else {
      mockMap.set(m.id, {
        ...prev,
        ...m,
        detailedAnswers:
          m.detailedAnswers && m.detailedAnswers.length > 0 ? m.detailedAnswers : prev.detailedAnswers,
      });
    }
  }
  const mockResults = Array.from(mockMap.values()).sort((a, b) => (a.takenAt || 0) - (b.takenAt || 0));

  return {
    ...primary,
    studyDays,
    mockResults,
    customAiQuestions:
      primary.customAiQuestions && primary.customAiQuestions.length > 0
        ? primary.customAiQuestions
        : secondary.customAiQuestions,
    createdAt: Math.min(localExam.createdAt || Date.now(), remoteExam.createdAt || Date.now()),
    updatedAt: Math.max(localExam.updatedAt || 0, remoteExam.updatedAt || 0),
  };
}

function sanitizeProfile(raw: Partial<ChildProfile> | undefined, fallback: ChildProfile): ChildProfile {
  if (!raw || typeof raw !== 'object') return fallback;
  const grade = typeof raw.grade === 'number' ? (raw.grade as GradeLevel) : fallback.grade;
  const rawDiag = raw.diagnostics || ({} as Partial<Record<Subject, DiagnosticState>>);
  const cleanMastery: Record<string, TopicMastery> = {};
  if (raw.mastery && typeof raw.mastery === 'object' && !Array.isArray(raw.mastery)) {
    for (const [tid, tm] of Object.entries(raw.mastery)) {
      const sanitized = sanitizeTopicMastery(tid, tm);
      if (sanitized) cleanMastery[tid] = sanitized;
    }
  }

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
    savedPractice: sanitizeSavedPractice(raw.savedPractice),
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
    mastery: cleanMastery,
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

export function sanitizeFeedbackReport(raw: Partial<UserFeedbackReport> | undefined): UserFeedbackReport | null {
  if (!raw || typeof raw !== 'object' || !raw.id || !raw.message) return null;
  const screenshotDataUrl =
    typeof raw.screenshotDataUrl === 'string' &&
    raw.screenshotDataUrl.length <= MAX_SCREENSHOT_DATA_URL_LEN &&
    SAFE_SCREENSHOT_DATA_URL_RE.test(raw.screenshotDataUrl)
      ? raw.screenshotDataUrl
      : undefined;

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
    screenshotDataUrl,
    category:
      raw.category === 'question-unclear' || raw.category === 'audio-mic' || raw.category === 'idea'
        ? raw.category
        : 'bug',
    message: String(raw.message),
    appVersion: raw.appVersion || APP_VERSION,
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

  // Deep-merge exams (studyDays OR on completed, mockResults union by id), honoring deletion tombstones!
  const mergedExams: Record<string, ExamPlan> = {};
  for (const [id, lExam] of Object.entries(local.exams || {})) {
    const clean = sanitizeExamPlan(lExam);
    if (clean) mergedExams[id] = clean;
  }
  for (const [id, rExam] of Object.entries(remote.exams || {})) {
    const cleanR = sanitizeExamPlan(rExam);
    if (!cleanR) continue;
    const lExam = mergedExams[id];
    mergedExams[id] = lExam ? mergeExamPlan(lExam, cleanR) : cleanR;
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

  const preserveLocalSecrets = lSet.syncSecretsToCloud === false || rSet.syncSecretsToCloud === false;

  const resolveApiKey = (
    newerVal: string | undefined,
    olderVal: string | undefined,
    localVal: string | undefined
  ): string => {
    if (preserveLocalSecrets && localVal) {
      return localVal;
    }
    // If newer side has a newer timestamp and explicitly set '' (cleared), keep ''!
    // If timestamps are tied (e.g. fresh device with updatedAt=0 pairing to cloud), inherit non-empty key!
    if (Math.max(lUpdated, rUpdated) > 0 && lUpdated !== rUpdated && typeof newerVal === 'string') {
      return newerVal;
    }
    return newerVal || olderVal || '';
  };

  const resolveParentPin = (): string => {
    if (preserveLocalSecrets && lSet.parentPin?.trim()) {
      return lSet.parentPin;
    }
    if (newerSide.parentPin && newerSide.parentPin.trim()) return newerSide.parentPin;
    if (olderSide.parentPin && olderSide.parentPin.trim()) return olderSide.parentPin;
    return defaults.settings.parentPin;
  };

  const mergedSettings = {
    ...chosenBase,
    parentPin: resolveParentPin(),
    geminiApiKey: resolveApiKey(newerSide.geminiApiKey, olderSide.geminiApiKey, lSet.geminiApiKey),
    externalTtsApiKey: resolveApiKey(
      newerSide.externalTtsApiKey,
      olderSide.externalTtsApiKey,
      lSet.externalTtsApiKey
    ),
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

  // Merge topic mastery: stars/score/difficultyTier/needsReinforcement follow newer updatedAt
  // (never Math.max on stars!), while preserving v3+ fields if newer record came from an older device,
  // unioning masteredSubSkills, and taking Math.max on monotonic counters.
  const mastery: Record<string, TopicMastery> = { ...(local.mastery || {}) };
  for (const [tid, rm] of Object.entries(remote.mastery || {})) {
    const lm = mastery[tid];
    if (!lm) {
      mastery[tid] = rm;
      continue;
    }
    const rTs = rm.updatedAt || 0;
    const lTs = lm.updatedAt || 0;
    const remotePrimary = rTs > lTs || (rTs === lTs && (rm.attempts || 0) > (lm.attempts || 0));
    const primary = remotePrimary ? rm : lm;
    const secondary = remotePrimary ? lm : rm;

    const mergedSubSkills = Array.from(
      new Set([...(lm.masteredSubSkills || []), ...(rm.masteredSubSkills || [])])
    );

    const hasCleanCorrect = lm.cleanCorrect !== undefined || rm.cleanCorrect !== undefined;
    const hasHintedCorrect = lm.hintedCorrect !== undefined || rm.hintedCorrect !== undefined;

    const mergedEntry: TopicMastery = {
      topicId: primary.topicId || tid,
      attempts: Math.max(lm.attempts || 0, rm.attempts || 0),
      correct: Math.max(lm.correct || 0, rm.correct || 0),
      dontKnow: Math.max(lm.dontKnow || 0, rm.dontKnow || 0),
      score: primary.score,
      stars: primary.stars,
      masteredSubSkills: mergedSubSkills,
      updatedAt: Math.max(lTs, rTs),
    };

    const difficultyTier = primary.difficultyTier ?? secondary.difficultyTier;
    if (difficultyTier !== undefined) mergedEntry.difficultyTier = difficultyTier;

    const needsReinforcement =
      primary.needsReinforcement !== undefined
        ? primary.needsReinforcement
        : secondary.needsReinforcement;
    if (needsReinforcement !== undefined) mergedEntry.needsReinforcement = needsReinforcement;

    if (hasCleanCorrect) {
      mergedEntry.cleanCorrect = Math.max(lm.cleanCorrect ?? 0, rm.cleanCorrect ?? 0);
    }
    if (hasHintedCorrect) {
      mergedEntry.hintedCorrect = Math.max(lm.hintedCorrect ?? 0, rm.hintedCorrect ?? 0);
    }

    mastery[tid] = mergedEntry;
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

  // Derive streakDays from the record with the newer lastActiveDateIso (only Math.max on equal date)
  const lLastActive = local.lastActiveDateIso || null;
  const rLastActive = remote.lastActiveDateIso || null;
  const mergedLastActiveDateIso = pickLatestIso(lLastActive, rLastActive);
  let mergedStreakDays: number;
  if (lLastActive && rLastActive) {
    if (rLastActive > lLastActive) {
      mergedStreakDays = remote.streakDays || 0;
    } else if (lLastActive > rLastActive) {
      mergedStreakDays = local.streakDays || 0;
    } else {
      mergedStreakDays = Math.max(local.streakDays || 0, remote.streakDays || 0);
    }
  } else if (rLastActive && !lLastActive) {
    mergedStreakDays = remote.streakDays || 0;
  } else if (lLastActive && !rLastActive) {
    mergedStreakDays = local.streakDays || 0;
  } else {
    mergedStreakDays = Math.max(local.streakDays || 0, remote.streakDays || 0);
  }

  return {
    ...local,
    ...newer,
    xp: Math.max(local.xp || 0, remote.xp || 0),
    totalCoinsEarned: Math.max(local.totalCoinsEarned || 0, remote.totalCoinsEarned || 0),
    coins: newer.coins ?? local.coins,
    lastActiveDateIso: mergedLastActiveDateIso,
    streakDays: mergedStreakDays,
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

// ============================================================================
// Pure-JS SHA-256, Parent PIN helpers, Safe JSON Export/Import & Cloud Crypto
// ============================================================================

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** Deterministic FIPS 180-4 SHA-256 in pure JS (works identically on HTTP & HTTPS without crypto.subtle). */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const hiBits = Math.floor(bitLen / 0x100000000);
  const loBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, hiBits, false);
  view.setUint32(paddedLen - 4, loBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function generateSaltHex(byteCount = 8): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(byteCount);
    crypto.getRandomValues(buf);
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Hex(`${Date.now()}:${Math.random()}:${Math.random()}`).slice(0, byteCount * 2);
}

/** Hash a parent PIN into a salted `sha256:<salt>:<hash>` representation. */
export function hashParentPin(pin: string): string {
  const clean = (pin ?? '').trim();
  const salt = generateSaltHex(8);
  const digest = sha256Hex(`or-ladaat-pin-v1:${salt}:${clean}`);
  return `sha256:${salt}:${digest}`;
}

/** Verify a user-entered PIN against either a hashed (`sha256:<salt>:<hash>`) or legacy plaintext stored PIN. */
export function verifyParentPin(inputPin: string, storedPin: string): boolean {
  const cleanInput = (inputPin ?? '').trim();
  const cleanStored = (storedPin ?? '').trim();
  if (!cleanStored) return false;

  if (cleanStored.startsWith('sha256:')) {
    const parts = cleanStored.split(':');
    if (parts.length !== 3) return false;
    const [, salt, expectedHash] = parts;
    if (!salt || !expectedHash) return false;
    const actualHash = sha256Hex(`or-ladaat-pin-v1:${salt}:${cleanInput}`);
    return timingSafeEqualStr(actualHash, expectedHash);
  }

  return timingSafeEqualStr(cleanInput, cleanStored);
}

/** Returns true if the stored PIN is still the factory default `'1234'` (plaintext or hashed). */
export function isDefaultParentPin(storedPin: string): boolean {
  return verifyParentPin('1234', storedPin);
}

/** Export AppState JSON safely, stripping API keys, PIN, and sync secrets by default. */
export function exportSafeAppStateJson(
  state: AppState,
  options?: { includeSecrets?: boolean }
): string {
  const includeSecrets = Boolean(options?.includeSecrets);
  if (includeSecrets) {
    return JSON.stringify(state, null, 2);
  }
  const safeCopy: AppState = {
    ...state,
    settings: {
      ...state.settings,
      parentPin: '',
      geminiApiKey: '',
      externalTtsApiKey: '',
      sync: {
        ...state.settings.sync,
        familyCode: '',
        supabaseAnonKey: '',
      },
    },
  };
  return JSON.stringify(safeCopy, null, 2);
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripDangerousKeysDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeysDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      out[key] = stripDangerousKeysDeep((value as Record<string, unknown>)[key]);
    }
    return out as T;
  }
  return value;
}

/** Parse imported backup JSON with a 5MB size cap and prototype-pollution key stripping. */
export function parseSafeImportedJson(
  rawText: string
): { ok: true; state: Partial<AppState> } | { ok: false; error: string } {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'הקובץ ריק או לא תקין.' };
  }
  const byteSize = new TextEncoder().encode(rawText).byteLength;
  if (byteSize > MAX_IMPORT_JSON_BYTES) {
    return { ok: false, error: 'קובץ הגיבוי גדול מדי (מותר עד 5MB).' };
  }
  try {
    const parsed = JSON.parse(rawText, (key, val) => (DANGEROUS_KEYS.has(key) ? undefined : val)) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'מבנה קובץ הגיבוי אינו תקין.' };
    }
    const clean = stripDangerousKeysDeep(parsed) as Partial<AppState>;
    if (!clean.profiles && !clean.settings && !clean.exams) {
      return { ok: false, error: 'הקובץ אינו נראה כגיבוי של אפליקציית אור לדעת.' };
    }
    return { ok: true, state: clean };
  } catch {
    return { ok: false, error: 'לא ניתן לפענח את קובץ ה-JSON (הקובץ פגום או לא תקין).' };
  }
}

export interface CloudEncryptedSecrets {
  v: 1;
  alg: 'AES-GCM';
  iv: string;
  salt: string;
  ct: string;
}

interface CloudSecretsPlain {
  geminiApiKey?: string;
  externalTtsApiKey?: string;
  parentPin?: string;
}

type CloudWireAppState = AppState & {
  encryptedSecrets?: CloudEncryptedSecrets;
};

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveCloudSecretsKey(familyCode: string, salt: Uint8Array): Promise<CryptoKey | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  const cleanCode = (familyCode || 'or-ladaat-family').trim().toLowerCase();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(`or-ladaat-secrets-v1:${cleanCode}`),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const saltBuf = new Uint8Array(salt);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBuf, iterations: 100_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptCloudSecrets(
  secrets: CloudSecretsPlain,
  familyCode: string
): Promise<CloudEncryptedSecrets | null> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle || typeof crypto.getRandomValues !== 'function') {
      return null;
    }
    const salt = new Uint8Array(16);
    const iv = new Uint8Array(12);
    crypto.getRandomValues(salt);
    crypto.getRandomValues(iv);
    const key = await deriveCloudSecretsKey(familyCode, salt);
    if (!key) return null;
    const plainBytes = new TextEncoder().encode(JSON.stringify(secrets));
    const ctBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
    return {
      v: 1,
      alg: 'AES-GCM',
      iv: bytesToBase64(iv),
      salt: bytesToBase64(salt),
      ct: bytesToBase64(new Uint8Array(ctBuf)),
    };
  } catch {
    return null;
  }
}

export async function decryptCloudSecrets(
  envelope: CloudEncryptedSecrets | undefined,
  familyCode: string
): Promise<CloudSecretsPlain | null> {
  try {
    if (
      !envelope ||
      envelope.v !== 1 ||
      envelope.alg !== 'AES-GCM' ||
      typeof envelope.iv !== 'string' ||
      typeof envelope.salt !== 'string' ||
      typeof envelope.ct !== 'string'
    ) {
      return null;
    }
    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    const salt = base64ToBytes(envelope.salt);
    const iv = base64ToBytes(envelope.iv);
    const ct = base64ToBytes(envelope.ct);
    const key = await deriveCloudSecretsKey(familyCode, salt);
    if (!key) return null;
    const ivBuf = new Uint8Array(iv);
    const ctBuf = new Uint8Array(ct);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBuf }, key, ctBuf);
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf)) as CloudSecretsPlain;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

async function prepareCloudPayload(state: AppState, familyCode: string): Promise<CloudWireAppState> {
  if (state.settings.syncSecretsToCloud === false) {
    return {
      ...state,
      settings: {
        ...state.settings,
        parentPin: '',
        geminiApiKey: '',
        externalTtsApiKey: '',
      },
    };
  }

  const secrets: CloudSecretsPlain = {
    geminiApiKey: state.settings.geminiApiKey || '',
    externalTtsApiKey: state.settings.externalTtsApiKey || '',
    parentPin: state.settings.parentPin || '',
  };
  const hasAnySecret = Boolean(secrets.geminiApiKey || secrets.externalTtsApiKey || secrets.parentPin);
  if (!hasAnySecret) return state;

  const encrypted = await encryptCloudSecrets(secrets, familyCode);
  if (!encrypted) {
    // Fallback when crypto.subtle is unavailable (e.g. non-secure HTTP dev origin)
    return state;
  }

  return {
    ...state,
    encryptedSecrets: encrypted,
    settings: {
      ...state.settings,
      parentPin: '',
      geminiApiKey: '',
      externalTtsApiKey: '',
    },
  };
}

async function unpackCloudPayload(
  wire: CloudWireAppState | null | undefined,
  familyCode: string
): Promise<AppState | null> {
  if (!wire || typeof wire !== 'object') return null;
  const { encryptedSecrets, ...rest } = wire;
  const baseState = rest as AppState;
  if (!encryptedSecrets) {
    // Legacy plaintext cloud payload — 100% backward compatible!
    return baseState;
  }
  const decrypted = await decryptCloudSecrets(encryptedSecrets, familyCode);
  if (!decrypted || !baseState.settings) {
    return baseState;
  }
  return {
    ...baseState,
    settings: {
      ...baseState.settings,
      geminiApiKey:
        typeof decrypted.geminiApiKey === 'string'
          ? decrypted.geminiApiKey
          : baseState.settings.geminiApiKey,
      externalTtsApiKey:
        typeof decrypted.externalTtsApiKey === 'string'
          ? decrypted.externalTtsApiKey
          : baseState.settings.externalTtsApiKey,
      parentPin:
        typeof decrypted.parentPin === 'string' && decrypted.parentPin.trim()
          ? decrypted.parentPin
          : baseState.settings.parentPin,
    },
  };
}

export async function hashFamilyCode(code: string): Promise<string> {
  const clean = (code || 'or-ladaat-family').trim().toLowerCase();
  const payload = `or-ladaat-v1:${clean}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const data = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 32);
    } catch {
      // Fall through to deterministic pure-JS SHA-256
    }
  }
  return sha256Hex(payload).slice(0, 32);
}

function normalizeFirebaseBase(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

async function fetchCloudWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = CLOUD_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) {
      throw new Error('הסנכרון לענן ארך זמן רב מדי (Timeout) — נסו שוב כשהרשת יציבה.');
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function syncWithCloud(
  localState: AppState
): Promise<{ ok: boolean; mergedState?: AppState; error?: string }> {
  const cfg = localState.settings.sync;
  if (!cfg || cfg.provider === 'none') {
    return { ok: false, error: 'unconfigured' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'offline' };
  }

  const familyHash = await hashFamilyCode(cfg.familyCode);
  const maxAttempts = 3; // Initial attempt + up to 2 conflict retries

  try {
    if (cfg.provider === 'firebase-rtdb') {
      const base = normalizeFirebaseBase(cfg.firebaseUrl);
      if (!base.startsWith('https://')) {
        return { ok: false, error: 'כתובת Firebase חייבת להתחיל ב-https://' };
      }
      const endpoint = `${base}/or_ladaat_families/${familyHash}.json`;

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const getRes = await fetchCloudWithTimeout(endpoint, {
          method: 'GET',
          headers: { 'X-Firebase-ETag': 'true' },
        });
        if (!getRes.ok) {
          return {
            ok: false,
            error: `שגיאת קריאה מ-Firebase (קוד ${getRes.status}) — בדקו את כללי הגישה (Rules)`,
          };
        }
        const etag = getRes.headers.get('ETag') || getRes.headers.get('etag');
        const rawRemote = (await getRes.json()) as CloudWireAppState | null;
        const remoteData = await unpackCloudPayload(rawRemote, cfg.familyCode);
        const merged = remoteData ? mergeAppStates(localState, remoteData) : localState;
        const stamped: AppState = {
          ...merged,
          settings: {
            ...merged.settings,
            sync: { ...merged.settings.sync, lastSyncedAt: Date.now() },
          },
        };
        const wirePayload = await prepareCloudPayload(stamped, cfg.familyCode);
        const putHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
        if (etag) {
          putHeaders['If-Match'] = etag;
        }
        const putRes = await fetchCloudWithTimeout(endpoint, {
          method: 'PUT',
          headers: putHeaders,
          body: JSON.stringify(wirePayload),
        });
        if (putRes.status === 412 && attempt < maxAttempts - 1) {
          // Concurrent modification detected — re-fetch and re-merge cleanly
          continue;
        }
        if (putRes.status === 412) {
          return { ok: false, error: 'התנגשות סנכרון מול מכשיר אחר — נסו שוב בעוד רגע.' };
        }
        if (!putRes.ok) {
          return { ok: false, error: `שגיאת שמירה ל-Firebase (קוד ${putRes.status})` };
        }
        return { ok: true, mergedState: stamped };
      }
      return { ok: false, error: 'התנגשות סנכרון מול מכשיר אחר — נסו שוב בעוד רגע.' };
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

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const getRes = await fetchCloudWithTimeout(
          `${base}/rest/v1/or_ladaat_sync?family_hash=eq.${encodeURIComponent(familyHash)}&select=payload,updated_at`,
          { method: 'GET', headers }
        );
        if (!getRes.ok) {
          return {
            ok: false,
            error: `שגיאת קריאה מ-Supabase (קוד ${getRes.status}) — ודאו שהטבלה or_ladaat_sync נוצרה`,
          };
        }
        const rows = (await getRes.json()) as { payload?: CloudWireAppState; updated_at?: string | null }[];
        const existingRow = rows?.[0] || null;
        const prevUpdatedAt = existingRow?.updated_at || null;
        const remoteData = await unpackCloudPayload(existingRow?.payload || null, cfg.familyCode);
        const merged = remoteData ? mergeAppStates(localState, remoteData) : localState;
        const stamped: AppState = {
          ...merged,
          settings: {
            ...merged.settings,
            sync: { ...merged.settings.sync, lastSyncedAt: Date.now() },
          },
        };
        const wirePayload = await prepareCloudPayload(stamped, cfg.familyCode);
        const nextUpdatedAt = new Date().toISOString();

        if (existingRow && prevUpdatedAt) {
          // Optimistic lock: only update row if updated_at has not changed since GET
          const patchRes = await fetchCloudWithTimeout(
            `${base}/rest/v1/or_ladaat_sync?family_hash=eq.${encodeURIComponent(familyHash)}&updated_at=eq.${encodeURIComponent(prevUpdatedAt)}`,
            {
              method: 'PATCH',
              headers: { ...headers, Prefer: 'return=representation' },
              body: JSON.stringify({
                payload: wirePayload,
                updated_at: nextUpdatedAt,
              }),
            }
          );
          if (!patchRes.ok) {
            return { ok: false, error: `שגיאת שמירה ל-Supabase (קוד ${patchRes.status})` };
          }
          const updatedRows = (await patchRes.json()) as unknown[];
          if (Array.isArray(updatedRows) && updatedRows.length > 0) {
            return { ok: true, mergedState: stamped };
          }
          // 0 rows matched => another device updated the row concurrently; retry with fresh GET+merge
          if (attempt < maxAttempts - 1) continue;
          return { ok: false, error: 'התנגשות סנכרון מול מכשיר אחר ב-Supabase — נסו שוב בעוד רגע.' };
        }

        // No existing row (or missing updated_at): insert without overwriting concurrent insert
        const insertUrl = existingRow
          ? `${base}/rest/v1/or_ladaat_sync?on_conflict=family_hash`
          : `${base}/rest/v1/or_ladaat_sync`;
        const preferHeader = existingRow ? 'resolution=merge-duplicates' : 'return=representation';
        const upsertRes = await fetchCloudWithTimeout(insertUrl, {
          method: 'POST',
          headers: { ...headers, Prefer: preferHeader },
          body: JSON.stringify({
            family_hash: familyHash,
            payload: wirePayload,
            updated_at: nextUpdatedAt,
          }),
        });
        if (upsertRes.status === 409 && attempt < maxAttempts - 1) {
          // Another device created the row concurrently — re-fetch and merge cleanly
          continue;
        }
        if (!upsertRes.ok) {
          return { ok: false, error: `שגיאת שמירה ל-Supabase (קוד ${upsertRes.status})` };
        }
        return { ok: true, mergedState: stamped };
      }
      return { ok: false, error: 'התנגשות סנכרון מול מכשיר אחר ב-Supabase — נסו שוב בעוד רגע.' };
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
