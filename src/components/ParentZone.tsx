import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  BarChart3,
  Bug,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  Gift,
  GraduationCap,
  Home,
  KeyRound,
  Lock,
  Mic,
  MicOff,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Settings,
  Sparkles,
  Target,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { getTopicsBySubject } from '../data/curriculum';
import { createExamPlan, matchTopicsFromSyllabus, parseTeacherVocabList } from '../engine/examPrep';
import { clearGeminiModelCache, testGeminiConnection, type GeminiTestResult } from '../engine/gemini';
import type {
  AppState,
  ChildId,
  CloudProvider,
  ExamPlan,
  ExternalTtsProvider,
  FeedbackCategory,
  FeedbackStatus,
  GradeLevel,
  Subject,
  SyncStatus,
  UserFeedbackReport,
  VoiceProfileId,
} from '../types';
import { registerBackHandler } from '../utils/backNavigation';
import {
  formatHebrewDate,
  g,
  getChildSubjects,
  gradeEstimateDescription,
  gradeLabel,
  resolveGenderedHebrew,
  subjectLabel,
  todayIso,
} from '../utils/hebrew';
import {
  formatHebrewCalendarDate,
  getDefaultSchoolYearStartYear,
  getNextValidExamDateIso,
  getSchoolYearInfo,
} from '../utils/hebrewCalendar';
import {
  configureSpeechSettings,
  getAvailableVoices,
  getDefaultVoiceForChild,
  getSpeechPlatformLabel,
  getTtsDiagnostics,
  listenEnglishSpeech,
  openDeviceTtsSettings,
  previewVoiceProfile,
  speakEnglish,
  speakHebrew,
  stopSpeaking,
  VOICE_PROFILES,
  type TtsDiagnosticStatus,
} from '../utils/sound';
import type { UpdateCheckResult } from '../utils/appUpdater';
import {
  createInitialAppState,
  createInitialDiagnostic,
  decodePairingCode,
  encodePairingCode,
  exportSafeAppStateJson,
  hashParentPin,
  isDefaultParentPin,
  mergeAppStates,
  parseSafeImportedJson,
  verifyParentPin,
} from '../utils/storage';
import { BidiMathText } from './BidiMathText';
import { HebrewDateInput } from './HebrewDateInput';
import { StopSpeechButton } from './StopSpeechControl';
import { UpdateCenterPanel } from './UpdateModal';

interface ParentZoneProps {
  state: AppState;
  appVersion: string;
  syncStatus: SyncStatus;
  syncMessage: string;
  updateInfo: UpdateCheckResult | null;
  checkingUpdate: boolean;
  onCheckForUpdate: () => Promise<void>;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onTriggerSync: () => Promise<void>;
  onClose: () => void;
  onSwitchChild: () => void;
}

type ParentTab = 'reports' | 'feedback' | 'exams' | 'goals' | 'sync' | 'ai';

const PIN_MAX_ATTEMPTS = 5;
const PIN_LOCKOUT_MS = 15_000;

