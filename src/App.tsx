import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChildHub } from './components/ChildHub';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { FloatingFeedbackReportControl } from './components/FeedbackReportModal';
import type { ArenaMode } from './components/PracticeArena';
import { ProfilePicker } from './components/ProfilePicker';
import { FloatingStopSpeechBar } from './components/StopSpeechControl';
import { getTopicById } from './data/curriculum';
import {
  buildDailyChallengeQuestions,
  DIAGNOSTIC_VERSION,
  generateQuestionForTopic,
  recordDiagnosticAnswer,
} from './engine/diagnostic';
import { buildCustomVocabDrillQuestions } from './engine/examPrep';
import { calculateSessionRewards, getAdaptiveDifficultyForTopic } from './engine/sessionRewards';
import type {
  AppState,
  ChildId,
  ChildProfile,
  ExamPlan,
  ExamQuestionReviewItem,
  MockExamResult,
  Question,
  QuestionDifficulty,
  QuestionReportSnapshot,
  ScreenReportContext,
  Subject,
  SyncStatus,
  TopicMastery,
  TopicSessionResult,
  UserFeedbackReport,
} from './types';
import { getQuestionFingerprint } from './utils/antiRepeat';
import {
  installGlobalBackNavigation,
  registerBackHandler,
  requestAppExit,
} from './utils/backNavigation';
import { checkForAppUpdate, type UpdateCheckResult } from './utils/appUpdater';
import { getChildSubjects, subjectLabel, todayIso } from './utils/hebrew';
import {
  configureSpeechSettings,
  getDefaultVoiceForChild,
  playSound,
  setSoundEnabled,
  speakHebrew,
  stopSpeaking,
} from './utils/sound';
import {
  getLastStorageWarning,
  loadLocalState,
  mergeAppStates,
  saveLocalState,
  subscribeStorageWarning,
  syncWithCloud,
  type StorageWarning,
} from './utils/storage';

const ParentZone = lazy(() =>
  import('./components/ParentZone').then((m) => ({ default: m.ParentZone }))
);
const WorldAndShop = lazy(() =>
  import('./components/WorldAndShop').then((m) => ({ default: m.WorldAndShop }))
);
const ExamPrepView = lazy(() =>
  import('./components/ExamPrepView').then((m) => ({ default: m.ExamPrepView }))
);
const QuickGames = lazy(() =>
  import('./components/QuickGames').then((m) => ({ default: m.QuickGames }))
);
const PracticeArena = lazy(() =>
  import('./components/PracticeArena').then((m) => ({ default: m.PracticeArena }))
);
const UpdateModal = lazy(() =>
  import('./components/UpdateModal').then((m) => ({ default: m.UpdateModal }))
);

const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.2.2';

const ScreenLoadingFallback: React.FC = () => (
  <div className="subpage-wrap" role="status" aria-live="polite">
    <main className="subpage-main narrow" style={{ paddingTop: 48 }}>
      <div className="card-panel" style={{ textAlign: 'center', padding: '32px 20px' }}>
        <div style={{ fontSize: '2rem', marginBottom: 8 }}>✨</div>
        <h2 style={{ margin: '0 0 6px' }}>טוען מסך...</h2>
        <p className="muted-note" style={{ margin: 0 }}>
          רגע קטן ואנחנו ממשיכים בלמידה!
        </p>
      </div>
    </main>
  </div>
);