interface PendingConfirmAction {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export const ParentZone: React.FC<ParentZoneProps> = ({
  state,
  appVersion,
  syncStatus,
  syncMessage,
  updateInfo,
  checkingUpdate,
  onCheckForUpdate,
  onUpdateState,
  onTriggerSync,
  onClose,
  onSwitchChild,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [failedPinAttempts, setFailedPinAttempts] = useState(0);
  const [pinLockoutUntil, setPinLockoutUntil] = useState(0);
  const [pinLockoutSec, setPinLockoutSec] = useState(0);
  const [tab, setTab] = useState<ParentTab>('reports');
  const [reportChild, setReportChild] = useState<ChildId>('eliav');
  const [voiceEditChild, setVoiceEditChild] = useState<ChildId>('eliav');
  const [expandedMockId, setExpandedMockId] = useState<string | null>(null);
  const [zoomedShot, setZoomedShot] = useState<{ src: string; title: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction | null>(null);
  const [pendingImport, setPendingImport] = useState<{ fileName: string; parsedState: Partial<AppState> } | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [includeSecretsInExport, setIncludeSecretsInExport] = useState(false);
  const [extTtsKeyDraft, setExtTtsKeyDraft] = useState(state.settings.externalTtsApiKey || '');
  const [aiTesting, setAiTesting] = useState(false);
  const [aiTestElapsedSec, setAiTestElapsedSec] = useState(0);
  const [aiTestResult, setAiTestResult] = useState<GeminiTestResult | null>(null);
  const aiTestAbortRef = useRef<AbortController | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const pendingTimersRef = useRef<Set<number>>(new Set());

  const isDefaultPin = useMemo(
    () => isDefaultParentPin(state.settings.parentPin),
    [state.settings.parentPin]
  );

  useEffect(() => {
    if (pinLockoutUntil <= 0) return;
    const tick = () => {
      const remMs = pinLockoutUntil - Date.now();
      if (remMs <= 0) {
        setPinLockoutUntil(0);
        setPinLockoutSec(0);
        setPinError('');
      } else {
        setPinLockoutSec(Math.ceil(remMs / 1000));
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [pinLockoutUntil]);

  useEffect(() => {
    if (!aiTesting) return;
    const started = Date.now();
    const id = window.setInterval(() => {
      setAiTestElapsedSec(Math.max(1, Math.round((Date.now() - started) / 1000)));
    }, 500);
    return () => window.clearInterval(id);
  }, [aiTesting]);

  useEffect(() => {
    if (!zoomedShot && !confirmAction && !pendingImport) return;
    const dismissTopModal = () => {
      if (confirmAction) {
        setConfirmAction(null);
      } else if (pendingImport) {
        setPendingImport(null);
      } else if (zoomedShot) {
        setZoomedShot(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissTopModal();
    };
    window.addEventListener('keydown', onKey);
    const unreg = registerBackHandler(() => {
      dismissTopModal();
      return true;
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      unreg();
    };
  }, [zoomedShot, confirmAction, pendingImport]);

  const activeSchoolYearStart = state.settings.schoolYearStartYear ?? getDefaultSchoolYearStartYear();
  const schoolYearInfo = useMemo(() => getSchoolYearInfo(activeSchoolYearStart), [activeSchoolYearStart]);

  // Exam creator state
  const [examChild, setExamChild] = useState<ChildId>('eliav');
  const [examSub, setExamSub] = useState<Subject>('math');
  const [examKind, setExamKind] = useState<'school' | 'independent-summer'>('school');
  const [examQuestionCount, setExamQuestionCount] = useState<number>(12);
  const [examDifficulty, setExamDifficulty] = useState<'adaptive' | 'grade' | 'challenge'>('adaptive');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(() => getNextValidExamDateIso(activeSchoolYearStart, false, 5));
  const [examSyllabus, setExamSyllabus] = useState('');
  const [examVocabRaw, setExamVocabRaw] = useState('');
  const [examTopics, setExamTopics] = useState<string[]>([]);
  const [examSavedMsg, setExamSavedMsg] = useState('');

  // Fixed mobile-friendly goal draft inputs (only clamped on blur/commit!)
  const [goalDrafts, setGoalDrafts] = useState<Record<ChildId, string>>({
    eliav: String(state.profiles.eliav.dailyGoalCount),
    hodaya: String(state.profiles.hodaya.dailyGoalCount),
    tehila: String(state.profiles.tehila.dailyGoalCount),
  });

  // Parent encouragement gift state
  const [giftChild, setGiftChild] = useState<ChildId>('eliav');
  const [giftFrom, setGiftFrom] = useState('אבא ואמא');
  const [giftMessage, setGiftMessage] = useState('');
  const [giftCoins, setGiftCoins] = useState(50);
  const [giftNotice, setGiftNotice] = useState('');

  // Grade promotion notice
  const [gradeNotice, setGradeNotice] = useState('');

  // Live microphone & speech recognition tester state
  const [micTesting, setMicTesting] = useState(false);
  const [micTestLevel, setMicTestLevel] = useState(0);
  const [micTestResult, setMicTestResult] = useState('');
  const stopMicTestRef = React.useRef<((abort?: boolean) => void) | null>(null);

  // Available device voices
  const [enVoices, setEnVoices] = useState<{ name: string; lang: string }[]>([]);
  const [heVoices, setHeVoices] = useState<{ name: string; lang: string }[]>([]);
  const [ttsDiag, setTtsDiag] = useState<TtsDiagnosticStatus | null>(null);

  const scheduleManagedTimeout = (fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      pendingTimersRef.current.delete(id);
      fn();
    }, delayMs);
    pendingTimersRef.current.add(id);
    return id;
  };

  useEffect(() => {
    const timers = pendingTimersRef.current;
    return () => {
      stopMicTestRef.current?.(true);
      stopMicTestRef.current = null;
      aiTestAbortRef.current?.abort();
      aiTestAbortRef.current = null;
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = null;
      }
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshVoices = () => {
      setEnVoices(getAvailableVoices('en'));
      setHeVoices(getAvailableVoices('he'));
    };
    refreshVoices();
    void getTtsDiagnostics().then((diag) => {
      if (!active) return;
      setTtsDiag(diag);
      refreshVoices();
    });
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      return () => {
        active = false;
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      };
    }
    return () => {
      active = false;
    };
  }, []);

  // Settings / Sync state
  const [newPin, setNewPin] = useState('');
  const [provider, setProvider] = useState<CloudProvider>(state.settings.sync.provider);
  const [fbUrl, setFbUrl] = useState(state.settings.sync.firebaseUrl);
  const [familyCode, setFamilyCode] = useState(state.settings.sync.familyCode || 'eliav-hodaya');
  const [sbUrl, setSbUrl] = useState(state.settings.sync.supabaseUrl);
  const [sbKey, setSbKey] = useState(state.settings.sync.supabaseAnonKey);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [pairingInput, setPairingInput] = useState('');
  const [pairingNotice, setPairingNotice] = useState('');
  const [geminiKey, setGeminiKey] = useState(state.settings.geminiApiKey);
  const [copiedMsg, setCopiedMsg] = useState('');

  // Keep draft inputs in sync when cloud sync or backup import updates AppState externally
  const goalsSnap = `${state.profiles.eliav.dailyGoalCount}|${state.profiles.hodaya.dailyGoalCount}|${state.profiles.tehila.dailyGoalCount}`;
  const [prevGoalsSnap, setPrevGoalsSnap] = useState(goalsSnap);
  if (goalsSnap !== prevGoalsSnap) {
    setPrevGoalsSnap(goalsSnap);
    setGoalDrafts({
      eliav: String(state.profiles.eliav.dailyGoalCount),
      hodaya: String(state.profiles.hodaya.dailyGoalCount),
      tehila: String(state.profiles.tehila.dailyGoalCount),
    });
  }

  const syncSnap = [
    state.settings.sync.provider,
    state.settings.sync.firebaseUrl,
    state.settings.sync.familyCode,
    state.settings.sync.supabaseUrl,
    state.settings.sync.supabaseAnonKey,
  ].join('|');
  const [prevSyncSnap, setPrevSyncSnap] = useState(syncSnap);
  if (syncSnap !== prevSyncSnap) {
    setPrevSyncSnap(syncSnap);
    setProvider(state.settings.sync.provider);
    setFbUrl(state.settings.sync.firebaseUrl);
    setFamilyCode(state.settings.sync.familyCode || 'eliav-hodaya');
    setSbUrl(state.settings.sync.supabaseUrl);
    setSbKey(state.settings.sync.supabaseAnonKey);
  }

  const [prevGeminiKeyProp, setPrevGeminiKeyProp] = useState(state.settings.geminiApiKey);
  if (state.settings.geminiApiKey !== prevGeminiKeyProp) {
    setPrevGeminiKeyProp(state.settings.geminiApiKey);
    setGeminiKey(state.settings.geminiApiKey);
  }

  const extTtsKeyProp = state.settings.externalTtsApiKey || '';
  const [prevExtTtsKeyProp, setPrevExtTtsKeyProp] = useState(extTtsKeyProp);
  if (extTtsKeyProp !== prevExtTtsKeyProp) {
    setPrevExtTtsKeyProp(extTtsKeyProp);
    setExtTtsKeyDraft(extTtsKeyProp);
  }

  const selectParentTab = (next: ParentTab) => {
    stopMicTestRef.current?.(true);
    stopMicTestRef.current = null;
    setMicTesting(false);
    setMicTestLevel(0);
    aiTestAbortRef.current?.abort();
    aiTestAbortRef.current = null;
    setAiTesting(false);
    stopSpeaking();
    setTab(next);
  };

  const parsedExamVocab = useMemo(
    () => (examSub === 'english' ? parseTeacherVocabList(examVocabRaw) : []),
    [examSub, examVocabRaw]
  );

  const pairingCode =
    state.settings.sync.provider !== 'none'
      ? encodePairingCode(state.settings.sync, state.settings.geminiApiKey)
      : '';

  useEffect(() => {
    if (!pairingCode) return;
    let active = true;
    QRCode.toDataURL(pairingCode, { width: 220, margin: 2 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [pairingCode]);

  const flashCopiedMsg = (msg: string, durationMs = 2500) => {
    setCopiedMsg(msg);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => {
      copiedTimerRef.current = null;
      setCopiedMsg('');
    }, durationMs);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (pinLockoutUntil > now) {
      setPinLockoutSec(Math.ceil((pinLockoutUntil - now) / 1000));
      return;
    }
    const cleanInput = pinInput.trim();
    if (verifyParentPin(cleanInput, state.settings.parentPin)) {
      setUnlocked(true);
      setPinError('');
      setFailedPinAttempts(0);
      setPinLockoutUntil(0);
      setPinLockoutSec(0);
      // Transparently migrate legacy plaintext PIN to salted SHA-256 hash on successful unlock
      if (!state.settings.parentPin.trim().startsWith('sha256:')) {
        const hashed = hashParentPin(cleanInput);
        onUpdateState((prev) => ({
          ...prev,
          settings: { ...prev.settings, parentPin: hashed, updatedAt: Date.now() },
        }));
      }
    } else {
      const nextFails = failedPinAttempts + 1;
      if (nextFails >= PIN_MAX_ATTEMPTS) {
        const until = now + PIN_LOCKOUT_MS;
        setFailedPinAttempts(0);
        setPinLockoutUntil(until);
        setPinLockoutSec(Math.ceil(PIN_LOCKOUT_MS / 1000));
        setPinInput('');
        setPinError('בוצעו 5 ניסיונות שגויים — הגישה ננעלה זמנית למשך 15 שניות.');
      } else {
        setFailedPinAttempts(nextFails);
        const remaining = PIN_MAX_ATTEMPTS - nextFails;
        setPinError(
          isDefaultPin
            ? `קוד שגוי — נסו שוב (קוד ברירת המחדל הראשוני הוא 1234). נותרו ${remaining} ניסיונות.`
            : `קוד שגוי — נסו שוב. נותרו ${remaining} ניסיונות.`
        );
      }
    }
  };

  if (!unlocked) {
    const isLockedOut = pinLockoutSec > 0;
    return (
      <div className="subpage-wrap">
        <header className="subpage-header">
          <div className="topbar-nav-group">
            <button type="button" className="btn btn-outline btn-sm btn-home-switch" onClick={onSwitchChild}>
              <Home size={16} /> תפריט ראשי
            </button>
            <button type="button" className="btn btn-soft btn-sm" onClick={onClose}>
              <ArrowRight size={16} /> חזרה
            </button>
          </div>
          <div className="subpage-title">
            <Lock size={20} />
            <h1>אזור הורים מוגן</h1>
          </div>
          <div />
        </header>
        <main className="subpage-main narrow">
          <form className="card-panel pin-card" onSubmit={handleUnlock}>
            <div className="pin-icon">🔒</div>
            <h2>כניסה לאזור ההורים</h2>
            <p className="muted-note">
              {isDefaultPin
                ? 'הזינו את קוד ה-PIN (קוד ראשוני: 1234 — מומלץ לשנות מיד אחרי הכניסה).'
                : 'הזינו את קוד ה-PIN האישי שהוגדר לאזור ההורים.'}
            </p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              dir="ltr"
              className="big-answer-input"
              placeholder="••••"
              value={pinInput}
              disabled={isLockedOut}
              onChange={(e) => setPinInput(e.target.value)}
              autoFocus
            />
            {isLockedOut ? (
              <div className="inline-warn" role="alert">
                ⏳ יותר מדי ניסיונות שגויים — ניתן לנסות שוב בעוד {pinLockoutSec} שניות.
              </div>
            ) : (
              pinError && (
                <div className="inline-warn" role="alert">
                  {pinError}
                </div>
              )
            )}
            <button type="submit" className="btn btn-primary btn-lg" disabled={isLockedOut || !pinInput.trim()}>
              {isLockedOut ? `נעול (${pinLockoutSec} שנ׳)` : 'כניסה'}
            </button>
          </form>
        </main>
      </div>
    );
  }

  const child = state.profiles[reportChild];

  const setChildDailyGoal = (cid: ChildId, rawVal: number) => {
    const val = Math.max(3, Math.min(40, Math.round(rawVal)));
    setGoalDrafts((prev) => ({ ...prev, [cid]: String(val) }));
    onUpdateState((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [cid]: { ...prev.profiles[cid], dailyGoalCount: val, updatedAt: Date.now() },
      },
    }));
  };

  const handleGradeChange = (cid: ChildId, nextGrade: GradeLevel, resetDiagnostic: boolean) => {
    const target = state.profiles[cid];
    onUpdateState((prev) => {
      const p = prev.profiles[cid];
      const now = Date.now();
      return {
        ...prev,
        profiles: {
          ...prev.profiles,
          [cid]: {
            ...p,
            grade: nextGrade,
            diagnostics: resetDiagnostic
              ? {
                  math: { ...createInitialDiagnostic('math', nextGrade), updatedAt: now },
                  geometry: { ...createInitialDiagnostic('geometry', nextGrade), updatedAt: now },
                  english: { ...createInitialDiagnostic('english', nextGrade), updatedAt: now },
                  hebrew: { ...createInitialDiagnostic('hebrew', nextGrade), updatedAt: now },
                }
              : p.diagnostics,
            updatedAt: now,
          },
        },
      };
    });
    setGradeNotice(
      resetDiagnostic
        ? `🎓 ${target.name} ${g(target, 'עודכן', 'עודכנה')} ל${gradeLabel(nextGrade)} והאבחון אופס להתאמת הרמה החדשה (כל המטבעות, המדליות והעולם האישי נשמרו!).`
        : `🎓 ${target.name} ${g(target, 'עודכן', 'עודכנה')} ל${gradeLabel(nextGrade)}! המסלול התעדכן אוטומטית.`
    );
  };

  const handleSchoolYearChange = (nextStartYear: number) => {
    onUpdateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        schoolYearStartYear: nextStartYear,
        updatedAt: Date.now(),
      },
    }));
    const info = getSchoolYearInfo(nextStartYear);
    setExamDate(getNextValidExamDateIso(nextStartYear, examKind === 'independent-summer', 5));
    setGradeNotice(`📅 שנת הלימודים עודכנה ל-${info.label}! לוח המבחנים והחגים הותאם אוטומטית.`);
  };

  const handleTestMic = () => {
    if (micTesting) {
      stopMicTestRef.current?.(false);
      return;
    }
    stopSpeaking();
    setMicTestResult('');
    setMicTesting(true);
    stopMicTestRef.current = listenEnglishSpeech(
      {
        accent: state.settings.englishAccent,
        expectedText: 'Hello good morning',
        onLevel: (lvl) => setMicTestLevel(lvl),
        onStatus: (msg) => setMicTestResult(msg),
        onPartial: (txt) => setMicTestResult(`🎙️ שומע: "${txt}"...`),
      },
      (res) => {
        setMicTestResult(`✅ המיקרופון עובד מצוין! זיהיתי: "${res.transcript}"`);
      },
      (err) => {
        setMicTestResult(`⚠️ ${err}`);
      },
      () => {
        setMicTesting(false);
        setMicTestLevel(0);
      }
    );
  };

  const handleSendGiftNote = (e: React.FormEvent) => {
    e.preventDefault();
    const target = state.profiles[giftChild];
    const msg = giftMessage.trim() || `כל הכבוד ${target.name}! אנחנו כל כך גאים בך על המאמץ וההשקעה!`;
    const noteId = `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    onUpdateState((prev) => {
      const p = prev.profiles[giftChild];
      return {
        ...prev,
        profiles: {
          ...prev.profiles,
          [giftChild]: {
            ...p,
            coins: p.coins + giftCoins,
            totalCoinsEarned: p.totalCoinsEarned + giftCoins,
            parentNotes: [
              {
                id: noteId,
                message: msg,
                bonusCoins: giftCoins,
                fromLabel: giftFrom.trim() || 'אבא ואמא',
                createdAt: Date.now(),
                seen: false,
              },
              ...(p.parentNotes || []),
            ].slice(0, 30),
            updatedAt: Date.now(),
          },
        },
      };
    });
    setGiftMessage('');
    setGiftNotice(`💌 נשלח פתק גאווה${giftCoins > 0 ? ` + ${giftCoins} מטבעות` : ''} ל${target.name}! ההפתעה תקפוץ בכניסה הבאה.`);
  };

  const handleAssignExam = (e: React.FormEvent) => {
    e.preventDefault();
    const targetChild = state.profiles[examChild];
    const topicIds =
      examTopics.length > 0 ? examTopics : matchTopicsFromSyllabus(examSub, examSyllabus, targetChild.grade);

    if (topicIds.length === 0 && parsedExamVocab.length === 0) {
      setExamSavedMsg('⚠️ לא זוהו נושאים מדויקים — סמנו לפחות נושא אחד מהרשימה למטה או הדביקו מילים באנגלית כדי שלא יופיעו תרגילים לא קשורים.');
      return;
    }

    const plan = createExamPlan({
      childId: examChild,
      subject: examSub,
      title: examTitle || `מבחן ב${subjectLabel(examSub)}`,
      examDateIso: examDate,
      examKind,
      questionCount: examQuestionCount,
      difficultyMode: examDifficulty,
      syllabusText: examSyllabus,
      topicIds,
      customVocabWords: parsedExamVocab,
      createdBy: 'parent',
    });

    onUpdateState((prev) => {
      const nextDeleted = { ...(prev.deletedExamIds || {}) };
      delete nextDeleted[plan.id];
      return {
        ...prev,
        exams: { ...prev.exams, [plan.id]: plan },
        deletedExamIds: nextDeleted,
      };
    });
    setExamTitle('');
    setExamSyllabus('');
    setExamVocabRaw('');
    setExamTopics([]);
    setExamSavedMsg(
      `✅ המבחן "${plan.title}" (${plan.examDateHebrew} · ${plan.questionCount} שאלות מותאמות לרמה) נשמר ויופיע מיד אצל ${targetChild.name}!`
    );
  };

  const handleSaveSync = async (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        sync: {
          ...prev.settings.sync,
          provider,
          firebaseUrl: fbUrl.trim(),
          familyCode: familyCode.trim() || 'eliav-hodaya',
          supabaseUrl: sbUrl.trim(),
          supabaseAnonKey: sbKey.trim(),
        },
        updatedAt: Date.now(),
      },
    }));
    scheduleManagedTimeout(() => {
      void onTriggerSync();
    }, 150);
  };

  const handleApplyPairing = () => {
    const decoded = decodePairingCode(pairingInput);
    if (!decoded) {
      setPairingNotice('קוד הצימוד אינו תקין — ודאו שהעתקתם את כל הקוד שמתחיל ב-ORLADAAT:');
      return;
    }
    setProvider(decoded.sync.provider);
    setFbUrl(decoded.sync.firebaseUrl);
    setFamilyCode(decoded.sync.familyCode);
    setSbUrl(decoded.sync.supabaseUrl);
    setSbKey(decoded.sync.supabaseAnonKey);
    if (decoded.geminiApiKey) setGeminiKey(decoded.geminiApiKey);

    onUpdateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        geminiApiKey: decoded.geminiApiKey || prev.settings.geminiApiKey,
        sync: decoded.sync,
        updatedAt: Date.now(),
      },
    }));
    setPairingInput('');
    setPairingNotice('המכשיר חובר בהצלחה לענן המשפחתי! מסנכרן נתונים עכשיו...');
    scheduleManagedTimeout(() => {
      void onTriggerSync();
    }, 200);
  };

  const handleExportJson = () => {
    const jsonText = exportSafeAppStateJson(state, { includeSecrets: includeSecretsInExport });
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `or-ladaat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashCopiedMsg(
      includeSecretsInExport
        ? '✅ קובץ הגיבוי (כולל מפתחות ו-PIN) הורד למכשיר.'
        : '✅ קובץ גיבוי בטוח (ללא מפתחות API ו-PIN) הורד למכשיר.',
      3000
    );
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setPairingNotice('⚠️ קובץ הגיבוי גדול מדי (מותר עד 5MB).');
      inputEl.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = parseSafeImportedJson(String(reader.result ?? ''));
        if (!res.ok) {
          setPairingNotice(`⚠️ ${res.error}`);
          return;
        }
        const parsed = res.state;
        if (
          parsed.profiles &&
          typeof parsed.profiles === 'object' &&
          parsed.profiles.eliav &&
          parsed.profiles.hodaya
        ) {
          setImportMode('merge');
          setPendingImport({ fileName: file.name, parsedState: parsed });
        } else {
          setPairingNotice('⚠️ קובץ הגיבוי אינו בפורמט תקין של אור לדעת (חסרים פרופילי הילדים).');
        }
      } finally {
        inputEl.value = '';
      }
    };
    reader.onerror = () => {
      setPairingNotice('⚠️ לא ניתן לקרוא את קובץ הגיבוי.');
      inputEl.value = '';
    };
    reader.readAsText(file);
  };

  const confirmImportBackup = () => {
    if (!pendingImport) return;
    const imported = pendingImport.parsedState;
    const mode = importMode;
    onUpdateState((prev) => {
      const preparedImported: AppState = {
        ...(imported as AppState),
        settings: imported.settings
          ? {
              ...imported.settings,
              parentPin: imported.settings.parentPin?.trim()
                ? imported.settings.parentPin
                : prev.settings.parentPin,
              geminiApiKey: imported.settings.geminiApiKey?.trim()
                ? imported.settings.geminiApiKey
                : prev.settings.geminiApiKey,
              externalTtsApiKey: imported.settings.externalTtsApiKey?.trim()
                ? imported.settings.externalTtsApiKey
                : prev.settings.externalTtsApiKey,
              sync: {
                ...prev.settings.sync,
                ...(imported.settings.sync || {}),
                familyCode: imported.settings.sync?.familyCode?.trim()
                  ? imported.settings.sync.familyCode
                  : prev.settings.sync.familyCode,
                supabaseAnonKey: imported.settings.sync?.supabaseAnonKey?.trim()
                  ? imported.settings.sync.supabaseAnonKey
                  : prev.settings.sync.supabaseAnonKey,
              },
            }
          : prev.settings,
      };
      if (mode === 'replace') {
        return mergeAppStates(createInitialAppState(), preparedImported);
      }
      return mergeAppStates(prev, preparedImported);
    });
    setPendingImport(null);
    setPairingNotice(
      mode === 'replace'
        ? '✅ הגיבוי הוחלף במלואו בהצלחה (מפתחות מקומיים שלא הופיעו בגיבוי נשמרו).'
        : '✅ הגיבוי מוזג בהצלחה עם הנתונים הקיימים (ההתקדמות העדכנית נשמרה)!'
    );
  };

  const copyText = (txt: string, label: string) => {
    const showCopied = () => {
      flashCopiedMsg(`${label} הועתק!`, 2500);
    };
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) showCopied();
      } catch {
        // ignore
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(showCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  const resetDiagnostic = (cid: ChildId, sub: Subject) => {
    onUpdateState((prev) => {
      const target = prev.profiles[cid];
      return {
        ...prev,
        profiles: {
          ...prev.profiles,
          [cid]: {
            ...target,
            diagnostics: {
              ...target.diagnostics,
              [sub]: {
                subject: sub,
                status: 'not-started',
                currentEstGrade: target.grade,
                strandEstimates: {},
                answers: [],
                recommendedTopicIds: [],
                strengths: [],
                areasToGrow: [],
                updatedAt: Date.now(),
              },
            },
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const requestResetDiagnostic = (cid: ChildId, sub: Subject) => {
    const targetName = state.profiles[cid].name;
    setConfirmAction({
      title: 'אישור איפוס אבחון',
      body: `האם לאפס את אבחון ה${subjectLabel(sub)} של ${targetName}? תוצאות האבחון הקודם יימחקו (מטבעות, תרגולים והעולם האישי יישמרו).`,
      confirmLabel: 'כן, אפס אבחון',
      onConfirm: () => {
        resetDiagnostic(cid, sub);
        setConfirmAction(null);
      },
    });
  };

  const requestDeleteExam = (ex: ExamPlan) => {
    const targetName = state.profiles[ex.childId]?.name || '';
    setConfirmAction({
      title: 'אישור מחיקת מבחן',
      body: `האם למחוק לצמיתות את המבחן "${ex.title}" (${subjectLabel(ex.subject)} · ${targetName}) כולל כל ציוני הדמה שלו?`,
      confirmLabel: 'כן, מחק מבחן',
      onConfirm: () => {
        onUpdateState((prev) => {
          const next = { ...prev.exams };
          delete next[ex.id];
          return {
            ...prev,
            exams: next,
            deletedExamIds: { ...(prev.deletedExamIds || {}), [ex.id]: Date.now() },
          };
        });
        setConfirmAction(null);
      },
    });
  };

  const firebaseRulesSnippet = `{
  "rules": {
    ".read": false,
    ".write": false,
    "or_ladaat_families": {
      ".read": false,
      ".write": false,
      "$familyHash": {
        ".read": "$familyHash.matches(/^[0-9a-f]{32}$/)",
        ".write": "$familyHash.matches(/^[0-9a-f]{32}$/)",
        ".validate": "newData.hasChildren(['profiles', 'settings'])"
      }
    }
  }
}`;

  const supabaseSqlSnippet = `create table if not exists or_ladaat_sync (
  family_hash text primary key check (family_hash ~ '^[0-9a-f]{32}$'),
  payload jsonb not null,
  updated_at timestamptz default now()
);
alter table or_ladaat_sync enable row level security;

-- הגבלת גישה מאובטחת לפי מזהה המשפחה (מומלץ להחליף ב-family_hash שלכם,
-- או לעטוף בפונקציית RPC עם SECURITY DEFINER / כותרת בקשה מאומתת):
create policy "or_ladaat_family_only" on or_ladaat_sync
  for all
  using (family_hash = '<YOUR_32_CHAR_FAMILY_HASH>')
  with check (family_hash = '<YOUR_32_CHAR_FAMILY_HASH>');`;

  const childSubjects = getChildSubjects(child);
  const feedbackReports = [...(state.feedbackReports || [])].sort((a, b) => b.createdAt - a.createdAt);
  const unreadReportsCount = feedbackReports.filter((r) => r.status === 'new').length;

  const categoryMeta: Record<FeedbackCategory, { emoji: string; label: string }> = {
    bug: { emoji: '🐞', label: 'תקלה / משהו לא עובד' },
    'question-unclear': { emoji: '❓', label: 'שאלה / תשובה לא ברורה' },
    'audio-mic': { emoji: '🔊', label: 'קול / מיקרופון' },
    idea: { emoji: '💡', label: 'הצעה לשיפור' },
  };

  const formatSingleReportForFix = (r: UserFeedbackReport): string => {
    const cat = categoryMeta[r.category] || { emoji: '📝', label: r.category };
    const lines = [
      `=== דיווח מאפליקציית אור לדעת (v${r.appVersion}) ===`,
      `סוג: ${cat.emoji} ${cat.label}`,
      `ילד/ה: ${r.childName}${typeof r.childGrade === 'number' ? ` (${gradeLabel(r.childGrade)})` : ''}`,
      `מסך מדויק: ${r.screenLabel} [${r.screenId}]`,
      r.subject ? `מקצוע: ${subjectLabel(r.subject)}${r.topicTitle ? ` | נושא: ${r.topicTitle} (${r.topicId || ''})` : ''}` : '',
      `מכשיר: ${r.platform}${r.viewport ? ` (${r.viewport})` : ''}`,
      `תאריך: ${new Date(r.createdAt).toLocaleString('he-IL')}`,
      `תיאור מהילד/ה: ${r.message}`,
    ].filter(Boolean);

    if (r.questionSnapshot) {
      lines.push(
        `--- השאלה שהייתה על המסך ---`,
        `מזהה שאלה: ${r.questionSnapshot.questionId} | נושא: ${r.questionSnapshot.topicId} (כיתה ${r.questionSnapshot.grade})`,
        `שאלה: ${r.questionSnapshot.promptHe}`,
        r.questionSnapshot.stimulus ? `תרגיל/טקסט: ${r.questionSnapshot.stimulus}` : '',
        r.questionSnapshot.options?.length ? `אפשרויות: ${r.questionSnapshot.options.join(' | ')}` : '',
        `תשובה נכונה במערכת: ${r.questionSnapshot.correctAnswer}`
      );
    }
    if (r.screenshotDataUrl) {
      lines.push(`📸 צילום מסך מצורף לדיווח (ניתן להורדה מאזור ההורים → דיווחי ילדים)`);
    }
    return lines.filter(Boolean).join('\n');
  };

  const setReportStatus = (reportId: string, status: FeedbackStatus) => {
    onUpdateState((prev) => ({
      ...prev,
      feedbackReports: (prev.feedbackReports || []).map((r) =>
        r.id === reportId ? { ...r, status, updatedAt: Date.now() } : r
      ),
    }));
  };

  const deleteReport = (reportId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      feedbackReports: (prev.feedbackReports || []).filter((r) => r.id !== reportId),
      deletedFeedbackIds: { ...(prev.deletedFeedbackIds || {}), [reportId]: Date.now() },
    }));
  };

  const requestDeleteReport = (rep: UserFeedbackReport) => {
    setConfirmAction({
      title: 'אישור מחיקת דיווח',
      body: `האם למחוק לצמיתות את הדיווח של ${rep.childName} מתוך "${rep.screenLabel}"?`,
      confirmLabel: 'כן, מחק דיווח',
      onConfirm: () => {
        deleteReport(rep.id);
        setConfirmAction(null);
      },
    });
  };

  return (
    <div className="subpage-wrap">
      <header className="subpage-header">
        <div className="topbar-nav-group">
          <button
            type="button"
            className="btn btn-outline btn-sm btn-home-switch"
            onClick={() => {
              stopSpeaking();
              onSwitchChild();
            }}
          >
            <Home size={16} /> תפריט ראשי
          </button>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
          >
            <ArrowRight size={16} /> יציאה מאזור ההורים
          </button>
        </div>
        <div className="subpage-title">
          <Settings size={21} />
          <h1>אזור הורים — מעקב, מבחנים וסנכרון ענן</h1>
        </div>
        <button type="button" className="btn btn-soft btn-sm" onClick={onTriggerSync}>
          <RefreshCw size={15} className={syncStatus === 'syncing' ? 'spin' : ''} /> סנכרן עכשיו
        </button>
      </header>

      <main className="subpage-main">
        <div className="section-switch-bar wrap">
          <button type="button" className={`seg-btn ${tab === 'reports' ? 'active' : ''}`} onClick={() => selectParentTab('reports')}>
            <BarChart3 size={16} /> דוחות ומיפוי
          </button>
          <button type="button" className={`seg-btn ${tab === 'feedback' ? 'active' : ''}`} onClick={() => selectParentTab('feedback')}>
            <Bug size={16} /> דיווחי ילדים
            {unreadReportsCount > 0 && <span className="unread-badge-dot">{unreadReportsCount}</span>}
          </button>
          <button type="button" className={`seg-btn ${tab === 'exams' ? 'active' : ''}`} onClick={() => selectParentTab('exams')}>
            <Target size={16} /> הגדרת מבחנים
          </button>
          <button type="button" className={`seg-btn ${tab === 'goals' ? 'active' : ''}`} onClick={() => selectParentTab('goals')}>
            <KeyRound size={16} /> יעדים והגדרות
          </button>
          <button type="button" className={`seg-btn ${tab === 'sync' ? 'active' : ''}`} onClick={() => selectParentTab('sync')}>
            <Cloud size={16} /> סנכרון בין מכשירים
          </button>
          <button type="button" className={`seg-btn ${tab === 'ai' ? 'active' : ''}`} onClick={() => selectParentTab('ai')}>
            <Sparkles size={16} /> בינה מלאכותית (אופציונלי)
          </button>
        </div>

        {/* TAB: CHILD FEEDBACK / BUG & SUGGESTION INBOX */}
        {tab === 'feedback' && (
          <div className="games-stack">
            <section className="card-panel">
              <div className="section-intro-row">
                <div>
                  <h2>📩 דיווחים, שגיאות והצעות מהילדים ({feedbackReports.length})</h2>
                  <p className="muted-note">
                    כל דיווח שהילדים שולחים מכל מסך באפליקציה נשמר כאן ומסתנכרן אוטומטית דרך הענן — כולל צילום מסך אוטומטי, המסך המדויק והשאלה שהייתה מולם!
                  </p>
                </div>
                {feedbackReports.some((r) => r.status !== 'resolved') && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const openList = feedbackReports.filter((r) => r.status !== 'resolved');
                      const bundle = openList.map(formatSingleReportForFix).join('\n\n');
                      copyText(bundle, `${openList.length} דיווחים פתוחים`);
                    }}
                  >
                    <Copy size={15} /> העתק את כל הדיווחים הפתוחים לתיקון
                  </button>
                )}
              </div>
              {copiedMsg && <div className="info-banner" style={{ marginTop: 10 }}>{copiedMsg}</div>}
            </section>

            {feedbackReports.length === 0 ? (
              <section className="card-panel" style={{ textAlign: 'center', padding: '28px 18px' }}>
                <div style={{ fontSize: '2.3rem', marginBottom: 8 }}>📭</div>
                <h3>עדיין אין דיווחים מהילדים</h3>
                <p className="muted-note">
                  בכל מסך באפליקציה מופיע למעלה כפתור קבוע &ldquo;🛠️ דווח שגיאה / הצעה&rdquo;. ברגע שאחד הילדים ילחץ וישלח הודעה, היא תופיע כאן מיד עם צילום מסך וכל הפרטים!
                </p>
              </section>
            ) : (
              <div className="parent-reports-list">
                {feedbackReports.map((rep) => {
                  const cat = categoryMeta[rep.category] || { emoji: '📝', label: rep.category };
                  return (
                    <article key={rep.id} className={`card-panel parent-report-card status-${rep.status}`}>
                      <div className="parent-report-head">
                        <div className="chip-row">
                          <span className="report-cat-pill">
                            {cat.emoji} {cat.label}
                          </span>
                          <span className={`report-status-pill st-${rep.status}`}>
                            {rep.status === 'new' ? '🆕 חדש' : rep.status === 'reviewed' ? '👀 נבדק' : '✅ טופל'}
                          </span>
                          <span className="grade-pill">
                            {rep.childName}
                            {typeof rep.childGrade === 'number' ? ` (${gradeLabel(rep.childGrade)})` : ''}
                          </span>
                        </div>
                        <small className="muted-note">
                          {new Date(rep.createdAt).toLocaleString('he-IL', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </small>
                      </div>

                      <div className="parent-report-meta">
                        <span>
                          📍 מסך: <strong>{rep.screenLabel}</strong>
                        </span>
                        {rep.subject && (
                          <span>
                            📘 מקצוע: <strong>{subjectLabel(rep.subject)}</strong>
                            {rep.topicTitle ? ` — ${rep.topicTitle}` : ''}
                          </span>
                        )}
                        <span>
                          📱 {rep.platform} · v{rep.appVersion}
                          {rep.viewport ? ` (${rep.viewport})` : ''}
                        </span>
                      </div>

                      <div className="parent-report-msg">&ldquo;{rep.message}&rdquo;</div>

                      {rep.screenshotDataUrl && (
                        <div className="parent-report-shot-box">
                          <div className="parent-report-shot-head">
                            <span>📸 צילום מסך שצולם אוטומטית ברגע הדיווח (לחצו להגדלה):</span>
                            <a
                              href={rep.screenshotDataUrl}
                              download={`or-ladaat-report-${rep.id}.jpg`}
                              className="btn btn-soft btn-xs"
                            >
                              <Download size={14} /> הורד צילום מסך
                            </a>
                          </div>
                          <button
                            type="button"
                            className="report-shot-zoom-btn"
                            onClick={() =>
                              setZoomedShot({
                                src: rep.screenshotDataUrl!,
                                title: `${rep.childName} — ${rep.screenLabel}`,
                              })
                            }
                            title="הגדל צילום מסך"
                          >
                            <img
                              src={rep.screenshotDataUrl}
                              alt={`צילום מסך מתוך ${rep.screenLabel}`}
                              className="parent-report-shot-img"
                            />
                          </button>
                        </div>
                      )}

                      {rep.questionSnapshot && (
                        <div className="parent-report-qsnap">
                          <div className="qsnap-title">📌 השאלה המדויקת שהייתה על המסך באותו רגע:</div>
                          <div className="qsnap-prompt">
                            <BidiMathText text={rep.questionSnapshot.promptHe} separateEquations={false} />
                          </div>
                          {rep.questionSnapshot.stimulus && (
                            <div className="qsnap-stim" dir="auto">
                              <BidiMathText text={rep.questionSnapshot.stimulus} />
                            </div>
                          )}
                          {rep.questionSnapshot.options && rep.questionSnapshot.options.length > 0 && (
                            <div className="qsnap-opts">
                              אפשרויות: {rep.questionSnapshot.options.join(' · ')}
                            </div>
                          )}
                          <div className="qsnap-ans">
                            תשובה נכונה במערכת: <strong dir="auto">{rep.questionSnapshot.correctAnswer}</strong>{' '}
                            <span className="muted-note">({rep.questionSnapshot.topicId})</span>
                          </div>
                        </div>
                      )}

                      <div className="parent-report-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => copyText(formatSingleReportForFix(rep), 'דוח השגיאה המפורט')}
                        >
                          <Copy size={15} /> העתק דוח מוכן לתיקון
                        </button>
                        {rep.status === 'new' && (
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => setReportStatus(rep.id, 'reviewed')}
                          >
                            👀 סמן כנבדק
                          </button>
                        )}
                        {rep.status !== 'resolved' ? (
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => setReportStatus(rep.id, 'resolved')}
                          >
                            <CheckCircle2 size={15} /> סמן כטופל
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => setReportStatus(rep.id, 'new')}
                          >
                            פתח מחדש
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-pill"
                          onClick={() => requestDeleteReport(rep)}
                          title="מחק דיווח"
                          aria-label="מחק דיווח"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: REPORTS */}
        {tab === 'reports' && (
          <div className="games-stack">
            <div className="child-switch-row">
              {(['eliav', 'hodaya', 'tehila'] as ChildId[]).map((cid) => (
                <button
                  key={cid}
                  type="button"
                  className={`filter-pill ${reportChild === cid ? 'active' : ''}`}
                  onClick={() => setReportChild(cid)}
                >
                  {state.profiles[cid].name} ({gradeLabel(state.profiles[cid].grade)})
                </button>
              ))}
            </div>

            <section className="card-panel">
              <h2>תמונת מצב — {child.name}</h2>
              <div className="parent-kpi-grid">
                <div className="kpi-box">
                  <span>תרגילים היום</span>
                  <strong>
                    {child.todayDateIso === todayIso() ? child.todayExercises || 0 : 0} / {child.dailyGoalCount || 10}
                  </strong>
                </div>
                <div className="kpi-box">
                  <span>רצף ימים</span>
                  <strong>🔥 {child.streakDays || 0} ימים</strong>
                </div>
                <div className="kpi-box">
                  <span>סך אימונים שהושלמו</span>
                  <strong>{(child.sessions || []).length}</strong>
                </div>
                {child.id === 'tehila' ? (
                  <div className="kpi-box">
                    <span>אותיות ומילים שנכתבו</span>
                    <strong>✏️ {(child.tracedLetters || []).length}</strong>
                  </div>
                ) : (
                  <div className="kpi-box">
                    <span>נקודות צמיחה</span>
                    <strong>⭐ {child.xp || 0}</strong>
                  </div>
                )}
              </div>

              <div className="diag-report-grid">
                {childSubjects.map((sub) => {
                  const d = child.diagnostics?.[sub];
                  if (!d) return null;
                  const strengthsList = Array.isArray(d.strengths) ? d.strengths : [];
                  const growList = Array.isArray(d.areasToGrow) ? d.areasToGrow : [];
                  const ansList = Array.isArray(d.answers) ? d.answers : [];
                  return (
                    <div key={sub} className="diag-report-card">
                      <div className="diag-report-head">
                        <h3>{subjectLabel(sub)}</h3>
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          onClick={() => requestResetDiagnostic(child.id, sub)}
                        >
                          אפס אבחון
                        </button>
                      </div>
                      {d.status === 'completed' ? (
                        <>
                          <p>
                            <strong>רמה מאובחנת:</strong> {gradeEstimateDescription(d.currentEstGrade ?? child.grade, child.grade, sub)}
                          </p>
                          <p>
                            <strong>חוזקות:</strong> {strengthsList.join(', ') || '—'}
                          </p>
                          <p>
                            <strong>נקודות לחיזוק:</strong> {growList.join(', ') || 'הכל מאוזן!'}
                          </p>
                          {d.topicBreakdown && Object.keys(d.topicBreakdown).length > 0 && (
                            <div className="diag-topics-chips compact">
                              {Object.entries(d.topicBreakdown).map(([tid, info]) => (
                                <span key={tid} className={`diag-topic-chip ${info.correct >= info.total ? 'strong' : 'grow'}`}>
                                  {info.correct >= info.total ? '✅' : '🌱'} {info.title} ({info.correct}/{info.total})
                                </span>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="muted-note">
                          {d.status === 'in-progress'
                            ? `אבחון באמצע (${ansList.length} שאלות הושלמו).`
                            : 'האבחון הראשוני טרם בוצע.'}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Graded Exams & Mistake-by-Mistake Review for this child */}
            {Object.values(state.exams).some((ex) => ex.childId === child.id && (ex.mockResults || []).length > 0) && (
              <section className="card-panel">
                <h3>📝 ציוני מבחנים ומשוב שגיאות — {child.name}</h3>
                <div className="study-days-list">
                  {Object.values(state.exams)
                    .filter((ex) => ex.childId === child.id && (ex.mockResults || []).length > 0)
                    .map((ex) => {
                      const latest = ex.mockResults[ex.mockResults.length - 1];
                      const wrongItems = (latest.detailedAnswers || []).filter((it) => it.outcome !== 'correct');
                      const isOpen = expandedMockId === latest.id;
                      return (
                        <div key={ex.id} className="mock-result-block">
                          <div className="mock-result-row">
                            <div>
                              <strong>
                                {ex.title} ({subjectLabel(ex.subject)}) — ציון: {latest.scorePercent} / 100
                              </strong>
                              <div className="muted-note">
                                {latest.correctCount} מתוך {latest.totalQuestions} נכונות ·{' '}
                                {new Date(latest.takenAt).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' })}
                              </div>
                            </div>
                            {wrongItems.length > 0 || latest.missedQuestions.length > 0 ? (
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => setExpandedMockId(isOpen ? null : latest.id)}
                              >
                                {isOpen ? 'הסתר שגיאות' : `🔍 צפייה ב-${Math.max(wrongItems.length, latest.missedQuestions.length)} שגיאות`}
                              </button>
                            ) : (
                              <span className="done-chip">🏆 100%</span>
                            )}
                          </div>
                          {isOpen && (
                            <div className="exam-review-list compact">
                              {(wrongItems.length > 0
                                ? wrongItems
                                : latest.missedQuestions.map((q) => ({ question: q, userAnswer: '—', outcome: 'wrong' as const }))
                              ).map((item, idx) => (
                                <div key={`${item.question.id}-${idx}`} className="exam-review-item">
                                  <div className="exam-review-q">
                                    <span className="exam-review-num">שאלה {idx + 1}</span>
                                    <strong>
                                      <BidiMathText
                                        text={resolveGenderedHebrew(item.question.promptHe, child)}
                                        separateEquations={false}
                                      />
                                    </strong>
                                    {item.question.stimulus && (
                                      <div className="exam-review-stim" dir={item.question.stimulusDir || 'ltr'}>
                                        {item.question.stimulusDir === 'rtl' ? (
                                          <BidiMathText text={resolveGenderedHebrew(item.question.stimulus, child)} />
                                        ) : (
                                          item.question.stimulus
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  <div className="exam-review-compare">
                                    <div className="review-ans wrong">
                                      <span>❌ מה {child.name} {g(child, 'ענה', 'ענתה')}:</span>
                                      <strong dir="auto">{item.userAnswer || '—'}</strong>
                                    </div>
                                    <div className="review-ans correct">
                                      <span>✅ התשובה הנכונה:</span>
                                      <strong dir="auto">{item.question.correctAnswer}</strong>
                                    </div>
                                  </div>
                                  <div className="exam-review-steps">
                                    <strong>💡 הדרך הנכונה לפתרון:</strong>
                                    <ol>
                                      {(item.question.explanationSteps || []).map((st, sIdx) => (
                                        <li key={sIdx}>
                                          <BidiMathText text={resolveGenderedHebrew(st, child)} />
                                        </li>
                                      ))}
                                    </ol>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </section>
            )}

            <section className="card-panel">
              <h3>מיפוי שליטה לפי נושאים</h3>
              {childSubjects.map((sub) => {
                const topics = getTopicsBySubject(sub);
                const masteryMap = child.mastery || {};
                const practiced = topics.filter((t) => masteryMap[t.id]);
                return (
                  <div key={sub} className="mastery-group">
                    <h4>{subjectLabel(sub)}</h4>
                    {practiced.length === 0 ? (
                      <p className="muted-note">עדיין לא תורגלו נושאים במקצוע זה.</p>
                    ) : (
                      <div className="mastery-bars">
                        {practiced.map((t) => {
                          const m = masteryMap[t.id];
                          if (!m) return null;
                          return (
                            <div key={t.id} className="mastery-bar-row">
                              <div className="mastery-bar-label">
                                <span>
                                  {t.icon} {t.title} ({gradeLabel(t.grade)})
                                </span>
                                <strong>
                                  {m.score || 0}% ({m.correct || 0}/{m.attempts || 0})
                                </strong>
                              </div>
                              <div className="progress-track">
                                <div className="progress-fill" style={{ width: `${m.score || 0}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          </div>
        )}

        {/* TAB 2: ASSIGN EXAMS (SCHOOL YEAR + SUMMER / INDEPENDENT AUTO-GRADED EXAMS!) */}
        {tab === 'exams' && (
          <div className="games-stack">
            <form className="card-panel" onSubmit={handleAssignExam}>
              <h2>הגדרת מבחן אוטומטי והכנה למבחן ({schoolYearInfo.label})</h2>
              <p className="muted-note">
                הגדירו מבחן על כל חומר שתרצו — האפליקציה תכין את הילד, תייצר בעצמה מבחן מותאם לרמתו, תיתן ציון מ-0 עד 100 ותציג משוב מפורט ודרך פתרון לכל תשובה שגויה!
              </p>

              <div className="exam-kind-switch">
                <button
                  type="button"
                  className={`seg-btn ${examKind === 'school' ? 'active' : ''}`}
                  onClick={() => setExamKind('school')}
                >
                  🏫 מבחן שנת הלימודים (1.9 – 30.6 · ללא שבתות וחגים)
                </button>
                <button
                  type="button"
                  className={`seg-btn ${examKind === 'independent-summer' ? 'active' : ''}`}
                  onClick={() => setExamKind('independent-summer')}
                >
                  ☀️ מבחן עצמאי / חזרה לחופשת הקיץ (זמין גם ביולי–אוגוסט!)
                </button>
              </div>

              <div className="form-grid-2">
                <div className="games-stack" style={{ gap: 12 }}>
                  <div className="form-grid-2">
                    <label className="field-label">
                      עבור מי המבחן?
                      <select
                        className="text-input"
                        value={examChild}
                        onChange={(e) => {
                          const nextCid = e.target.value as ChildId;
                          setExamChild(nextCid);
                          const allowed = getChildSubjects(state.profiles[nextCid]);
                          if (!allowed.includes(examSub)) {
                            setExamSub(allowed[0] || 'math');
                            setExamTopics([]);
                          }
                        }}
                      >
                        <option value="eliav">אליאב ({gradeLabel(state.profiles.eliav.grade)})</option>
                        <option value="hodaya">הודיה ({gradeLabel(state.profiles.hodaya.grade)})</option>
                        <option value="tehila">תהילה ({gradeLabel(state.profiles.tehila.grade)})</option>
                      </select>
                    </label>
                    <label className="field-label">
                      מקצוע
                      <select
                        className="text-input"
                        value={examSub}
                        onChange={(e) => {
                          setExamSub(e.target.value as Subject);
                          setExamTopics([]);
                        }}
                      >
                        {getChildSubjects(state.profiles[examChild]).map((s) => (
                          <option key={s} value={s}>
                            {subjectLabel(s)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="field-label">
                    כותרת המבחן
                    <input
                      type="text"
                      className="text-input"
                      placeholder={examKind === 'independent-summer' ? 'למשל: מבחן חזרה של חופשת הקיץ' : 'למשל: מבחן מסכם מחצית א׳'}
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      required
                    />
                  </label>

                  <div className="form-grid-2">
                    <label className="field-label">
                      מספר שאלות במבחן האוטומטי
                      <select
                        className="text-input"
                        value={examQuestionCount}
                        onChange={(e) => setExamQuestionCount(Number(e.target.value))}
                      >
                        <option value={8}>8 שאלות</option>
                        <option value={10}>10 שאלות</option>
                        <option value={12}>12 שאלות (מומלץ)</option>
                        <option value={16}>16 שאלות</option>
                        <option value={20}>20 שאלות (מקיף)</option>
                      </select>
                    </label>
                    <label className="field-label">
                      רמת השאלות
                      <select
                        className="text-input"
                        value={examDifficulty}
                        onChange={(e) => setExamDifficulty(e.target.value as 'adaptive' | 'grade' | 'challenge')}
                      >
                        <option value="adaptive">מותאם אוטומטית לרמה של {state.profiles[examChild].name}</option>
                        <option value="grade">רמת הכיתה ({gradeLabel(state.profiles[examChild].grade)})</option>
                        <option value="challenge">רמת אתגר והעשרה</option>
                      </select>
                    </label>
                  </div>
                </div>

                <HebrewDateInput
                  valueIso={examDate}
                  onChangeIso={setExamDate}
                  schoolYearStartYear={activeSchoolYearStart}
                  allowSummer={examKind === 'independent-summer'}
                  label="תאריך המבחן (עברי / לועזי)"
                />
              </div>

              <label className="field-label">
                פירוט חומר המבחן בשפה חופשית
                <textarea
                  className="text-area"
                  rows={2}
                  placeholder={
                    examSub === 'geometry'
                      ? 'למשל: זוויות, שטח משולש, היקף מלבן, נפח תיבה...'
                      : examSub === 'english'
                        ? 'למשל: Past Simple, אוצר מילים, הבנת הנקרא...'
                        : 'למשל: חיבור שברים, סדר פעולות, אחוזים...'
                  }
                  value={examSyllabus}
                  onChange={(e) => setExamSyllabus(e.target.value)}
                />
              </label>

              <div className="syllabus-match-actions">
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  disabled={!examSyllabus.trim()}
                  onClick={() => {
                    const matched = matchTopicsFromSyllabus(examSub, examSyllabus, state.profiles[examChild].grade);
                    setExamTopics(matched);
                    setExamSavedMsg(
                      matched.length > 0
                        ? `🔍 זוהו ${matched.length} נושאים מדויקים! בדקו ואשרו אותם למטה.`
                        : 'לא זוהה נושא אוטומטית מהטקסט — סמנו ידנית למטה בדיוק מה שצריך.'
                    );
                  }}
                >
                  🔍 זהה נושאים מדויקים מהטקסט
                </button>
              </div>

              {examSub === 'english' && (
                <div className="teacher-vocab-box">
                  <label className="field-label">
                    📝 רשימת מילים מהמורה (אופציונלי — נתרגל ונכתיב רק את המילים האלה!)
                    <textarea
                      className="text-area"
                      rows={3}
                      dir="auto"
                      placeholder={'library - ספרייה\nimportant - חשוב\nאו מילים באנגלית מופרדות בפסיקים'}
                      value={examVocabRaw}
                      onChange={(e) => setExamVocabRaw(e.target.value)}
                    />
                  </label>
                  {parsedExamVocab.length > 0 && (
                    <div className="parsed-vocab-preview">
                      <strong>✅ נקלטו {parsedExamVocab.length} מילות מבחן מהמורה!</strong>
                    </div>
                  )}
                </div>
              )}

              <div className="topic-picker-section">
                <h4>אישור נושאים במבחן ({examTopics.length} נבחרו):</h4>
                <div className="topic-chips-grid compact">
                  {getTopicsBySubject(examSub)
                    .filter((t) => !(examSub === 'math' && state.profiles[examChild].grade > 1 && t.grade <= 1))
                    .map((t) => {
                      const active = examTopics.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className={`topic-check-chip ${active ? 'selected' : ''}`}
                          onClick={() =>
                            setExamTopics((prev) =>
                              prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                            )
                          }
                        >
                          <span>{t.icon}</span>
                          <div>
                            <strong>{t.title}</strong>
                            <small>{gradeLabel(t.grade)}</small>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {examSavedMsg && <div className="info-banner">{examSavedMsg}</div>}
              <button type="submit" className="btn btn-primary btn-lg">
                📝 שמור וצור מבחן עבור {state.profiles[examChild].name}
              </button>
            </form>

            <section className="card-panel">
              <h3>מבחנים קיימים וציונים ({Object.keys(state.exams).length})</h3>
              {Object.values(state.exams).length === 0 ? (
                <p className="muted-note">אין מבחנים מוגדרים כרגע.</p>
              ) : (
                <div className="study-days-list">
                  {Object.values(state.exams).map((ex: ExamPlan) => {
                    const targetProf = state.profiles[ex.childId];
                    const latestRes = ex.mockResults?.length ? ex.mockResults[ex.mockResults.length - 1] : null;
                    const wrongDetails = latestRes ? (latestRes.detailedAnswers || []).filter((it) => it.outcome !== 'correct') : [];
                    const isOpen = latestRes ? expandedMockId === latestRes.id : false;
                    return (
                      <div key={ex.id} className="mock-result-block">
                        <div className="study-day-row">
                          <div className="day-badge">{targetProf.name}</div>
                          <div className="day-info">
                            <strong>
                              {ex.examKind === 'independent-summer' ? '☀️ ' : '🏫 '}
                              {ex.title} ({subjectLabel(ex.subject)})
                            </strong>
                            <div className="day-topics-list">
                              {ex.examDateHebrew || formatHebrewCalendarDate(ex.examDateIso)} ({formatHebrewDate(ex.examDateIso)}) ·{' '}
                              {ex.questionCount || 12} שאלות · {ex.topicIds.length} נושאים
                              {ex.customVocabWords?.length ? ` · ${ex.customVocabWords.length} מילות מורה` : ''}
                              {latestRes ? ` · ⭐ ציון אחרון: ${latestRes.scorePercent}/100` : ' · טרם בוצע'}
                            </div>
                          </div>
                          <div className="chip-row">
                            {latestRes && (wrongDetails.length > 0 || latestRes.missedQuestions.length > 0) && (
                              <button
                                type="button"
                                className="btn btn-soft btn-xs"
                                onClick={() => setExpandedMockId(isOpen ? null : latestRes.id)}
                              >
                                {isOpen ? 'הסתר משוב' : '🔍 צפה בטעויות'}
                              </button>
                            )}
                            <button
                              type="button"
                              className="icon-pill"
                              onClick={() => requestDeleteExam(ex)}
                              title="מחק מבחן"
                              aria-label="מחק מבחן"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        {latestRes && isOpen && (
                          <div className="exam-review-list compact">
                            {(wrongDetails.length > 0
                              ? wrongDetails
                              : latestRes.missedQuestions.map((q) => ({ question: q, userAnswer: '—', outcome: 'wrong' as const }))
                            ).map((item, idx) => (
                              <div key={`${item.question.id}-${idx}`} className="exam-review-item">
                                <div className="exam-review-q">
                                  <span className="exam-review-num">שאלה {idx + 1}</span>
                                  <strong>
                                    <BidiMathText
                                      text={resolveGenderedHebrew(item.question.promptHe, targetProf)}
                                      separateEquations={false}
                                    />
                                  </strong>
                                  {item.question.stimulus && (
                                    <div className="exam-review-stim" dir={item.question.stimulusDir || 'ltr'}>
                                      {item.question.stimulusDir === 'rtl' ? (
                                        <BidiMathText text={resolveGenderedHebrew(item.question.stimulus, targetProf)} />
                                      ) : (
                                        item.question.stimulus
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className="exam-review-compare">
                                  <div className="review-ans wrong">
                                    <span>❌ תשובת {targetProf.name}:</span>
                                    <strong dir="auto">{item.userAnswer || '—'}</strong>
                                  </div>
                                  <div className="review-ans correct">
                                    <span>✅ התשובה הנכונה:</span>
                                    <strong dir="auto">{item.question.correctAnswer}</strong>
                                  </div>
                                </div>
                                <div className="exam-review-steps">
                                  <strong>💡 הדרך הנכונה לפתרון:</strong>
                                  <ol>
                                    {(item.question.explanationSteps || []).map((st, sIdx) => (
                                      <li key={sIdx}>
                                        <BidiMathText text={resolveGenderedHebrew(st, targetProf)} />
                                      </li>
                                    ))}
                                  </ol>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: GOALS, APP UPDATES, GRADE PROMOTION, PARENT GIFTS & SPEECH SETTINGS */}
        {tab === 'goals' && (
          <div className="games-stack">
            {/* IN-APP UPDATE CENTER (GITHUB RELEASES + GOOGLE DRIVE) */}
            <section className="card-panel">
              <h2>🔄 עדכוני אפליקציה (GitHub ו-Google Drive)</h2>
              <p className="muted-note">
                בדקו בלחיצה אחת אם יצאה גרסה חדשה ל-Android או ל-Windows, והורידו והתקינו את קובץ העדכון ישירות מתוך האפליקציה (כל ההתקדמות והנתונים נשמרים!).
              </p>
              <UpdateCenterPanel
                currentVersion={appVersion}
                updateInfo={updateInfo}
                checking={checkingUpdate}
                onCheckNow={onCheckForUpdate}
                compact
              />
            </section>

            {/* FIXED MOBILE-FRIENDLY DAILY GOALS */}
            <section className="card-panel">
              <h2>🎯 יעד תרגילים יומי לכל ילד (נוח למגע בנייד!)</h2>
              <p className="muted-note">השתמשו בכפתורי + / −, בבחירה מהירה או בהקלדה חופשית (טווח 3 עד 40).</p>
              <div className="goals-stepper-grid">
                {(['eliav', 'hodaya', 'tehila'] as ChildId[]).map((cid) => {
                  const prof = state.profiles[cid];
                  return (
                    <div key={cid} className="goal-stepper-card">
                      <div className="goal-stepper-title">
                        <strong>{prof.name}</strong>
                        <small>{gradeLabel(prof.grade)}</small>
                      </div>
                      <div className="stepper-row">
                        <button
                          type="button"
                          className="stepper-btn"
                          aria-label={`הקטן יעד ל${prof.name}`}
                          onClick={() => setChildDailyGoal(cid, prof.dailyGoalCount - 1)}
                        >
                          <Minus size={18} />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          className="stepper-input"
                          value={goalDrafts[cid]}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 2);
                            setGoalDrafts((prev) => ({ ...prev, [cid]: digits }));
                            const parsed = parseInt(digits, 10);
                            if (!Number.isNaN(parsed) && parsed >= 3 && parsed <= 40) {
                              onUpdateState((prev) => ({
                                ...prev,
                                profiles: {
                                  ...prev.profiles,
                                  [cid]: { ...prev.profiles[cid], dailyGoalCount: parsed, updatedAt: Date.now() },
                                },
                              }));
                            }
                          }}
                          onBlur={() => {
                            const parsed = parseInt(goalDrafts[cid], 10);
                            setChildDailyGoal(cid, Number.isNaN(parsed) ? prof.dailyGoalCount : parsed);
                          }}
                        />
                        <button
                          type="button"
                          className="stepper-btn"
                          aria-label={`הגדל יעד ל${prof.name}`}
                          onClick={() => setChildDailyGoal(cid, prof.dailyGoalCount + 1)}
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                      <div className="goal-presets-row">
                        {[5, 8, 10, 12, 15, 20].map((num) => (
                          <button
                            key={num}
                            type="button"
                            className={`mini-preset-btn ${prof.dailyGoalCount === num ? 'active' : ''}`}
                            onClick={() => setChildDailyGoal(cid, num)}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* PARENT ENCOURAGEMENT GIFT NOTE & BONUS COINS */}
            <form className="card-panel parent-gift-panel" onSubmit={handleSendGiftNote}>
              <h2>
                <Gift size={20} /> שליחת פתק גאווה ובונוס מטבעות לילדים
              </h2>
              <p className="muted-note">
                רוצים להפתיע את הילדים על מאמץ אמיתי בבית, עזרה יפה או מבחן מוצלח? ההודעה והמטבעות יקפצו להם כהפתעה שמחה!
              </p>
              <div className="form-grid-2">
                <label className="field-label">
                  למי לשלוח?
                  <select className="text-input" value={giftChild} onChange={(e) => setGiftChild(e.target.value as ChildId)}>
                    <option value="eliav">אליאב</option>
                    <option value="hodaya">הודיה</option>
                    <option value="tehila">תהילה</option>
                  </select>
                </label>
                <label className="field-label">
                  מאת
                  <input
                    type="text"
                    className="text-input"
                    value={giftFrom}
                    onChange={(e) => setGiftFrom(e.target.value)}
                    placeholder="אבא / אמא / אבא ואמא"
                  />
                </label>
              </div>
              <label className="field-label">
                הודעת העידוד האישית
                <input
                  type="text"
                  className="text-input"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="למשל: כל הכבוד על העזרה בהכנות לשבת! גאים בך מאוד!"
                />
              </label>
              <div className="chip-row">
                {[
                  'כל הכבוד על ההתמדה והרצינות! גאים בך!',
                  'תודה על העזרה המקסימה בבית היום! 💛',
                  'יישר כוח על מאמץ מיוחד בלימודים! 🌟',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="filter-pill"
                    onClick={() => setGiftMessage(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="gift-coins-row">
                <span>בונוס מטבעות מצורף:</span>
                {[0, 25, 50, 100, 150].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`mini-preset-btn ${giftCoins === c ? 'active' : ''}`}
                    onClick={() => setGiftCoins(c)}
                  >
                    {c === 0 ? 'בלי מטבעות' : `+${c} 🪙`}
                  </button>
                ))}
              </div>
              {giftNotice && <div className="info-banner">{giftNotice}</div>}
              <button type="submit" className="btn btn-primary">
                💌 שלח הפתעה ל{state.profiles[giftChild].name}!
              </button>
            </form>

            {/* ACTIVE SCHOOL YEAR & GRADE PROMOTION / LEVEL UPDATE */}
            <section className="card-panel">
              <h2>
                <GraduationCap size={20} /> שנת הלימודים, עליית כיתה והתאמת רמה מחדש
              </h2>
              <p className="muted-note">
                שנו כאן את שנת הלימודים הפעילה — לוח המבחנים והחגים (1 בספטמבר עד 30 ביוני) יתעדכן אוטומטית! כל המטבעות, המדליות והעולם האישי של הילדים נשמרים ב-100%.
              </p>

              <div className="school-year-control-bar">
                <label className="field-label" style={{ flex: 1, minWidth: 240 }}>
                  📅 שנת הלימודים הפעילה בלוח המבחנים (1.9 – 30.6)
                  <select
                    className="text-input"
                    value={activeSchoolYearStart}
                    onChange={(e) => handleSchoolYearChange(Number(e.target.value))}
                  >
                    {[2024, 2025, 2026, 2027, 2028, 2029].map((yr) => {
                      const info = getSchoolYearInfo(yr);
                      return (
                        <option key={yr} value={yr}>
                          {info.label} (01.09.{yr} – 30.06.{yr + 1})
                        </option>
                      );
                    })}
                  </select>
                </label>
              </div>

              <div className="goals-stepper-grid">
                {(['eliav', 'hodaya', 'tehila'] as ChildId[]).map((cid) => {
                  const prof = state.profiles[cid];
                  return (
                    <div key={cid} className="goal-stepper-card">
                      <div className="goal-stepper-title">
                        <strong>{prof.name}</strong>
                        <span className="rank-pill">{gradeLabel(prof.grade)}</span>
                      </div>
                      <select
                        className="text-input"
                        value={prof.grade}
                        onChange={(e) => handleGradeChange(cid, Number(e.target.value) as GradeLevel, false)}
                      >
                        <option value={0}>גן חובה</option>
                        <option value={1}>כיתה א׳</option>
                        <option value={2}>כיתה ב׳</option>
                        <option value={3}>כיתה ג׳</option>
                        <option value={4}>כיתה ד׳</option>
                        <option value={5}>כיתה ה׳</option>
                        <option value={6}>כיתה ו׳</option>
                        <option value={7}>כיתה ז׳ (העשרה)</option>
                      </select>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() =>
                          handleGradeChange(cid, Math.min(7, prof.grade + 1) as GradeLevel, true)
                        }
                        disabled={prof.grade >= 7}
                      >
                        🎓 קידום ל{gradeLabel(Math.min(7, prof.grade + 1))} + אבחון חדש
                      </button>
                    </div>
                  );
                })}
              </div>
              {gradeNotice && <div className="info-banner">{gradeNotice}</div>}
            </section>

            {/* SPEECH SPEED SLIDERS, LIVE MIC TESTER, VOICE SELECTOR & PIN */}
            <section className="card-panel">
              <h2>
                <Volume2 size={20} /> מהירות הקראה, בדיקת מיקרופון וקוד PIN
              </h2>
              {ttsDiag && (
                <div className="info-banner" style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span>
                    🔊 <strong>מנוע הקראה פעיל:</strong> {ttsDiag.engineLabel}
                    {typeof ttsDiag.mediaVolumePct === 'number'
                      ? ttsDiag.mediaMuted
                        ? ' · ⚠️ עוצמת המדיה במכשיר על 0% — הגבירו את ווליום המדיה!'
                        : ` · עוצמת מדיה: ${ttsDiag.mediaVolumePct}%`
                      : ''}
                    {ttsDiag.platform === 'android-native' && !ttsDiag.hebrewSupported
                      ? ' · (משתמש בגיבוי קול עברי מקוון אוטומטי)'
                      : ''}
                  </span>
                  {ttsDiag.canOpenDeviceSettings && (
                    <button
                      type="button"
                      className="btn btn-soft btn-xs"
                      onClick={() => void openDeviceTtsSettings()}
                    >
                      ⚙️ הגדרות קול במכשיר
                    </button>
                  )}
                </div>
              )}
              <div className="form-grid-2">
                <div className="speech-tune-box">
                  <label className="field-label">
                    מהירות דיבור באנגלית: <strong>{Math.round((state.settings.englishSpeechRate ?? 0.74) * 100)}%</strong>
                    <input
                      type="range"
                      min={0.45}
                      max={1.0}
                      step={0.05}
                      value={state.settings.englishSpeechRate ?? 0.74}
                      onChange={(e) => {
                        const rate = Number(e.target.value);
                        configureSpeechSettings({ englishRate: rate });
                        onUpdateState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, englishSpeechRate: rate, updatedAt: Date.now() },
                        }));
                      }}
                    />
                  </label>
                  <div className="chip-row">
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => speakEnglish('Good morning! We are learning English together.', state.settings.englishAccent, false)}
                    >
                      🔊 בדוק אנגלית רגיל
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => speakEnglish('Good morning! We are learning English together.', state.settings.englishAccent, true)}
                    >
                      🐢 בדוק אנגלית לאט
                    </button>
                    <StopSpeechButton size="sm" label="עצור" />
                  </div>
                </div>

                <div className="speech-tune-box">
                  <label className="field-label">
                    מהירות דיבור בעברית (תהילה): <strong>{Math.round((state.settings.hebrewSpeechRate ?? 0.78) * 100)}%</strong>
                    <input
                      type="range"
                      min={0.5}
                      max={1.0}
                      step={0.05}
                      value={state.settings.hebrewSpeechRate ?? 0.78}
                      onChange={(e) => {
                        const rate = Number(e.target.value);
                        configureSpeechSettings({ hebrewRate: rate });
                        onUpdateState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, hebrewSpeechRate: rate, updatedAt: Date.now() },
                        }));
                      }}
                    />
                  </label>
                  <div className="chip-row">
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => speakHebrew('שָׁלוֹם תְּהִילָּה! הָאוֹת בֵּת, הַמִּלָּה סֵפֶר וְחַלָּה לְשַׁבָּת!', false)}
                    >
                      🔊 בדוק קול לתהילה
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => speakHebrew('שָׁלוֹם תְּהִילָּה! הָאוֹת בֵּת, הַמִּלָּה סֵפֶר וְחַלָּה לְשַׁבָּת!', true)}
                    >
                      🐢 בדוק לאט
                    </button>
                    <StopSpeechButton size="sm" label="עצור" />
                  </div>
                </div>

                <label className="field-label">
                  מבטא הקראה באנגלית
                  <select
                    className="text-input"
                    value={state.settings.englishAccent}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          englishAccent: e.target.value as 'en-US' | 'en-GB',
                          updatedAt: Date.now(),
                        },
                      }))
                    }
                  >
                    <option value="en-US">אנגלית אמריקאית (US)</option>
                    <option value="en-GB">אנגלית בריטית (UK)</option>
                  </select>
                </label>

                <label className="field-label">
                  תרגול דיבור במיקרופון
                  <select
                    className="text-input"
                    value={state.settings.speechMicEnabled ? 'on' : 'off'}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          speechMicEnabled: e.target.value === 'on',
                          updatedAt: Date.now(),
                        },
                      }))
                    }
                  >
                    <option value="on">מופעל</option>
                    <option value="off">כבוי</option>
                  </select>
                </label>
              </div>

              {/* LIVE MICROPHONE & SPEECH RECOGNITION TESTER */}
              <div className="speech-tune-box" style={{ marginTop: 12 }}>
                <div className="section-intro-row">
                  <div>
                    <strong>🎙️ בדיקת מיקרופון וזיהוי דיבור באנגלית</strong>
                    <div className="muted-note" style={{ margin: '2px 0 0' }}>
                      מנוע פעיל במכשיר זה: <strong>{getSpeechPlatformLabel()}</strong> — לחצו ואמרו &ldquo;Hello, good morning!&rdquo;
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${micTesting ? 'btn-accent' : 'btn-primary'}`}
                    onClick={handleTestMic}
                  >
                    {micTesting ? <MicOff size={16} /> : <Mic size={16} />}
                    {micTesting ? 'עצור בדיקה' : '🎙️ בדוק מיקרופון עכשיו'}
                  </button>
                </div>
                {micTesting && (
                  <div className="mic-vu-wrap" style={{ marginTop: 8 }}>
                    <div className="mic-vu-bars">
                      {[0.25, 0.5, 0.85, 1, 0.75, 0.45, 0.25].map((w, idx) => (
                        <span
                          key={idx}
                          className="mic-vu-bar"
                          style={{ height: `${Math.max(8, Math.round(micTestLevel * w * 34) + 6)}px` }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {micTestResult && <div className="info-banner" style={{ marginTop: 8 }}>{micTestResult}</div>}
              </div>

              {/* 6 CURATED NARRATOR VOICES (3 FEMALE + 3 MALE) — INDIVIDUAL CHOICE FOR EACH CHILD! */}
              <div className="voice-profiles-section" style={{ marginTop: 14 }}>
                <div className="section-intro-row" style={{ marginBottom: 8 }}>
                  <div>
                    <h3 style={{ margin: 0 }}>🎙️ בחירת קול קריינות אישי לכל ילד (3 נקבה · 3 זכר)</h3>
                    <p className="muted-note" style={{ margin: '2px 0 0' }}>
                      כל ילד יכול לבחור קול אישי גם ישירות מהמסך שלו! כאן תוכלו להגדיר או לבדוק את הקול של כל ילד בנפרד.
                    </p>
                  </div>
                  <StopSpeechButton size="sm" label="עצור השמעה" />
                </div>

                {/* Per-child voice selector strip */}
                <div className="voice-child-tabs" role="tablist" aria-label="בחירת ילד להגדרת קול">
                  {(['eliav', 'hodaya', 'tehila'] as ChildId[]).map((cid) => {
                    const prof = state.profiles[cid];
                    const curVoiceId = prof.voiceProfile || state.settings.voiceProfile || getDefaultVoiceForChild(cid);
                    const curDef = VOICE_PROFILES.find((v) => v.id === curVoiceId) || VOICE_PROFILES[0];
                    return (
                      <button
                        key={cid}
                        type="button"
                        role="tab"
                        aria-selected={voiceEditChild === cid}
                        className={`voice-child-tab ${voiceEditChild === cid ? 'active' : ''}`}
                        onClick={() => setVoiceEditChild(cid)}
                      >
                        <strong>{prof.name}</strong>
                        <small>
                          {curDef.emoji} {curDef.nameHe.split('—')[0].trim()}
                        </small>
                      </button>
                    );
                  })}
                </div>

                {ttsDiag && typeof ttsDiag.hebrewFemaleCount === 'number' && typeof ttsDiag.hebrewMaleCount === 'number' && (
                  <div className="voice-diag-strip" style={{ marginBottom: 10 }}>
                    <span>
                      {ttsDiag.hebrewFemaleCount > 0 && ttsDiag.hebrewMaleCount > 0
                        ? `✓ המערכת זיהתה ${ttsDiag.hebrewFemaleCount} קולות נקבה ו-${ttsDiag.hebrewMaleCount} קולות זכר בעברית במכשיר — מופרדים במדויק!`
                        : `ℹ️ במכשיר מותקנים כרגע ${ttsDiag.hebrewVoiceCount || 0} קולות עברית (${ttsDiag.hebrewFemaleCount} נקבה, ${ttsDiag.hebrewMaleCount} זכר) — האפליקציה מתאימה אוטומטית גובה וקצב לכל דמות. להוספת קולות טבעיים נוספים לחצו למעלה על "הגדרות קול במכשיר".`}
                    </span>
                  </div>
                )}

                {(['female', 'male'] as const).map((gKind) => {
                  const targetChild = state.profiles[voiceEditChild];
                  const activeForChild =
                    targetChild.voiceProfile || state.settings.voiceProfile || getDefaultVoiceForChild(voiceEditChild);
                  return (
                    <div key={gKind} className="voice-gender-group">
                      <div className="voice-gender-title">
                        {gKind === 'female' ? '👩 קולות קריינות — נקבה (3 סגנונות שונים)' : '👨 קולות קריינות — זכר (3 סגנונות שונים)'}
                      </div>
                      <div className="voice-profiles-grid">
                        {VOICE_PROFILES.filter((vp) => vp.gender === gKind).map((vp) => {
                          const isSelected = activeForChild === vp.id;
                          return (
                            <div
                              key={vp.id}
                              className={`voice-profile-card ${isSelected ? 'active' : ''}`}
                            >
                              <button
                                type="button"
                                className="voice-profile-select-btn"
                                onClick={() => {
                                  // Clear any manual OS voice override without overwriting another child's active voiceProfile
                                  configureSpeechSettings({
                                    hebrewVoiceName: '',
                                    englishVoiceName: '',
                                  });
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    profiles: {
                                      ...prev.profiles,
                                      [voiceEditChild]: {
                                        ...prev.profiles[voiceEditChild],
                                        voiceProfile: vp.id as VoiceProfileId,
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
                                  previewVoiceProfile(
                                    vp.id,
                                    'he',
                                    `שלום ${targetChild.name}! מעכשיו אני הקול האישי שלך!`
                                  );
                                  flashCopiedMsg(`הקול "${vp.nameHe}" הוגדר עבור ${targetChild.name}!`, 2500);
                                }}
                              >
                                <span className="voice-profile-emoji">{vp.emoji}</span>
                                <div className="voice-profile-text">
                                  <strong>{vp.nameHe}</strong>
                                  <small>{vp.descHe}</small>
                                </div>
                                {isSelected && <span className="voice-active-pill">✓ פעיל ל{targetChild.name}</span>}
                              </button>
                              <div className="voice-preview-actions">
                                <button
                                  type="button"
                                  className="btn btn-soft btn-xs voice-preview-btn"
                                  onClick={() =>
                                    previewVoiceProfile(
                                      vp.id,
                                      'he',
                                      `שלום ${targetChild.name}! אני ${vp.nameHe.split('—')[0].trim()}. נלמד יחד: 3/4 ועוד 1/4 שווה 1 שלם!`
                                    )
                                  }
                                >
                                  🔊 נסה בעברית
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-soft btn-xs voice-preview-btn"
                                  onClick={() =>
                                    previewVoiceProfile(
                                      vp.id,
                                      'en',
                                      'Hello! Let us practice English together today!',
                                      state.settings.englishAccent
                                    )
                                  }
                                >
                                  🔊 English
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* OPTIONAL EXTERNAL NEURAL HEBREW TTS (GOOGLE CLOUD WAVENET / OPENAI) */}
              <div className="speech-tune-box" style={{ marginTop: 14 }}>
                <strong>☁️ מנוע קריינות עברי מתקדם (אופציונלי — איכות אולפן)</strong>
                <p className="muted-note" style={{ margin: '4px 0 10px' }}>
                  ברירת המחדל היא המנוע החינמי המובנה (עובד גם אופליין עם מילון ניקוד עברי אוטומטי). אם תרצו קול עברי אנושי מדויק ברמת אולפן, ניתן לחבר מפתח API של Google Cloud TTS (כ-1,000,000 תווים חינם בחודש!) או OpenAI TTS.
                </p>
                <div className="form-grid-2">
                  <label className="field-label">
                    מנוע קריינות
                    <select
                      className="text-input"
                      value={state.settings.externalTtsProvider || 'builtin'}
                      onChange={(e) => {
                        const prov = e.target.value as ExternalTtsProvider;
                        configureSpeechSettings({ externalTtsProvider: prov });
                        onUpdateState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, externalTtsProvider: prov, updatedAt: Date.now() },
                        }));
                      }}
                    >
                      <option value="builtin">מנוע מובנה + ניקוד אוטומטי (חינם ואופליין — מומלץ)</option>
                      <option value="google-cloud">Google Cloud Neural/Wavenet (עברית מדויקת במיוחד)</option>
                      <option value="openai">OpenAI TTS (קולות אולפן טבעיים)</option>
                    </select>
                  </label>

                  {(state.settings.externalTtsProvider || 'builtin') !== 'builtin' && (
                    <label className="field-label">
                      מפתח API ({state.settings.externalTtsProvider === 'google-cloud' ? 'Google Cloud TTS' : 'OpenAI'})
                      <div className="chip-row" style={{ marginTop: 4 }}>
                        <input
                          type="password"
                          dir="ltr"
                          className="text-input"
                          style={{ flex: 1 }}
                          placeholder={state.settings.externalTtsProvider === 'google-cloud' ? 'AIzaSy...' : 'sk-...'}
                          value={extTtsKeyDraft}
                          onChange={(e) => setExtTtsKeyDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key !== 'Enter') return;
                            e.preventDefault();
                            const clean = extTtsKeyDraft.trim();
                            configureSpeechSettings({ externalTtsApiKey: clean });
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, externalTtsApiKey: clean, updatedAt: Date.now() },
                            }));
                            flashCopiedMsg(
                              clean ? 'מפתח מנוע הקריינות נשמר!' : 'מפתח הקריינות נוקה (חוזר למנוע המובנה).',
                              2500
                            );
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const clean = extTtsKeyDraft.trim();
                            configureSpeechSettings({ externalTtsApiKey: clean });
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, externalTtsApiKey: clean, updatedAt: Date.now() },
                            }));
                            flashCopiedMsg(
                              clean ? 'מפתח מנוע הקריינות נשמר!' : 'מפתח הקריינות נוקה (חוזר למנוע המובנה).',
                              2500
                            );
                          }}
                        >
                          שמור מפתח
                        </button>
                      </div>
                    </label>
                  )}
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: 12 }}>

                {enVoices.length > 0 && (
                  <label className="field-label">
                    קול אנגלית ספציפי במכשיר (אופציונלי)
                    <select
                      className="text-input"
                      value={state.settings.englishVoiceName || ''}
                      onChange={(e) => {
                        configureSpeechSettings({ englishVoiceName: e.target.value });
                        onUpdateState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, englishVoiceName: e.target.value, updatedAt: Date.now() },
                        }));
                      }}
                    >
                      <option value="">אוטומטי לפי הקול שנבחר למעלה (מומלץ)</option>
                      {enVoices.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {heVoices.length > 0 && (
                  <label className="field-label">
                    קול עברית ספציפי במכשיר (אופציונלי)
                    <select
                      className="text-input"
                      value={state.settings.hebrewVoiceName || ''}
                      onChange={(e) => {
                        configureSpeechSettings({ hebrewVoiceName: e.target.value });
                        onUpdateState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, hebrewVoiceName: e.target.value, updatedAt: Date.now() },
                        }));
                      }}
                    >
                      <option value="">אוטומטי לפי הקול שנבחר למעלה (מומלץ)</option>
                      {heVoices.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="pin-change-row">
                <label className="field-label">
                  שינוי קוד PIN להורים (4–8 ספרות בלבד)
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    pattern="[0-9]{4,8}"
                    dir="ltr"
                    className="text-input"
                    placeholder="4–8 ספרות..."
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    onKeyDown={(e) => {
                      const cleanPin = newPin.replace(/\D/g, '');
                      if (e.key !== 'Enter' || cleanPin.length < 4 || cleanPin.length > 8) return;
                      e.preventDefault();
                      const hashedPin = hashParentPin(cleanPin);
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, parentPin: hashedPin, updatedAt: Date.now() },
                      }));
                      setNewPin('');
                      flashCopiedMsg('קוד ה-PIN עודכן ונשמר בהצפנה בהצלחה!', 2500);
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!/^\d{4,8}$/.test(newPin)}
                  onClick={() => {
                    const cleanPin = newPin.replace(/\D/g, '');
                    if (cleanPin.length < 4 || cleanPin.length > 8) return;
                    const hashedPin = hashParentPin(cleanPin);
                    onUpdateState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, parentPin: hashedPin, updatedAt: Date.now() },
                    }));
                    setNewPin('');
                    flashCopiedMsg('קוד ה-PIN עודכן ונשמר בהצפנה בהצלחה!', 2500);
                  }}
                >
                  עדכן PIN
                </button>
              </div>
              {copiedMsg && <div className="info-banner">{copiedMsg}</div>}
            </section>
          </div>
        )}

        {/* TAB 4: CLOUD SYNC & CROSS-DEVICE PAIRING */}
        {tab === 'sync' && (
          <div className="games-stack">
            <form className="card-panel" onSubmit={handleSaveSync}>
              <h2>☁️ סנכרון אוטומטי בענן בין מחשב Windows לנייד Android</h2>
              <p className="muted-note">
                חיבור חד-פעמי לענן חינמי (Firebase או Supabase) שומר את כל ההתקדמות של אליאב, הודיה ותהילה אוטומטית — גם אם הם לומדים בו-זמנית ממכשירים שונים!
              </p>

              <div className="form-grid-2">
                <label className="field-label">
                  ספק ענן חינמי
                  <select
                    className="text-input"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as CloudProvider)}
                  >
                    <option value="none">ללא ענן (שמירה מקומית בלבד)</option>
                    <option value="firebase-rtdb">Firebase Realtime Database (מומלץ וחינמי)</option>
                    <option value="supabase">Supabase (חינמי וקבוע)</option>
                  </select>
                </label>

                <label className="field-label">
                  קוד משפחה סודי (זהה בכל המכשירים שלכם)
                  <input
                    type="text"
                    dir="ltr"
                    className="text-input"
                    placeholder="למשל: my-family-7492-k8x"
                    value={familyCode}
                    onChange={(e) => setFamilyCode(e.target.value)}
                  />
                </label>
              </div>

              {familyCode.trim().toLowerCase() === 'eliav-hodaya' && (
                <div className="inline-warn" style={{ marginTop: 10 }}>
                  ⚠️ קוד המשפחה הוא עדיין ברירת המחדל החלשה (<code>eliav-hodaya</code>). מומלץ להחליף אותו לקוד משפחתי ייחודי וארוך יותר (לפחות 12 תווים עם מספרים/אותיות אקראיות) כדי להגן על נתוני המשפחה בענן.
                </div>
              )}

              <div className="speech-tune-box" style={{ marginTop: 12 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={state.settings.syncSecretsToCloud !== false}
                    onChange={(e) => {
                      const allowSecrets = e.target.checked;
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          syncSecretsToCloud: allowSecrets,
                          updatedAt: Date.now(),
                        },
                      }));
                    }}
                    style={{ marginTop: 4 }}
                  />
                  <span>
                    <strong>🔐 סנכרן מפתחות API וקוד PIN בענן (מוצפן ב-AES-GCM)</strong>
                    <div className="muted-note" style={{ margin: '2px 0 0' }}>
                      {state.settings.syncSecretsToCloud !== false
                        ? 'כשהאפשרות פעילה, מפתחות ה-AI/TTS וקוד ה-PIN מוצפנים בדפדפן בהצפנת AES-GCM (נגזר מקוד המשפחה) לפני השליחה לענן כדי שמכשירים אחרים במשפחה יקבלו אותם אוטומטית.'
                        : 'כבוי: מפתחות ה-API וקוד ה-PIN נשארים מקומיים במכשיר זה בלבד ואינם נשלחים כלל לענן.'}
                    </div>
                  </span>
                </label>
              </div>

              {provider === 'firebase-rtdb' && (
                <div className="cloud-guide-box">
                  <label className="field-label">
                    כתובת Firebase Realtime Database URL
                    <input
                      type="url"
                      dir="ltr"
                      className="text-input"
                      placeholder="https://my-family-app-default-rtdb.europe-west1.firebasedatabase.app"
                      value={fbUrl}
                      onChange={(e) => setFbUrl(e.target.value)}
                      required
                    />
                  </label>
                  <details className="guide-details">
                    <summary>📖 מדריך הקמה מהיר ב-2 דקות (בחינם לתמיד)</summary>
                    <ol>
                      <li>נכנסים אל <code>console.firebase.google.com</code> ולוחצים <strong>Add project</strong>.</li>
                      <li>בתפריט בצד לוחצים <strong>Build → Realtime Database → Create Database</strong> (אפשר לבחור אזור Europe).</li>
                      <li>מעתיקים את כתובת ה-URL שמתחילה ב-<code>https://...firebasedatabase.app</code> ומדביקים למעלה.</li>
                      <li>בלשונית <strong>Rules</strong> ב-Firebase מדביקים את הכלל המאובטח הבא (חוסם קריאת שורש ורשימת משפחות, ומאפשר גישה רק לצומת ה-SHA-256 של המשפחה) ולוחצים Publish:</li>
                    </ol>
                    <div className="code-copy-box" dir="ltr">
                      <pre>{firebaseRulesSnippet}</pre>
                      <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        onClick={() => copyText(firebaseRulesSnippet, 'כללי Firebase')}
                      >
                        <Copy size={14} /> העתק
                      </button>
                    </div>
                  </details>
                </div>
              )}

              {provider === 'supabase' && (
                <div className="cloud-guide-box">
                  <div className="form-grid-2">
                    <label className="field-label">
                      Supabase Project URL
                      <input
                        type="url"
                        dir="ltr"
                        className="text-input"
                        placeholder="https://xxxx.supabase.co"
                        value={sbUrl}
                        onChange={(e) => setSbUrl(e.target.value)}
                        required
                      />
                    </label>
                    <label className="field-label">
                      Supabase Anon Key
                      <input
                        type="password"
                        dir="ltr"
                        className="text-input"
                        placeholder="eyJhbGciOi..."
                        value={sbKey}
                        onChange={(e) => setSbKey(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <details className="guide-details">
                    <summary>📖 פקודת SQL מאובטחת ל-Supabase SQL Editor</summary>
                    <p className="muted-note" style={{ marginBottom: 8 }}>
                      אל תשתמשו במדיניות פתוחה לכל הציבור — צמצמו את מדיניות ה-RLS למזהה <code>family_hash</code> שלכם בלבד (או הגנו באמצעות פונקציית RPC עם <code>SECURITY DEFINER</code> / כותרת בקשה מאומתת).
                    </p>
                    <div className="code-copy-box" dir="ltr">
                      <pre>{supabaseSqlSnippet}</pre>
                      <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        onClick={() => copyText(supabaseSqlSnippet, 'פקודת SQL')}
                      >
                        <Copy size={14} /> העתק
                      </button>
                    </div>
                  </details>
                </div>
              )}

              <div className="sync-action-row" style={{ marginTop: 14 }}>
                <button type="submit" className="btn btn-primary">
                  <Cloud size={16} /> שמור והפעל סנכרון ענן
                </button>
                <span className="muted-note">
                  סטטוס:{' '}
                  <strong>
                    {syncMessage ||
                      (syncStatus === 'unconfigured'
                        ? 'שמירה מקומית בלבד (טרם חובר ענן)'
                        : syncStatus === 'synced'
                          ? 'מסונכרן לענן ✓'
                          : syncStatus === 'offline'
                            ? 'אופליין — יסתנכרן בחיבור'
                            : 'מוכן')}
                  </strong>
                </span>
              </div>
              {copiedMsg && <div className="info-banner">{copiedMsg}</div>}
            </form>

            {/* Quick Device Pairing via QR / Code */}
            <section className="card-panel">
              <h3>
                <QrCode size={18} /> חיבור מהיר של מכשיר נוסף (מחשב ↔ אנדרואיד)
              </h3>
              {pairingCode ? (
                <div className="pairing-grid">
                  {qrDataUrl && <img src={qrDataUrl} alt="QR קוד לחיבור מכשיר" className="qr-image" />}
                  <div>
                    <p>
                      אחרי שהגדרתם את הענן במכשיר אחד, העתיקו את קוד הצימוד ושלחו לעצמכם (למשל בוואטסאפ) כדי להדביק בטלפון/טאבלט של הילדים — והוא יסתנכרן מיד!
                    </p>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => copyText(pairingCode, 'קוד צימוד')}
                    >
                      <Copy size={15} /> העתק קוד צימוד למכשיר נוסף
                    </button>
                  </div>
                </div>
              ) : (
                <p className="muted-note">הגדירו למעלה חיבור ענן כדי להפיק קוד QR וקוד צימוד מהיר למכשירים נוספים.</p>
              )}

              <div className="pairing-paste-row">
                <label className="field-label" style={{ flex: '1 1 200px' }}>
                  הדביקו כאן קוד צימוד ממכשיר אחר:
                  <input
                    type="text"
                    dir="ltr"
                    className="text-input"
                    placeholder="ORLADAAT:..."
                    value={pairingInput}
                    onChange={(e) => setPairingInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && pairingInput.trim()) {
                        e.preventDefault();
                        handleApplyPairing();
                      }
                    }}
                  />
                </label>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleApplyPairing} disabled={!pairingInput.trim()}>
                  חבר מכשיר
                </button>
              </div>
              {pairingNotice && <div className="info-banner">{pairingNotice}</div>}
            </section>

            {/* Offline JSON Backup */}
            <section className="card-panel">
              <h3>💾 גיבוי ושחזור מקומי (קובץ JSON)</h3>
              <p className="muted-note" style={{ marginTop: 4 }}>
                כברירת מחדל קובץ הגיבוי <strong>אינו כולל</strong> מפתחות API, קוד PIN או סודות ענן — כדי שתוכלו לשמור או לשתף אותו בבטחה. בעת שחזור תוכלו לבחור בין מיזוג עם הנתונים הקיימים להחלפה מלאה.
              </p>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  margin: '10px 0 12px',
                  cursor: 'pointer',
                  fontSize: '0.92rem',
                }}
              >
                <input
                  type="checkbox"
                  checked={includeSecretsInExport}
                  onChange={(e) => setIncludeSecretsInExport(e.target.checked)}
                />
                <span>כלול מפתחות API, קוד PIN וקוד משפחה בקובץ הגיבוי (לגיבוי אישי מאובטח בלבד)</span>
              </label>
              <div className="sync-action-row">
                <button type="button" className="btn btn-soft btn-sm" onClick={handleExportJson}>
                  <Download size={16} />{' '}
                  {includeSecretsInExport ? 'הורד גיבוי מלא (כולל סודות)' : 'הורד קובץ גיבוי בטוח'}
                </button>
                <label className="btn btn-soft btn-sm file-btn">
                  <Upload size={16} /> שחזר מקובץ גיבוי
                  <input type="file" accept=".json" hidden onChange={handleImportJson} />
                </label>
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: OPTIONAL GEMINI AI — LIVE CONNECTION DIAGNOSTIC, ADAPTIVE PRACTICE & SETUP GUIDE */}
        {tab === 'ai' && (
          <div className="games-stack">
            <section className="card-panel">
              <div className="section-intro-row" style={{ marginBottom: 8 }}>
                <div>
                  <h2 style={{ margin: 0 }}>✨ חיבור חכם ל-Google Gemini AI</h2>
                  <p className="muted-note" style={{ margin: '4px 0 0' }}>
                    האפליקציה עובדת <strong>בצורה מלאה גם בלי AI</strong> בעזרת מאגר התרגילים הדינמי המובנה. חיבור מפתח חינמי מ-Google AI Studio פותח בנוסף <strong>תרגול חכם בהתאמה אישית</strong>, הרחבת אוצר מילים לדיבור והסברי מורה פרטי!
                  </p>
                </div>
                <span className={`ai-status-pill ${state.settings.geminiApiKey?.trim() ? 'connected' : 'off'}`}>
                  {state.settings.geminiApiKey?.trim() ? '🟢 מפתח שמור ומופעל' : '⚪ טרם חובר מפתח'}
                </span>
              </div>

              <label className="field-label">
                <span>
                  Gemini API Key (מתחיל ב-<code dir="ltr">AQ.</code> או <code dir="ltr">AIzaSy...</code> · נשמר מקומית ומסתנכרן בין המכשירים שלכם)
                </span>
                <input
                  type="password"
                  dir="ltr"
                  className="text-input"
                  placeholder="AQ.Ab8RN6... או AIzaSy..."
                  value={geminiKey}
                  onChange={(e) => {
                    setGeminiKey(e.target.value);
                    setAiTestResult(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    const clean = geminiKey.trim();
                    clearGeminiModelCache();
                    onUpdateState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, geminiApiKey: clean, updatedAt: Date.now() },
                    }));
                    flashCopiedMsg(
                      clean
                        ? '✅ מפתח ה-AI נשמר! לחצו עכשיו על "🧪 בדוק חיבור Gemini AI עכשיו!" לבדיקה מהירה.'
                        : 'חיבור ה-AI כובה (המנוע המובנה ממשיך לפעול כרגיל).',
                      4000
                    );
                  }}
                />
              </label>

              <div className="sync-action-row" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const clean = geminiKey.trim();
                    clearGeminiModelCache();
                    onUpdateState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, geminiApiKey: clean, updatedAt: Date.now() },
                    }));
                    flashCopiedMsg(
                      clean
                        ? '✅ מפתח ה-AI נשמר! לחצו עכשיו על "🧪 בדוק חיבור Gemini AI עכשיו!" לבדיקה מהירה.'
                        : 'חיבור ה-AI כובה (המנוע המובנה ממשיך לפעול כרגיל).',
                      4000
                    );
                  }}
                >
                  💾 שמור מפתח AI
                </button>
                <button
                  type="button"
                  className="btn btn-accent"
                  disabled={aiTesting}
                  onClick={async () => {
                    const keyToTest = geminiKey.trim() || state.settings.geminiApiKey?.trim() || '';
                    const controller = new AbortController();
                    aiTestAbortRef.current = controller;
                    setAiTestElapsedSec(0);
                    setAiTesting(true);
                    setAiTestResult(null);
                    const res = await testGeminiConnection(keyToTest, controller.signal);
                    if (aiTestAbortRef.current === controller) {
                      aiTestAbortRef.current = null;
                    }
                    if (!controller.signal.aborted) {
                      setAiTestResult(res);
                      if (res.ok && keyToTest && keyToTest !== state.settings.geminiApiKey) {
                        onUpdateState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, geminiApiKey: keyToTest, updatedAt: Date.now() },
                        }));
                      }
                    }
                    setAiTesting(false);
                  }}
                >
                  {aiTesting ? <RefreshCw size={16} className="spin" /> : <Sparkles size={16} />}{' '}
                  {aiTesting
                    ? `בודק חיבור מול Gemini... (${aiTestElapsedSec || 1} שנ׳)`
                    : '🧪 בדוק חיבור Gemini AI עכשיו!'}
                </button>
                {aiTesting && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      aiTestAbortRef.current?.abort();
                      aiTestAbortRef.current = null;
                      setAiTestElapsedSec(0);
                      setAiTesting(false);
                    }}
                  >
                    <X size={15} /> ביטול
                  </button>
                )}
              </div>

              {copiedMsg && <div className="info-banner" style={{ marginTop: 10 }}>{copiedMsg}</div>}

              {aiTestResult && (
                <div className={`ai-test-result-box ${aiTestResult.ok ? 'ok' : 'err'}`} role="status">
                  {aiTestResult.ok ? (
                    <>
                      <strong>✅ החיבור ל-Gemini AI עובד מצוין!</strong>
                      <p style={{ margin: '4px 0' }}>
                        מודל פעיל: <code dir="ltr">{aiTestResult.modelUsed}</code>
                        {typeof aiTestResult.latencyMs === 'number' ? ` · זמן תגובה: ${aiTestResult.latencyMs}ms` : ''}
                      </p>
                      {aiTestResult.replyHe && <div className="ai-test-reply">💬 תשובת ה-AI: ״{aiTestResult.replyHe}״</div>}
                    </>
                  ) : (
                    <>
                      <strong>⚠️ החיבור ל-Gemini AI לא הצליח — כך מתקנים:</strong>
                      <p style={{ margin: '4px 0 0' }}>{aiTestResult.errorHe}</p>
                    </>
                  )}
                </div>
              )}
            </section>

            {/* WHERE AI SHOWS UP IN THE APP */}
            <section className="card-panel">
              <h3>🎯 איך חיבור ה-AI בא לידי ביטוי עבור אליאב, הודיה ותהילה?</h3>
              <div className="ai-features-grid">
                <div className="ai-feature-item">
                  <span className="ai-feat-emoji">✨</span>
                  <div>
                    <strong>1. תרגול חכם בהתאמה אישית (חדש!)</strong>
                    <p>
                      בתוך כל מקצוע של אליאב והודיה (חשבון, גאומטריה ואנגלית) מופיע כרטיס <strong>&ldquo;✨ תרגול חכם בהתאמה אישית (Gemini AI)&rdquo;</strong> — יוצר תוך שניות 5 שאלות חדשות ומקוריות לפי הכיתה, הנקודות לחיזוק, או נושא שהילד מקליד!
                    </p>
                  </div>
                </div>
                <div className="ai-feature-item">
                  <span className="ai-feat-emoji">🗣️</span>
                  <div>
                    <strong>2. מילים ומשפטים חדשים לדיבור באנגלית</strong>
                    <p>
                      בסטודיו הדיבור באנגלית, מעבר למאגר המובנה של 120+ מילים, אפשר ליצור בכל לחיצה מילים ומשפטים טריים ומותאמים לרמה בלי חזרות!
                    </p>
                  </div>
                </div>
                <div className="ai-feature-item">
                  <span className="ai-feat-emoji">📝</span>
                  <div>
                    <strong>3. ניתוח דף מבחן ויצירת שאלות למבחן</strong>
                    <p>
                      במסך הכנה למבחנים — הדביקו את נושאי המבחן ולחצו &ldquo;נתח עם AI&rdquo; כדי לזהות נושאים ולקבל שאלות מותאמות במיוחד לחומר המבחן.
                    </p>
                  </div>
                </div>
                <div className="ai-feature-item">
                  <span className="ai-feat-emoji">💡</span>
                  <div>
                    <strong>4. מורה פרטי אישי כשלוחצים &ldquo;לא הבנתי&rdquo;</strong>
                    <p>
                      אם הילד עדיין מתלבט אחרי ההסברים המובנים, ה-AI מנסח הסבר אישי, קצר ואמפטי עם דוגמה מהחיים בלשון זכר לאליאב ולשון נקבה לבנות.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 60-SECOND SETUP GUIDE */}
            <section className="card-panel">
              <h3>📖 מדריך מהיר (60 שניות) — איך מפיקים מפתח Gemini AI חינמי ותקין?</h3>
              <ol className="ai-guide-steps">
                <li>
                  נכנסים מהדפדפן לכתובת{' '}
                  <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" dir="ltr">
                    aistudio.google.com/apikey
                  </a>{' '}
                  ומתחברים עם חשבון Google רגיל.
                </li>
                <li>
                  לוחצים על הכפתור הכחול <strong>Create API key</strong> (יצירת מפתח API — השכבה החינמית של Google AI Studio מספיקה בהחלט לשימוש משפחתי!).
                </li>
                <li>
                  מעתיקים את המפתח שנוצר — ודאו שהוא מתחיל באותיות <code dir="ltr">AQ.</code> או <code dir="ltr">AIzaSy...</code> (שימו לב: מפתח שמתחיל ב-<code dir="ltr">sk-</code> הוא של OpenAI ולא של Gemini).
                </li>
                <li>
                  מדביקים בתיבה למעלה, לוחצים <strong>💾 שמור מפתח AI</strong> ואז <strong>🧪 בדוק חיבור Gemini AI עכשיו!</strong> — כשמופיע <strong>✅ החיבור עובד מצוין</strong>, ה-AI פעיל בכל המכשירים המסונכרנים!
                </li>
              </ol>
            </section>
          </div>
        )}
      </main>

      {zoomedShot && (
        <div className="modal-backdrop report-modal-backdrop" onClick={() => setZoomedShot(null)}>
          <div className="modal-card screenshot-zoom-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="topic-emoji-lg">📸</span>
                <div>
                  <div className="eyebrow-tag">צילום מסך מדיווח ילד</div>
                  <h3>{zoomedShot.title}</h3>
                </div>
              </div>
              <button type="button" className="icon-pill" onClick={() => setZoomedShot(null)} aria-label="סגור">
                <X size={20} />
              </button>
            </div>
            <img src={zoomedShot.src} alt={zoomedShot.title} className="screenshot-zoom-full" />
            <div className="modal-actions">
              <a href={zoomedShot.src} download="or-ladaat-screenshot.jpg" className="btn btn-primary btn-sm">
                <Download size={15} /> הורד תמונה
              </a>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setZoomedShot(null)}>
                סגור
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="modal-backdrop report-modal-backdrop" onClick={() => setConfirmAction(null)}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="parent-confirm-title"
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="topic-emoji-lg">⚠️</span>
                <div>
                  <div className="eyebrow-tag">אישור פעולה</div>
                  <h3 id="parent-confirm-title">{confirmAction.title}</h3>
                </div>
              </div>
              <button type="button" className="icon-pill" onClick={() => setConfirmAction(null)} aria-label="ביטול">
                <X size={20} />
              </button>
            </div>
            <p style={{ margin: '10px 0 16px', lineHeight: 1.6 }}>{confirmAction.body}</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={confirmAction.onConfirm}>
                {confirmAction.confirmLabel}
              </button>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setConfirmAction(null)}>
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingImport && (
        <div className="modal-backdrop report-modal-backdrop" onClick={() => setPendingImport(null)}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="parent-import-title"
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="topic-emoji-lg">💾</span>
                <div>
                  <div className="eyebrow-tag">שחזור מקובץ גיבוי</div>
                  <h3 id="parent-import-title">אישור ייבוא נתונים</h3>
                </div>
              </div>
              <button type="button" className="icon-pill" onClick={() => setPendingImport(null)} aria-label="ביטול">
                <X size={20} />
              </button>
            </div>
            <p className="muted-note" style={{ margin: '8px 0 12px' }}>
              קובץ שנבחר: <strong dir="ltr">{pendingImport.fileName}</strong>
            </p>
            <div className="games-stack" style={{ gap: 10, marginBottom: 16 }}>
              <label
                className="speech-tune-box"
                style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}
              >
                <input
                  type="radio"
                  name="import-backup-mode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  style={{ marginTop: 4 }}
                />
                <span>
                  <strong>מיזוג עם הנתונים הקיימים (מומלץ — ברירת מחדל בטוחה)</strong>
                  <div className="muted-note" style={{ margin: '2px 0 0' }}>
                    מאחד את ההתקדמות, המבחנים והמטבעות מהגיבוי עם הנתונים העדכניים במכשיר בלי למחוק הישגים חדשים.
                  </div>
                </span>
              </label>
              <label
                className="speech-tune-box"
                style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}
              >
                <input
                  type="radio"
                  name="import-backup-mode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  style={{ marginTop: 4 }}
                />
                <span>
                  <strong>החלפה מלאה של הנתונים המקומיים</strong>
                  <div className="muted-note" style={{ margin: '2px 0 0' }}>
                    מחליף את התקדמות המכשיר בתוכן קובץ הגיבוי (מפתחות מקומיים וקוד PIN שלא נכללו בגיבוי יישמרו).
                  </div>
                </span>
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={confirmImportBackup}>
                {importMode === 'merge' ? 'אשר ומזג נתונים' : 'אשר והחלף במלואו'}
              </button>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setPendingImport(null)}>
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