type Screen =
  | { name: 'welcome' }
  | { name: 'hub' }
  | { name: 'arena'; mode: ArenaMode; returnTo: 'hub' | 'exam'; activeExamDay?: number; sessionNonce?: number }
  | { name: 'exam' }
  | { name: 'games'; initialTab?: 'writing' | 'match' }
  | { name: 'world' }
  | { name: 'parent'; returnTo: 'welcome' | 'hub' };

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function updateStreak(child: ChildProfile): { streakDays: number; lastActiveDateIso: string } {
  const today = todayIso();
  if (child.lastActiveDateIso === today) {
    return { streakDays: Math.max(1, child.streakDays), lastActiveDateIso: today };
  }
  const yesterday = new Date(Date.now() - 86400000);
  const yIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
    yesterday.getDate()
  ).padStart(2, '0')}`;
  if (child.lastActiveDateIso === yIso) {
    return { streakDays: child.streakDays + 1, lastActiveDateIso: today };
  }
  return { streakDays: 1, lastActiveDateIso: today };
}

function shuffleArrayDifferent<T>(items: T[]): T[] {
  const copy = [...items];
  if (copy.length <= 1) return copy;
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.every((v, i) => v === items[i])) {
    [copy[0], copy[1]] = [copy[1], copy[0]];
  }
  return copy;
}

/**
 * Prepare a retry question for missed-question review (R2-27):
 * - Generator topics get a fresh isomorphic variation at adaptive difficulty (avoiding original fingerprint).
 * - Static/AI/custom-vocab questions get reshuffled options/tiles and a fresh id so the child cannot memorize slot positions.
 */
function prepareRetryQuestion(
  q: Question,
  child: ChildProfile,
  seen: Set<string>,
  idx: number
): Question {
  const origFp = getQuestionFingerprint(q);
  seen.add(origFp);
  if (q.isAiGenerated || q.topicId === 'custom-exam-vocab') {
    return {
      ...q,
      id: `${q.id}_retry_${Date.now().toString(36)}_${idx}`,
      options: q.options ? shuffleArrayDifferent(q.options) : undefined,
      tiles: q.tiles ? shuffleArrayDifferent(q.tiles) : undefined,
    };
  }
  const diff = getAdaptiveDifficultyForTopic(child.mastery[q.topicId]);
  const regenerated = generateQuestionForTopic(q.topicId, child.grade, q.subSkill, seen, diff);
  if (getQuestionFingerprint(regenerated) === origFp) {
    return {
      ...regenerated,
      id: `${regenerated.id}_retry_${Date.now().toString(36)}_${idx}`,
      options: regenerated.options ? shuffleArrayDifferent(regenerated.options) : undefined,
      tiles: regenerated.tiles ? shuffleArrayDifferent(regenerated.tiles) : undefined,
    };
  }
  return regenerated;
}

/**
 * Honest topic mastery updater (R2-07, R2-08, R2-18):
 * - Never grants or locks stars from diagnostic runs.
 * - Enforces real attempt minimums (1★ >=3, 2★ >=5, 3★ >=10 or >=8 with >=2 clean sub-skills).
 * - Discounts hint-assisted answers (0.5 for hint 1, 0.25 for hint 2) and requires high clean rate for 3★.
 * - Allows stars to drop and sets needsReinforcement=true when performance drops meaningfully.
 * - Tracks masteredSubSkills and advances difficultyTier (basic -> standard -> challenge).
 */
function computeUpdatedTopicMastery(
  existing: TopicMastery | undefined,
  tid: string,
  res: TopicSessionResult,
  modeType: ArenaMode['type'],
  now = Date.now()
): TopicMastery {
  const prev: TopicMastery = existing || {
    topicId: tid,
    attempts: 0,
    correct: 0,
    dontKnow: 0,
    score: 0,
    stars: 0,
    updatedAt: 0,
  };

  if (modeType === 'diagnostic') {
    const diagPct = res.total > 0 ? Math.round((res.correct / res.total) * 100) : prev.score;
    const dropSignal = prev.stars >= 2 && res.total > 0 && diagPct < 50;
    return {
      ...prev,
      needsReinforcement: dropSignal ? true : prev.needsReinforcement,
      difficultyTier: prev.difficultyTier || (diagPct < 60 ? 'basic' : 'standard'),
      updatedAt: now,
    };
  }

  const weightedCorrect = res.weightedCorrect ?? res.correct;
  const cleanCorrect = res.cleanCorrect ?? res.correct;
  const hintedCorrect = res.hintedCorrect ?? Math.max(0, res.correct - cleanCorrect);
  const sessionWeightedPct = Math.round((weightedCorrect / Math.max(1, res.total)) * 100);

  const attempts = prev.attempts + res.total;
  const correct = prev.correct + res.correct;
  const dontKnow = prev.dontKnow + res.dontKnow;
  const prevCleanCorrect = prev.cleanCorrect ?? prev.correct;
  const prevHintedCorrect = prev.hintedCorrect ?? 0;
  const cleanCorrectTotal = prevCleanCorrect + cleanCorrect;
  const hintedCorrectTotal = prevHintedCorrect + hintedCorrect;

  const sessionWeight = Math.min(0.6, Math.max(0.2, res.total / 8));
  const blendedScore =
    prev.attempts === 0
      ? sessionWeightedPct
      : Math.max(
          0,
          Math.min(100, Math.round(prev.score * (1 - sessionWeight) + sessionWeightedPct * sessionWeight))
        );

  const subSkillSet = new Set(prev.masteredSubSkills || []);
  for (const sk of res.cleanSubSkills || []) {
    if (sk) subSkillSet.add(sk);
  }
  const masteredSubSkills = Array.from(subSkillSet);

  const cumulativeCleanRate = cleanCorrectTotal / Math.max(1, attempts);
  const sessionCleanShare = res.correct > 0 ? cleanCorrect / res.correct : 0;

  let earnedStars: 0 | 1 | 2 | 3 = 0;
  const qualifiesForThree =
    (attempts >= 10 || (attempts >= 8 && masteredSubSkills.length >= 2)) &&
    blendedScore >= 88 &&
    cumulativeCleanRate >= 0.8 &&
    (hintedCorrect === 0 || sessionCleanShare >= 0.75);

  if (qualifiesForThree) {
    earnedStars = 3;
  } else if (attempts >= 5 && blendedScore >= 75 && cumulativeCleanRate >= 0.5) {
    earnedStars = 2;
  } else if (attempts >= 3 && blendedScore >= 50) {
    earnedStars = 1;
  }

  let finalStars: 0 | 1 | 2 | 3 = earnedStars;
  let needsReinforcement = false;

  if (earnedStars >= prev.stars) {
    finalStars = earnedStars;
    needsReinforcement = blendedScore < 70 || (res.total >= 3 && sessionWeightedPct < 60);
  } else if (prev.stars >= 2 && blendedScore < 65) {
    finalStars = Math.max(0, Math.min(prev.stars - 1, earnedStars)) as 0 | 1 | 2 | 3;
    needsReinforcement = true;
  } else if (prev.stars === 3 && blendedScore < 75) {
    finalStars = 2;
    needsReinforcement = true;
  } else if (prev.stars === 1 && blendedScore < 45) {
    finalStars = 0;
    needsReinforcement = true;
  } else {
    finalStars = prev.stars;
    needsReinforcement = blendedScore < 75;
  }

  let difficultyTier: QuestionDifficulty = 'standard';
  if (needsReinforcement || attempts < 3 || blendedScore < 65) {
    difficultyTier = 'basic';
  } else if (finalStars === 3 || (finalStars >= 2 && blendedScore >= 82 && cumulativeCleanRate >= 0.75)) {
    difficultyTier = 'challenge';
  }

  return {
    topicId: tid,
    attempts,
    correct,
    dontKnow,
    score: blendedScore,
    stars: finalStars,
    masteredSubSkills,
    difficultyTier,
    needsReinforcement,
    cleanCorrect: cleanCorrectTotal,
    hintedCorrect: hintedCorrectTotal,
    updatedAt: now,
  };
}

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [activeChildId, setActiveChildId] = useState<ChildId | null>(null);
  const [activeSubject, setActiveSubject] = useState<Subject>('math');
  const [hubSubjectChosen, setHubSubjectChosen] = useState<boolean>(false);
  const [screen, setScreen] = useState<Screen>({ name: 'welcome' });
  const [activeQuestionSnap, setActiveQuestionSnap] = useState<QuestionReportSnapshot | undefined>(undefined);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    state.settings.sync.provider === 'none' ? 'unconfigured' : 'idle'
  );
  const [syncMessage, setSyncMessage] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [storageWarning, setStorageWarning] = useState<StorageWarning | null>(() => getLastStorageWarning());

  useEffect(() => {
    const unsubscribe = subscribeStorageWarning((warning) => {
      setStorageWarning(warning);
    });
    return unsubscribe;
  }, []);

  const runUpdateCheck = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      const res = await checkForAppUpdate(APP_VERSION);
      setUpdateInfo(res);
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  // Silent non-blocking update check shortly after startup (only when online)
  useEffect(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const timer = window.setTimeout(() => {
      void runUpdateCheck();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [runUpdateCheck]);

  const stateRef = useRef(state);
  const screenRef = useRef(screen);
  const activeChildIdRef = useRef(activeChildId);
  const hubSubjectChosenRef = useRef(hubSubjectChosen);
  const syncTimerRef = useRef<number | null>(null);
  const resyncTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const syncInFlightRef = useRef(false);
  const pendingResyncRef = useRef(false);
  const tehilaGreetedSessionRef = useRef(false);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);
  useEffect(() => {
    activeChildIdRef.current = activeChildId;
    if (activeChildId !== 'tehila') {
      tehilaGreetedSessionRef.current = false;
    }
  }, [activeChildId]);
  useEffect(() => {
    hubSubjectChosenRef.current = hubSubjectChosen;
  }, [hubSubjectChosen]);

  // Clear all scheduled cloud sync timers on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      if (resyncTimerRef.current !== null) {
        window.clearTimeout(resyncTimerRef.current);
        resyncTimerRef.current = null;
      }
    };
  }, []);

  // Always start newly opened screens cleanly at top so nothing sits scrolled under the sticky utility bar
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, activeChildId, activeSubject, hubSubjectChosen]);

  // Apply personalized child theme (or default welcome theme)
  useEffect(() => {
    const theme = activeChildId ? state.profiles[activeChildId].themeId : 'space-explorer';
    document.documentElement.setAttribute('data-theme', theme);
  }, [activeChildId, state.profiles]);

  // Sync global mute state with sound engine immediately on mount and every change
  useEffect(() => {
    setSoundEnabled(state.settings.soundEnabled);
  }, [state.settings.soundEnabled]);

  // Stop any active TTS narration immediately when navigating between screens
  useEffect(() => {
    stopSpeaking();
  }, [screen]);

  // Apply configurable English & Hebrew speech rates, PER-CHILD narrator voice profile, grade & optional external TTS globally
  const activeChildVoice = activeChildId ? state.profiles[activeChildId]?.voiceProfile : undefined;
  const activeChildGrade = activeChildId ? state.profiles[activeChildId]?.grade : undefined;
  useEffect(() => {
    const effectiveVoice =
      activeChildVoice ||
      (activeChildId ? getDefaultVoiceForChild(activeChildId) : state.settings.voiceProfile || 'female-warm');
    configureSpeechSettings({
      englishRate: state.settings.englishSpeechRate ?? 0.74,
      hebrewRate: state.settings.hebrewSpeechRate ?? 0.78,
      englishVoiceName: state.settings.englishVoiceName ?? '',
      hebrewVoiceName: state.settings.hebrewVoiceName ?? '',
      voiceProfile: effectiveVoice,
      childGrade: activeChildGrade,
      externalTtsProvider: state.settings.externalTtsProvider ?? 'builtin',
      externalTtsApiKey: state.settings.externalTtsApiKey ?? '',
    });
  }, [
    activeChildId,
    activeChildGrade,
    activeChildVoice,
    screen.name,
    state.settings.englishSpeechRate,
    state.settings.hebrewSpeechRate,
    state.settings.englishVoiceName,
    state.settings.hebrewVoiceName,
    state.settings.voiceProfile,
    state.settings.externalTtsProvider,
    state.settings.externalTtsApiKey,
  ]);

  // Greet Tehila ONCE per login session in her configured voice (never cut off or replayed after returning from practice!)
  useEffect(() => {
    if (
      activeChildId !== 'tehila' ||
      screen.name !== 'hub' ||
      !state.settings.soundEnabled ||
      tehilaGreetedSessionRef.current
    ) {
      return;
    }
    tehilaGreetedSessionRef.current = true;
    const t = window.setTimeout(() => {
      speakHebrew('שָׁלוֹם תְּהִילָּה! לַחֲצִי עַל הַכַּפְתּוֹר הַיָּרֹק עִם הַכּוֹכָב כְּדֵי לְשַׂחֵק, אוֹ בִּחֲרִי תְּמוּנָה!', false);
    }, 320);
    return () => window.clearTimeout(t);
  }, [activeChildId, screen.name, state.settings.soundEnabled]);

  // Capture PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Save locally whenever state changes
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Cloud sync runner (guarded against concurrent runs & merges against latest local state so edits never get wiped!)
  const runCloudSyncRef = useRef<() => Promise<void>>(async () => {});
  const runCloudSync = useCallback(async () => {
    const current = stateRef.current;
    if (current.settings.sync.provider === 'none') {
      setSyncStatus('unconfigured');
      setSyncMessage('שמירה מקומית פעילה');
      return;
    }
    if (!navigator.onLine) {
      setSyncStatus('offline');
      setSyncMessage('מצב אופליין — יסתנכרן אוטומטית בחיבור לאינטרנט');
      return;
    }
    if (syncInFlightRef.current) {
      pendingResyncRef.current = true;
      return;
    }
    syncInFlightRef.current = true;
    pendingResyncRef.current = false;
    setSyncStatus('syncing');
    setSyncMessage('מסנכרן לענן...');
    try {
      const res = await syncWithCloud(current);
      if (!mountedRef.current) return;
      if (res.ok && res.mergedState) {
        const syncedState = res.mergedState;
        setState((latest) => mergeAppStates(latest, syncedState));
        setSyncStatus('synced');
        setSyncMessage(
          `מסונכרן (${new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })})`
        );
      } else if (res.error === 'offline') {
        setSyncStatus('offline');
        setSyncMessage('אין חיבור רשת כרגע');
      } else if (res.error !== 'unconfigured') {
        setSyncStatus('error');
        setSyncMessage(res.error || 'שגיאת סנכרון');
      }
    } finally {
      syncInFlightRef.current = false;
      if (pendingResyncRef.current && mountedRef.current) {
        pendingResyncRef.current = false;
        if (resyncTimerRef.current !== null) {
          window.clearTimeout(resyncTimerRef.current);
        }
        resyncTimerRef.current = window.setTimeout(() => {
          resyncTimerRef.current = null;
          if (mountedRef.current) {
            void runCloudSyncRef.current();
          }
        }, 400);
      }
    }
  }, []);

  useEffect(() => {
    runCloudSyncRef.current = runCloudSync;
  }, [runCloudSync]);

  // Sync on startup, reconnect, and visibility return
  useEffect(() => {
    if (stateRef.current.settings.sync.provider !== 'none') {
      runCloudSync();
    }
    const onOnline = () => runCloudSync();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && stateRef.current.settings.sync.provider !== 'none') {
        runCloudSync();
      }
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [runCloudSync]);

  // Debounced auto-sync after meaningful edits
  const scheduleSync = useCallback(() => {
    if (stateRef.current.settings.sync.provider === 'none') return;
    if (syncInFlightRef.current) {
      pendingResyncRef.current = true;
      return;
    }
    if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      if (mountedRef.current) {
        void runCloudSync();
      }
    }, 2200);
  }, [runCloudSync]);

  const updateState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => updater(prev));
      scheduleSync();
    },
    [scheduleSync]
  );

  const updateActiveChild = useCallback(
    (updater: (c: ChildProfile) => ChildProfile) => {
      if (!activeChildId) return;
      updateState((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [activeChildId]: updater(prev.profiles[activeChildId]),
        },
      }));
    },
    [activeChildId, updateState]
  );

  const goHomeSwitchChild = useCallback(() => {
    stopSpeaking();
    setActiveQuestionSnap(undefined);
    setHubSubjectChosen(false);
    setActiveChildId(null);
    setScreen({ name: 'welcome' });
  }, []);

  // Global Back navigation (Android hardware/gesture Back + mobile PWA Back):
  // Walks back screen-by-screen: Arena/World/Exam -> Subject Workspace -> Subject Chooser -> Welcome -> Exit Confirm!
  useEffect(() => {
    const uninstallGlobal = installGlobalBackNavigation();
    const unregisterBase = registerBackHandler(() => {
      const cur = screenRef.current;
      stopSpeaking();
      setActiveQuestionSnap(undefined);
      if (cur.name === 'arena') {
        setScreen(cur.returnTo === 'exam' ? { name: 'exam' } : { name: 'hub' });
        return true;
      }
      if (cur.name === 'exam' || cur.name === 'games' || cur.name === 'world') {
        setScreen({ name: 'hub' });
        return true;
      }
      if (cur.name === 'parent') {
        setScreen(cur.returnTo === 'welcome' ? { name: 'welcome' } : { name: 'hub' });
        return true;
      }
      if (cur.name === 'hub') {
        if (hubSubjectChosenRef.current && activeChildIdRef.current !== 'tehila') {
          setHubSubjectChosen(false);
          return true;
        }
        setHubSubjectChosen(false);
        setActiveChildId(null);
        setScreen({ name: 'welcome' });
        return true;
      }
      // Root screen ('welcome'): NEVER close abruptly — ask the user first!
      setShowExitConfirm(true);
      return true;
    });
    return () => {
      unregisterBase();
      uninstallGlobal();
    };
  }, []);

  const handleSubmitFeedbackReport = useCallback(
    (report: UserFeedbackReport) => {
      updateState((prev) => ({
        ...prev,
        feedbackReports: [report, ...(prev.feedbackReports || [])].slice(0, 120),
      }));
    },
    [updateState]
  );

  const toggleSound = () => {
    const nextEnabled = !stateRef.current.settings.soundEnabled;
    setSoundEnabled(nextEnabled);
    if (!nextEnabled) {
      stopSpeaking();
    }
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
        updatedAt: Date.now(),
      },
    }));
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const recordTracedLetter = useCallback(
    (text: string) => {
      updateActiveChild((c) => {
        const cur = c.tracedLetters || [];
        const nextTraced = cur.includes(text) ? cur : [...cur, text];
        const today = todayIso();
        const badges = new Set(c.badges);
        if (nextTraced.length >= 5) badges.add('badge-heb-writer');
        return {
          ...c,
          tracedLetters: nextTraced,
          todayDateIso: today,
          todayExercises: (c.todayDateIso === today ? c.todayExercises : 0) + 1,
          badges: Array.from(badges),
          updatedAt: Date.now(),
        };
      });
    },
    [updateActiveChild]
  );

  const activeChild = activeChildId ? state.profiles[activeChildId] : null;
  const allExams = Object.values(state.exams);

  // Diagnostic step updater (runs after every single diagnostic answer so Pause & Resume works seamlessly!)
  const handleDiagnosticAnswer = (
    subject: Subject,
    question: Question,
    outcome: 'correct' | 'wrong' | 'dont-know'
  ) => {
    updateActiveChild((c) => {
      const nextDiag = recordDiagnosticAnswer(c.diagnostics[subject], c, question, outcome);
      const badges = new Set(c.badges);
      if (outcome === 'dont-know') badges.add('badge-brave-ask');
      if (nextDiag.status === 'completed') {
        badges.add(
          subject === 'math'
            ? 'badge-diag-math'
            : subject === 'geometry'
              ? 'badge-diag-geo'
              : subject === 'english'
                ? 'badge-diag-eng'
                : 'badge-diag-heb'
        );
      }
      return {
        ...c,
        badges: Array.from(badges),
        diagnostics: {
          ...c.diagnostics,
          [subject]: nextDiag,
        },
        updatedAt: Date.now(),
      };
    });
  };

  // Practice / Diagnostic / Exam session completion
  const handleSessionComplete = (summary: {
    subject: Subject;
    modeType: ArenaMode['type'];
    topicId?: string;
    examId?: string;
    correct: number;
    total: number;
    dontKnow: number;
    durationSec: number;
    missedQuestions: Question[];
    detailedAnswers: ExamQuestionReviewItem[];
    topicResults: Record<string, TopicSessionResult>;
  }) => {
    if (!activeChildId) return;
    const rewards = calculateSessionRewards({
      modeType: summary.modeType,
      correct: summary.correct,
      total: summary.total,
      dontKnow: summary.dontKnow,
    });
    const {
      coinsEarned,
      xpEarned,
      petXpGain,
      dailyGoalCredit,
      meetsEffortThreshold,
      markDailyChallengeDone,
      passedMockExam,
    } = rewards;
    const mockScorePct = Math.round((summary.correct / Math.max(1, summary.total)) * 100);
    const today = todayIso();
    const now = Date.now();

    updateState((prev) => {
      const child = prev.profiles[activeChildId];
      const streak = meetsEffortThreshold
        ? updateStreak(child)
        : { streakDays: child.streakDays, lastActiveDateIso: child.lastActiveDateIso };
      const nextTodayEx = (child.todayDateIso === today ? child.todayExercises : 0) + dailyGoalCredit;
      const nextTodayMin =
        (child.todayDateIso === today ? child.todayMinutes : 0) +
        (meetsEffortThreshold ? Math.max(1, Math.round(summary.durationSec / 60)) : 0);

      const nextMastery = { ...child.mastery };
      const badges = new Set(child.badges);
      if (summary.dontKnow > 0 && (summary.modeType === 'diagnostic' || meetsEffortThreshold)) {
        badges.add('badge-brave-ask');
      }
      if (meetsEffortThreshold && streak.streakDays >= 3) badges.add('badge-streak-3');
      if (meetsEffortThreshold && streak.streakDays >= 7) badges.add('badge-streak-7');
      // R2-08 / R2-20: Award badge-exam-ready ONLY when mock exam score >= MOCK_EXAM_PASS_SCORE (75)
      if (passedMockExam) badges.add('badge-exam-ready');

      for (const [tid, res] of Object.entries(summary.topicResults)) {
        const updatedMastery = computeUpdatedTopicMastery(nextMastery[tid], tid, res, summary.modeType, now);
        nextMastery[tid] = updatedMastery;

        if (summary.modeType !== 'diagnostic' && updatedMastery.stars === 3) {
          badges.add(
            summary.subject === 'math'
              ? 'badge-math-star'
              : summary.subject === 'geometry'
                ? 'badge-geo-star'
                : summary.subject === 'english'
                  ? 'badge-eng-star'
                  : 'badge-heb-reader'
          );
        }
      }

      const nextPet = child.pet
        ? petXpGain > 0
          ? {
              ...child.pet,
              xp: child.pet.xp + petXpGain,
              happiness: Math.min(100, child.pet.happiness + 6),
            }
          : child.pet
        : undefined;
      if (nextPet && nextPet.xp >= 40) badges.add('badge-pet-evolve');

      const nextChild: ChildProfile = {
        ...child,
        coins: child.coins + coinsEarned,
        totalCoinsEarned: child.totalCoinsEarned + coinsEarned,
        xp: child.xp + xpEarned,
        streakDays: streak.streakDays,
        lastActiveDateIso: streak.lastActiveDateIso,
        todayDateIso: today,
        todayExercises: nextTodayEx,
        todayMinutes: nextTodayMin,
        pet: nextPet,
        savedPractice: null,
        dailyChallengeDoneDate: markDailyChallengeDone ? today : child.dailyChallengeDoneDate || null,
        badges: Array.from(badges),
        mastery: nextMastery,
        sessions: [
          ...child.sessions,
          {
            id: `ses_${now.toString(36)}`,
            subject: summary.subject,
            mode: (summary.modeType === 'topic'
              ? 'topic'
              : summary.modeType === 'diagnostic'
                ? 'diagnostic'
                : summary.modeType === 'mock-exam'
                  ? 'mock-exam'
                  : summary.modeType === 'daily-challenge'
                    ? 'daily-challenge'
                    : 'exam-practice') as
              | 'topic'
              | 'diagnostic'
              | 'mock-exam'
              | 'exam-practice'
              | 'daily-challenge',
            topicId: summary.topicId,
            examId: summary.examId,
            correct: summary.correct,
            total: summary.total,
            dontKnow: summary.dontKnow,
            coinsEarned,
            durationSec: summary.durationSec,
            timestamp: now,
          },
        ].slice(-200),
        updatedAt: now,
      };

      let nextExams = prev.exams;
      if (summary.examId && prev.exams[summary.examId]) {
        const exam = prev.exams[summary.examId];
        const activeDay = screen.name === 'arena' ? screen.activeExamDay : undefined;
        // R2-20: Do NOT mark the mock-exam study day completed when score < MOCK_EXAM_PASS_SCORE
        const updatedDays = exam.studyDays.map((d) => {
          if (summary.modeType === 'mock-exam') {
            const isTargetMockDay =
              (activeDay !== undefined && d.dayIndex === activeDay) || d.activityType === 'mock-exam';
            return isTargetMockDay && passedMockExam ? { ...d, completed: true } : d;
          }
          if (activeDay !== undefined && d.dayIndex === activeDay && meetsEffortThreshold) {
            return { ...d, completed: true };
          }
          return d;
        });
        const nextMockResults: MockExamResult[] =
          summary.modeType === 'mock-exam'
            ? [
                ...exam.mockResults,
                {
                  id: `mock_${now.toString(36)}`,
                  takenAt: now,
                  scorePercent: mockScorePct,
                  totalQuestions: summary.total,
                  correctCount: summary.correct,
                  missedTopicIds: Array.from(new Set(summary.missedQuestions.map((q) => q.topicId))),
                  missedQuestions: summary.missedQuestions,
                  detailedAnswers: summary.detailedAnswers,
                },
              ]
            : exam.mockResults;

        nextExams = {
          ...prev.exams,
          [exam.id]: {
            ...exam,
            studyDays: updatedDays,
            mockResults: nextMockResults,
            updatedAt: now,
          },
        };
      }

      return {
        ...prev,
        profiles: {
          ...prev.profiles,
          [activeChildId]: nextChild,
        },
        exams: nextExams,
      };
    });
  };

  // Universal Screen Report Context auto-captured for EVERY screen!
  const reportContext: ScreenReportContext = useMemo(() => {
    const base = {
      childId: activeChild?.id,
      childName: activeChild?.name,
      childGrade: activeChild?.grade,
    };
    if (screen.name === 'parent') {
      return { ...base, screenId: 'parent', screenLabel: 'אזור הורים' };
    }
    if (screen.name === 'welcome' || !activeChild) {
      return { ...base, screenId: 'welcome', screenLabel: 'מסך פתיחה (בחירת ילד)' };
    }
    if (screen.name === 'world') {
      return { ...base, screenId: 'world', screenLabel: 'העולם האישי והחנות' };
    }
    if (screen.name === 'games') {
      return {
        ...base,
        screenId: `games:${activeSubject}`,
        screenLabel: `משחקוני חיזוק — ${subjectLabel(activeSubject)}`,
        subject: activeSubject,
      };
    }
    if (screen.name === 'exam') {
      return {
        ...base,
        screenId: `exam:${activeSubject}`,
        screenLabel: `הכנה למבחנים — ${subjectLabel(activeSubject)}`,
        subject: activeSubject,
      };
    }
    if (screen.name === 'arena') {
      const m = screen.mode;
      const tid = activeQuestionSnap?.topicId || ('topicId' in m ? m.topicId : undefined);
      const tObj = tid ? getTopicById(tid) : undefined;
      const modeName =
        m.type === 'diagnostic'
          ? 'מבחן מיפוי'
          : m.type === 'mock-exam'
            ? `מבחן מוערך (${m.title})`
            : m.type === 'daily-challenge'
              ? 'אתגר היום'
              : m.type === 'exam-practice'
                ? m.examId
                  ? `תרגול למבחן (${m.title})`
                  : `תרגול AI אישי (${m.title})`
                : `תרגול נושא (${tObj?.title || ''})`;
      return {
        ...base,
        screenId: `arena:${m.type}:${m.subject}`,
        screenLabel: `${modeName} — ${subjectLabel(m.subject)}`,
        subject: m.subject,
        topicId: tid,
        topicTitle: tObj?.title,
        questionSnapshot: activeQuestionSnap,
      };
    }
    if (!hubSubjectChosen && activeChild.id !== 'tehila') {
      return {
        ...base,
        screenId: 'hub:chooser',
        screenLabel: `בחירת מקצוע — ${activeChild.name}`,
      };
    }
    return {
      ...base,
      screenId: `hub:${activeSubject}`,
      screenLabel: `מסך הבית — ${subjectLabel(activeSubject)}`,
      subject: activeSubject,
    };
  }, [screen, activeChild, activeSubject, activeQuestionSnap, hubSubjectChosen]);

  // ---------- SCREEN ROUTER ----------
  const renderScreen = () => {
  if (screen.name === 'parent') {
    return (
      <ParentZone
        state={state}
        appVersion={APP_VERSION}
        syncStatus={syncStatus}
        syncMessage={syncMessage}
        updateInfo={updateInfo}
        checkingUpdate={checkingUpdate}
        onCheckForUpdate={runUpdateCheck}
        onUpdateState={updateState}
        onTriggerSync={runCloudSync}
        onClose={() => setScreen(screen.returnTo === 'welcome' ? { name: 'welcome' } : { name: 'hub' })}
        onSwitchChild={goHomeSwitchChild}
      />
    );
  }

  if (screen.name === 'welcome' || !activeChild) {
    return (
      <ProfilePicker
        state={state}
        syncStatus={syncStatus}
        canInstallPwa={Boolean(installPrompt)}
        updateInfo={updateInfo}
        checkingUpdate={checkingUpdate}
        onSelectChild={(id) => {
          playSound('click', state.settings.soundEnabled);
          setActiveChildId(id);
          setActiveSubject(id === 'tehila' ? 'hebrew' : 'math');
          setHubSubjectChosen(id === 'tehila');
          setScreen({ name: 'hub' });
        }}
        onOpenParent={() => setScreen({ name: 'parent', returnTo: 'welcome' })}
        onToggleSound={toggleSound}
        onTriggerSync={runCloudSync}
        onInstallPwa={handleInstallPwa}
        onOpenUpdateModal={() => setShowUpdateModal(true)}
      />
    );
  }

  if (screen.name === 'arena') {
    const activeExamForArena =
      'examId' in screen.mode && screen.mode.examId ? state.exams[screen.mode.examId] : undefined;
    return (
      <PracticeArena
        key={`${screen.mode.type}_${screen.mode.subject}_${'topicId' in screen.mode ? screen.mode.topicId : ''}_${
          'examId' in screen.mode ? screen.mode.examId : ''
        }_${'resume' in screen.mode && screen.mode.resume ? screen.mode.resume.savedAt : 'new'}_${
          screen.sessionNonce ?? 0
        }`}
        child={activeChild}
        mode={screen.mode}
        soundEnabled={state.settings.soundEnabled}
        englishAccent={state.settings.englishAccent}
        speechMicEnabled={state.settings.speechMicEnabled}
        geminiApiKey={state.settings.geminiApiKey}
        onDiagnosticAnswer={handleDiagnosticAnswer}
        onRecordTracedLetter={recordTracedLetter}
        onSaveProgressAndExit={(saved) => {
          updateActiveChild((c) => ({
            ...c,
            savedPractice: {
              ...saved,
              examDayIndex: screen.activeExamDay ?? saved.examDayIndex,
            },
            updatedAt: Date.now(),
          }));
          setActiveQuestionSnap(undefined);
          setScreen(screen.returnTo === 'exam' ? { name: 'exam' } : { name: 'hub' });
        }}
        onSessionComplete={handleSessionComplete}
        onActiveQuestionChange={setActiveQuestionSnap}
        onRetryMissed={(missed) => {
          const seen = new Set<string>();
          const fresh = missed.map((q, idx) => prepareRetryQuestion(q, activeChild, seen, idx));
          setScreen({
            name: 'arena',
            returnTo: screen.returnTo,
            sessionNonce: Date.now(),
            mode: {
              type: 'exam-practice',
              subject: screen.mode.subject,
              examId: 'examId' in screen.mode ? screen.mode.examId : '',
              title: 'חיזוק ממוקד על השאלות שפספסנו',
              questions: fresh,
            },
          });
        }}
        customVocabWords={activeExamForArena?.customVocabWords}
        onExit={() => {
          setActiveQuestionSnap(undefined);
          setScreen(screen.returnTo === 'exam' ? { name: 'exam' } : { name: 'hub' });
        }}
        onSwitchChild={goHomeSwitchChild}
      />
    );
  }

  if (screen.name === 'exam') {
    return (
      <ExamPrepView
        child={activeChild}
        subject={activeSubject}
        exams={allExams}
        schoolYearStartYear={state.settings.schoolYearStartYear}
        englishAccent={state.settings.englishAccent}
        soundEnabled={state.settings.soundEnabled}
        geminiApiKey={state.settings.geminiApiKey}
        onSaveExam={(exam: ExamPlan) =>
          updateState((prev) => ({
            ...prev,
            exams: { ...prev.exams, [exam.id]: exam },
          }))
        }
        onDeleteExam={(examId) =>
          updateState((prev) => {
            const next = { ...prev.exams };
            delete next[examId];
            return {
              ...prev,
              exams: next,
              deletedExamIds: { ...(prev.deletedExamIds || {}), [examId]: Date.now() },
            };
          })
        }
        onStartExamPractice={(exam, topicIds, dayIndex) => {
          const qs: Question[] = [];
          const seen = new Set<string>();
          const list = topicIds.length ? topicIds : exam.topicIds;
          const customWords = exam.subject === 'english' ? exam.customVocabWords || [] : [];
          const aiQs = exam.customAiQuestions || [];

          if (customWords.length > 0 && list.length === 0) {
            qs.push(...buildCustomVocabDrillQuestions(customWords, activeChild.grade, Math.max(8, customWords.length)));
          } else {
            const customVocabPool =
              customWords.length > 0 ? buildCustomVocabDrillQuestions(customWords, activeChild.grade, 4) : [];
            let vocabCursor = 0;
            let topicCursor = 0;
            for (let i = 0; i < 8; i++) {
              if (customVocabPool.length > 0 && i % 2 === 0 && vocabCursor < customVocabPool.length) {
                qs.push(customVocabPool[vocabCursor++]);
              } else if (aiQs.length > 0 && i < aiQs.length && list.length === 0) {
                qs.push(aiQs[i]);
              } else if (list.length > 0) {
                const targetTopicId = list[topicCursor++ % list.length];
                const adaptiveDiff = getAdaptiveDifficultyForTopic(activeChild.mastery[targetTopicId]);
                qs.push(generateQuestionForTopic(targetTopicId, activeChild.grade, undefined, seen, adaptiveDiff));
              }
            }
          }
          if (qs.length === 0) {
            qs.push(...buildDailyChallengeQuestions(activeChild, exam.subject, 5));
          }
          setScreen({
            name: 'arena',
            returnTo: 'exam',
            activeExamDay: dayIndex,
            sessionNonce: Date.now(),
            mode: {
              type: 'exam-practice',
              subject: exam.subject,
              examId: exam.id,
              title: exam.title,
              questions: qs,
            },
          });
        }}
        onStartExamVocabDrill={(exam, questions, dayIndex) => {
          setScreen({
            name: 'arena',
            returnTo: 'exam',
            activeExamDay: dayIndex,
            sessionNonce: Date.now(),
            mode: {
              type: 'exam-practice',
              subject: exam.subject,
              examId: exam.id,
              title: `תרגול מילים — ${exam.title}`,
              questions,
            },
          });
        }}
        onStartMockExam={(exam, questions) => {
          setScreen({
            name: 'arena',
            returnTo: 'exam',
            sessionNonce: Date.now(),
            mode: {
              type: 'mock-exam',
              subject: exam.subject,
              examId: exam.id,
              title: exam.title,
              questions,
            },
          });
        }}
        onRetryMissed={(exam, missed) => {
          const seen = new Set<string>();
          const fresh = missed.map((q, idx) => prepareRetryQuestion(q, activeChild, seen, idx));
          setScreen({
            name: 'arena',
            returnTo: 'exam',
            sessionNonce: Date.now(),
            mode: {
              type: 'exam-practice',
              subject: exam.subject,
              examId: exam.id,
              title: `חזרה על טעויות — ${exam.title}`,
              questions: fresh,
            },
          });
        }}
        onBack={() => setScreen({ name: 'hub' })}
        onSwitchChild={goHomeSwitchChild}
      />
    );
  }

  if (screen.name === 'games') {
    return (
      <QuickGames
        child={activeChild}
        subject={activeChild.grade === 0 ? 'hebrew' : activeSubject}
        initialTab={screen.initialTab}
        soundEnabled={state.settings.soundEnabled}
        englishAccent={state.settings.englishAccent}
        speechMicEnabled={state.settings.speechMicEnabled}
        geminiApiKey={state.settings.geminiApiKey}
        onRecordMultiplication={(factKey, isCorrect) => {
          updateActiveChild((c) => {
            const cur = c.multiplicationStats[factKey] || { correct: 0, attempts: 0 };
            const today = todayIso();
            return {
              ...c,
              todayDateIso: today,
              todayExercises: (c.todayDateIso === today ? c.todayExercises : 0) + 1,
              multiplicationStats: {
                ...c.multiplicationStats,
                [factKey]: {
                  correct: cur.correct + (isCorrect ? 1 : 0),
                  attempts: cur.attempts + 1,
                },
              },
              updatedAt: Date.now(),
            };
          });
        }}
        onRecordTracedLetter={recordTracedLetter}
        onRewardCoins={(coins, badgeId) => {
          updateActiveChild((c) => {
            const streak = updateStreak(c);
            const badges = badgeId && !c.badges.includes(badgeId) ? [...c.badges, badgeId] : c.badges;
            return {
              ...c,
              coins: c.coins + coins,
              totalCoinsEarned: c.totalCoinsEarned + coins,
              xp: c.xp + coins * 2,
              streakDays: streak.streakDays,
              lastActiveDateIso: streak.lastActiveDateIso,
              badges,
              updatedAt: Date.now(),
            };
          });
        }}
        onBack={() => setScreen({ name: 'hub' })}
        onSwitchChild={goHomeSwitchChild}
      />
    );
  }

  if (screen.name === 'world') {
    return (
      <WorldAndShop
        child={activeChild}
        soundEnabled={state.settings.soundEnabled}
        onUpdateChild={updateActiveChild}
        onBack={() => setScreen({ name: 'hub' })}
        onSwitchChild={goHomeSwitchChild}
        onOpenWritingStudio={() => setScreen({ name: 'games', initialTab: 'writing' })}
        onOpenQuickGames={() => setScreen({ name: 'games' })}
      />
    );
  }

  const childAllowedSubjects = getChildSubjects(activeChild);
  const resolvedSubject: Subject = childAllowedSubjects.includes(activeSubject)
    ? activeSubject
    : childAllowedSubjects[0];

  const startFreshDiagnosticPreserveProgress = (sub: Subject) => {
    // Resets ONLY diagnostics[sub] — preserves 100% of coins, XP, badges, heroes, and Personal World!
    updateActiveChild((c) => ({
      ...c,
      reassessmentDismissedVer: {
        ...(c.reassessmentDismissedVer || {}),
        [sub]: DIAGNOSTIC_VERSION,
      },
      diagnostics: {
        ...c.diagnostics,
        [sub]: {
          subject: sub,
          status: 'not-started',
          diagnosticVersion: DIAGNOSTIC_VERSION,
          currentEstGrade: c.grade,
          strandEstimates: {},
          answers: [],
          recommendedTopicIds: [],
          strengths: [],
          areasToGrow: [],
          updatedAt: Date.now(),
        },
      },
      updatedAt: Date.now(),
    }));
    setScreen({
      name: 'arena',
      returnTo: 'hub',
      mode: { type: 'diagnostic', subject: sub },
    });
  };

  return (
    <ChildHub
      child={activeChild}
      subject={resolvedSubject}
      subjectChosen={activeChild.id === 'tehila' ? true : hubSubjectChosen}
      exams={allExams}
      soundEnabled={state.settings.soundEnabled}
      englishAccent={state.settings.englishAccent}
      geminiApiKey={state.settings.geminiApiKey}
      fallbackVoice={state.settings.voiceProfile}
      syncStatus={syncStatus}
      onChangeSubject={(sub) => {
        playSound('click', state.settings.soundEnabled);
        setActiveSubject(sub);
        setHubSubjectChosen(true);
      }}
      onBackToSubjectChooser={() => {
        playSound('click', state.settings.soundEnabled);
        setHubSubjectChosen(false);
      }}
      onSwitchChild={goHomeSwitchChild}
      onToggleSound={toggleSound}
      onSelectChildVoice={(voiceId) => {
        // Clear any stuck manual OS voice override so this child hears their exact chosen style!
        configureSpeechSettings({ voiceProfile: voiceId, hebrewVoiceName: '', englishVoiceName: '' });
        updateState((prev) => ({
          ...prev,
          profiles: {
            ...prev.profiles,
            [activeChild.id]: {
              ...prev.profiles[activeChild.id],
              voiceProfile: voiceId,
              updatedAt: Date.now(),
            },
          },
          settings: {
            ...prev.settings,
            hebrewVoiceName: '',
            englishVoiceName: '',
            updatedAt: Date.now(),
          },
        }));
      }}
      onOpenParent={() => setScreen({ name: 'parent', returnTo: 'hub' })}
      onOpenWorldShop={() => setScreen({ name: 'world' })}
      onStartDiagnostic={() => {
        const sub: Subject = resolvedSubject;
        if (activeChild.diagnostics[sub]?.status === 'completed') {
          startFreshDiagnosticPreserveProgress(sub);
          return;
        }
        setScreen({
          name: 'arena',
          returnTo: 'hub',
          mode: { type: 'diagnostic', subject: sub },
        });
      }}
      onStartReassessment={(sub) => startFreshDiagnosticPreserveProgress(sub)}
      onDismissReassessment={(sub) => {
        updateActiveChild((c) => ({
          ...c,
          reassessmentDismissedVer: {
            ...(c.reassessmentDismissedVer || {}),
            [sub]: DIAGNOSTIC_VERSION,
          },
          updatedAt: Date.now(),
        }));
      }}
      onStartDailyChallenge={() => {
        const sub: Subject = resolvedSubject;
        const qs = buildDailyChallengeQuestions(activeChild, sub, 5);
        setScreen({
          name: 'arena',
          returnTo: 'hub',
          mode: {
            type: 'daily-challenge',
            subject: sub,
            title: '⚡ אתגר היום (×2 מטבעות!)',
            questions: qs,
          },
        });
      }}
      onStartAiPractice={(sub, title, questions) => {
        setActiveSubject(sub);
        setHubSubjectChosen(true);
        setScreen({
          name: 'arena',
          returnTo: 'hub',
          mode: {
            type: 'exam-practice',
            subject: sub,
            examId: '',
            title: `✨ ${title}`,
            questions,
          },
        });
      }}
      onStartJourneyTopic={(topicId) => {
        const topicSub = getTopicById(topicId)?.subject || resolvedSubject;
        setActiveSubject(topicSub);
        setHubSubjectChosen(true);
        setScreen({
          name: 'arena',
          returnTo: 'hub',
          mode: {
            type: 'topic',
            subject: topicSub,
            topicId,
            isJourney: true,
            count: topicSub === 'hebrew' || activeChild.grade === 0 ? 5 : 7,
          },
        });
      }}
      onStartFreeTopic={(topicId) => {
        const topicSub = getTopicById(topicId)?.subject || resolvedSubject;
        setActiveSubject(topicSub);
        setHubSubjectChosen(true);
        setScreen({
          name: 'arena',
          returnTo: 'hub',
          mode: {
            type: 'topic',
            subject: topicSub,
            topicId,
            count: topicSub === 'hebrew' || activeChild.grade === 0 ? 5 : 7,
          },
        });
      }}
      onResumeSavedPractice={() => {
        const sp = activeChild.savedPractice;
        if (!sp || !sp.questions?.length) return;
        setActiveSubject(sp.subject);
        setHubSubjectChosen(true);
        if (sp.modeType === 'topic' && sp.topicId) {
          setScreen({
            name: 'arena',
            returnTo: 'hub',
            sessionNonce: Date.now(),
            mode: {
              type: 'topic',
              subject: sp.subject,
              topicId: sp.topicId,
              isJourney: sp.isJourney,
              count: sp.questions.length,
              resume: sp,
            },
          });
        } else if (sp.modeType === 'daily-challenge') {
          setScreen({
            name: 'arena',
            returnTo: 'hub',
            sessionNonce: Date.now(),
            mode: {
              type: 'daily-challenge',
              subject: sp.subject,
              title: sp.title,
              questions: sp.questions,
              resume: sp,
            },
          });
        } else if (sp.modeType === 'mock-exam') {
          setScreen({
            name: 'arena',
            returnTo: 'exam',
            activeExamDay: sp.examDayIndex,
            sessionNonce: Date.now(),
            mode: {
              type: 'mock-exam',
              subject: sp.subject,
              examId: sp.examId || '',
              title: sp.title,
              questions: sp.questions,
              resume: sp,
            },
          });
        } else {
          setScreen({
            name: 'arena',
            returnTo: sp.examId ? 'exam' : 'hub',
            activeExamDay: sp.examDayIndex,
            sessionNonce: Date.now(),
            mode: {
              type: 'exam-practice',
              subject: sp.subject,
              examId: sp.examId || '',
              title: sp.title,
              questions: sp.questions,
              resume: sp,
            },
          });
        }
      }}
      onSaveLessonProgress={(saved) => {
        updateActiveChild((c) => ({
          ...c,
          savedLesson: { ...saved, savedAt: Date.now() },
          updatedAt: Date.now(),
        }));
      }}
      onClearSavedLesson={() => {
        updateActiveChild((c) => ({
          ...c,
          savedLesson: null,
          updatedAt: Date.now(),
        }));
      }}
      onOpenExamPrep={() => setScreen({ name: 'exam' })}
      onOpenQuickGames={(initialTab) => setScreen({ name: 'games', initialTab })}
      onSolveDailyRiddle={(coins) => {
        const today = todayIso();
        updateActiveChild((c) => {
          const streak = updateStreak(c);
          const badges = c.badges.includes('badge-daily-riddle')
            ? c.badges
            : [...c.badges, 'badge-daily-riddle'];
          return {
            ...c,
            coins: c.coins + coins,
            totalCoinsEarned: c.totalCoinsEarned + coins,
            xp: c.xp + 20,
            streakDays: streak.streakDays,
            lastActiveDateIso: streak.lastActiveDateIso,
            dailyRiddleDoneDate: today,
            badges,
            updatedAt: Date.now(),
          };
        });
      }}
      onDismissParentNote={(noteId) => {
        updateActiveChild((c) => ({
          ...c,
          parentNotes: (c.parentNotes || []).map((n) => (n.id === noteId ? { ...n, seen: true } : n)),
          updatedAt: Date.now(),
        }));
      }}
    />
  );
  };

  return (
    <div className="app-shell">
      {storageWarning && (
        <div
          className="inline-warn"
          role="alert"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 90,
            margin: 0,
            borderRadius: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '10px 16px',
          }}
        >
          <span>⚠️ {storageWarning.messageHe}</span>
          <button
            type="button"
            className="btn btn-soft btn-xs"
            onClick={() => setStorageWarning(null)}
            aria-label="סגור התראת אחסון"
          >
            ✕ סגור
          </button>
        </div>
      )}
      <FloatingFeedbackReportControl
        context={reportContext}
        appVersion={APP_VERSION}
        onSubmitReport={handleSubmitFeedbackReport}
      />
      <div className="app-screen-body">
        <Suspense fallback={<ScreenLoadingFallback />}>{renderScreen()}</Suspense>
      </div>
      <FloatingStopSpeechBar />
      {showUpdateModal && (
        <Suspense fallback={null}>
          <UpdateModal
            currentVersion={APP_VERSION}
            updateInfo={updateInfo}
            checking={checkingUpdate}
            onCheckNow={runUpdateCheck}
            onClose={() => setShowUpdateModal(false)}
          />
        </Suspense>
      )}
      {showExitConfirm && (
        <ExitConfirmModal
          onStay={() => setShowExitConfirm(false)}
          onConfirmExit={() => {
            setShowExitConfirm(false);
            void requestAppExit();
          }}
        />
      )}
    </div>
  );
};

export default App;
