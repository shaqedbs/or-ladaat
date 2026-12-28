import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  Gamepad2,
  Gift,
  GraduationCap,
  Home,
  Languages,
  Lock,
  Mic2,
  PenTool,
  Play,
  RefreshCw,
  ScrollText,
  Shapes,
  Sparkles,
  Star,
  Target,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { getTopicById, getTopicsBySubject } from '../data/curriculum';
import { getTodaysRiddle } from '../data/dailyRiddles';
import { getPetStage } from '../data/shopItems';
import {
  buildDailyChallengeQuestions,
  DIAGNOSTIC_VERSION,
  getDiagnosticTotalForSubject,
  getDynamicJourneyTopicIds,
  getReviewTopicsForChild,
} from '../engine/diagnostic';
import { generateAdaptiveAiQuestions } from '../engine/gemini';
import type {
  ChildProfile,
  CurriculumTopic,
  DiagnosticState,
  ExamPlan,
  GradeLevel,
  Question,
  Subject,
  SyncStatus,
  VoiceProfileId,
} from '../types';
import {
  daysUntil,
  g,
  getChildRank,
  getChildSubjects,
  gradeEstimateDescription,
  gradeLabel,
  resolveGenderedHebrew,
  subjectLabel,
  todayIso,
} from '../utils/hebrew';
import { playSound, speakHebrew, stopSpeaking } from '../utils/sound';
import { ChildAvatar } from './Avatars';
import { GuidedLessonModal } from './GuidedLessonModal';
import { SmileyBadge } from './SmileyBadge';
import { SummaryModal } from './SummaryModal';
import { VoicePickerModal } from './VoicePickerModal';

interface ChildHubProps {
  child: ChildProfile;
  subject: Subject;
  subjectChosen: boolean;
  exams: ExamPlan[];
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  geminiApiKey?: string;
  fallbackVoice?: VoiceProfileId;
  syncStatus: SyncStatus;
  onChangeSubject: (s: Subject) => void;
  onBackToSubjectChooser: () => void;
  onSwitchChild: () => void;
  onToggleSound: () => void;
  onSelectChildVoice: (voiceId: VoiceProfileId) => void;
  onOpenParent: () => void;
  onOpenWorldShop: () => void;
  onStartDiagnostic: () => void;
  onStartReassessment: (sub: Subject) => void;
  onDismissReassessment: (sub: Subject) => void;
  onStartDailyChallenge: () => void;
  onStartAiPractice: (subject: Subject, title: string, questions: Question[]) => void;
  onStartJourneyTopic: (topicId: string) => void;
  onStartFreeTopic: (topicId: string) => void;
  onResumeSavedPractice: () => void;
  onSaveLessonProgress: (saved: {
    subject: Subject;
    topicId: string;
    step: 'intro' | 'rules' | 'example' | 'warmup';
    ruleIdx: number;
  }) => void;
  onClearSavedLesson: () => void;
  onOpenExamPrep: () => void;
  onOpenQuickGames: (initialTab?: 'writing' | 'match') => void;
  onSolveDailyRiddle: (coins: number) => void;
  onDismissParentNote: (noteId: string) => void;
}

type HubSection = 'journey' | 'topics';

export const ChildHub: React.FC<ChildHubProps> = ({
  child,
  subject,
  subjectChosen,
  exams,
  soundEnabled,
  englishAccent,
  geminiApiKey,
  fallbackVoice,
  syncStatus,
  onChangeSubject,
  onBackToSubjectChooser,
  onSwitchChild,
  onToggleSound,
  onSelectChildVoice,
  onOpenParent,
  onOpenWorldShop,
  onStartDiagnostic,
  onStartReassessment,
  onDismissReassessment,
  onStartDailyChallenge,
  onStartAiPractice,
  onStartJourneyTopic,
  onStartFreeTopic,
  onResumeSavedPractice,
  onSaveLessonProgress,
  onClearSavedLesson,
  onOpenExamPrep,
  onOpenQuickGames,
  onSolveDailyRiddle,
  onDismissParentNote,
}) => {
  const [section, setSection] = useState<HubSection>('journey');
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [summaryTopic, setSummaryTopic] = useState<CurriculumTopic | null>(null);
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiElapsedSec, setAiElapsedSec] = useState(0);
  const [aiError, setAiError] = useState('');
  const aiAbortRef = useRef<AbortController | null>(null);
  const [lessonModal, setLessonModal] = useState<{
    open: boolean;
    topic: CurriculumTopic | null;
    step?: 'intro' | 'rules' | 'example' | 'warmup';
    ruleIdx?: number;
  }>({
    open: false,
    topic: null,
  });
  const [riddleChoice, setRiddleChoice] = useState<number | null>(null);

  const isKindergarten = child.grade === 0;
  const childSubjects = getChildSubjects(child);
  const effectiveSubject: Subject = childSubjects.includes(subject) ? subject : childSubjects[0];
  const diag: DiagnosticState = child.diagnostics[effectiveSubject] ?? {
    subject: effectiveSubject,
    status: 'not-started',
    currentEstGrade: child.grade,
    strandEstimates: {},
    answers: [],
    recommendedTopicIds: [],
    strengths: [],
    areasToGrow: [],
    updatedAt: 0,
  };
  const diagTotal = getDiagnosticTotalForSubject(effectiveSubject, child.grade);
  const showReassessmentOffer =
    diag.status === 'completed' &&
    (diag.diagnosticVersion || 1) < DIAGNOSTIC_VERSION &&
    (child.reassessmentDismissedVer?.[effectiveSubject] || 0) < DIAGNOSTIC_VERSION;
  const rank = getChildRank(child);
  const KINDER_RANK_TITLES: Record<number, [string, string]> = {
    1: ['סַקְרָן מַתְחִיל', 'סַקְרָנִית מַתְחִילָה'],
    2: ['חוֹקֵר צָעִיר', 'חוֹקֶרֶת צְעִירָה'],
    3: ['מַתְמִיד חָרוּץ', 'מַתְמִידָה חֲרוּצָה'],
    4: ['נַוָּט הַדַּעַת', 'נַוֶּטֶת הַדַּעַת'],
    5: ['מְגַלֶּה עוֹלָמוֹת', 'מְגַלָּה עוֹלָמוֹת'],
    6: ['אַלּוּף הַלְּמִידָה', 'אַלּוּפַת הַלְּמִידָה'],
    7: ['מֵאִיר דֶּרֶךְ', 'מְאִירַת דֶּרֶךְ'],
    8: ['רַב-אָמָּן אוֹר לָדַעַת', 'רַב-אָמָּנִית אוֹר לָדַעַת'],
  };
  const rankPair = KINDER_RANK_TITLES[rank.level];
  const displayRankTitle = isKindergarten && rankPair ? g(child, rankPair[0], rankPair[1]) : rank.title;
  const today = todayIso();
  const todayDone = child.todayDateIso === today ? child.todayExercises : 0;
  const dailyGoal = Math.max(1, child.dailyGoalCount || 10);
  const goalPct = Math.min(100, Math.round((todayDone / dailyGoal) * 100));
  const dailyGoalReached = todayDone >= dailyGoal;
  const remainingForGame = Math.max(0, dailyGoal - todayDone);

  const unseenNote = (child.parentNotes || []).find((n) => !n.seen) || null;
  const rawRiddle = useMemo(() => getTodaysRiddle(isKindergarten, child.grade), [isKindergarten, child.grade]);
  const riddle = useMemo(
    () => ({
      ...rawRiddle,
      question: resolveGenderedHebrew(rawRiddle.question, child),
      audioHe: rawRiddle.audioHe ? resolveGenderedHebrew(rawRiddle.audioHe, child) : undefined,
      options: rawRiddle.options.map((opt) => resolveGenderedHebrew(opt, child)),
      explanation: resolveGenderedHebrew(rawRiddle.explanation, child),
    }),
    [rawRiddle, child]
  );
  const riddleAlreadyDone = child.dailyRiddleDoneDate === today;
  const challengeAlreadyDone = child.dailyChallengeDoneDate === today;

  const masteryMap = child.mastery || {};

  const dynamicJourneyIds = getDynamicJourneyTopicIds(child, effectiveSubject);
  const reinforcementJourneyIds = dynamicJourneyIds.filter((tid) => masteryMap[tid]?.needsReinforcement);
  const journeyTopicIds =
    reinforcementJourneyIds.length > 0
      ? [
          ...reinforcementJourneyIds,
          ...dynamicJourneyIds.filter((tid) => !masteryMap[tid]?.needsReinforcement),
        ]
      : dynamicJourneyIds;

  const masteredJourneyCount = journeyTopicIds.filter((tid) => {
    const m = masteryMap[tid];
    return (m?.stars || 0) >= 2 && !m?.needsReinforcement;
  }).length;
  const allJourneyMastered = journeyTopicIds.length > 0 && masteredJourneyCount >= journeyTopicIds.length;
  const reviewTopicIds = Array.from(
    new Set([...reinforcementJourneyIds, ...getReviewTopicsForChild(child, effectiveSubject)])
  ).slice(0, 4);

  const subjectExams = exams.filter((e) => e.childId === child.id && e.subject === effectiveSubject);
  const upcomingExam = subjectExams
    .filter((e) => daysUntil(e.examDateIso) >= 0)
    .sort((a, b) => a.examDateIso.localeCompare(b.examDateIso))[0];

  const allSubjectTopics = getTopicsBySubject(effectiveSubject).filter((t) =>
    effectiveSubject === 'math' && child.grade > 1 ? t.grade >= 2 : true
  );
  const filteredTopics =
    gradeFilter === 'all' ? allSubjectTopics : allSubjectTopics.filter((t) => t.grade === gradeFilter);

  const availableGrades: GradeLevel[] =
    effectiveSubject === 'math'
      ? child.grade <= 1
        ? [0, 1, 2]
        : [2, 3, 4, 5, 6, 7]
      : effectiveSubject === 'geometry'
        ? [3, 4, 5, 6, 7]
        : effectiveSubject === 'hebrew'
          ? [0, 1]
          : [3, 4, 5, 6, 7];

  const petStage = child.pet ? getPetStage(child.pet) : null;
  const petEmoji = petStage ? petStage.current.emoji : '🦁';
  const savedLessonTopic = child.savedLesson ? getTopicById(child.savedLesson.topicId) : null;

  const riddleResetTimerRef = useRef<number | null>(null);
  const focusScrollTimerRef = useRef<number | null>(null);

  const handleRiddleAnswer = (idx: number) => {
    if (riddleChoice !== null || riddleAlreadyDone) return;
    setRiddleChoice(idx);
    if (idx === riddle.correctIndex) {
      playSound('celebrate', soundEnabled);
      if (isKindergarten && soundEnabled) speakHebrew(riddle.explanation);
      onSolveDailyRiddle(riddle.coins);
    } else {
      playSound('gentle-try', soundEnabled);
      if (isKindergarten && soundEnabled) {
        speakHebrew(g(child, 'כמעט! בוא ננסה תשובה אחרת!', 'כמעט! בואי ננסה תשובה אחרת!'));
      }
      if (riddleResetTimerRef.current !== null) {
        window.clearTimeout(riddleResetTimerRef.current);
      }
      riddleResetTimerRef.current = window.setTimeout(() => {
        riddleResetTimerRef.current = null;
        setRiddleChoice(null);
      }, 900);
    }
  };

  // Stop any active TTS narration and clear pending timeouts when leaving ChildHub
  useEffect(() => {
    return () => {
      if (riddleResetTimerRef.current !== null) {
        window.clearTimeout(riddleResetTimerRef.current);
        riddleResetTimerRef.current = null;
      }
      if (focusScrollTimerRef.current !== null) {
        window.clearTimeout(focusScrollTimerRef.current);
        focusScrollTimerRef.current = null;
      }
      stopSpeaking();
    };
  }, []);

  // Cancel any in-flight AI call if the child switches subject or leaves screen
  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort();
      aiAbortRef.current = null;
    };
  }, [child.id, effectiveSubject]);

  // Live elapsed seconds ticker so the child always sees active progress while Gemini generates
  useEffect(() => {
    if (!aiBusy) return;
    const started = Date.now();
    const id = window.setInterval(() => {
      setAiElapsedSec(Math.max(1, Math.round((Date.now() - started) / 1000)));
    }, 500);
    return () => window.clearInterval(id);
  }, [aiBusy]);

  const handleCancelAiPractice = () => {
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiBusy(false);
    setAiElapsedSec(0);
    setAiError('');
  };

  const handleFallbackInstantPractice = () => {
    playSound('click', soundEnabled);
    setAiError('');
    const qs = buildDailyChallengeQuestions(child, effectiveSubject, 5);
    const label = aiPrompt.trim()
      ? `תרגול מותאם: ${aiPrompt.trim().slice(0, 26)}`
      : `תרגול מותאם לרמה ב${subjectLabel(effectiveSubject)}`;
    onStartAiPractice(effectiveSubject, label, qs);
  };

  const handleGenerateAiPractice = async (quickRequest?: string) => {
    const key = geminiApiKey?.trim() || '';
    if (!key) {
      setAiError('כדי להפעיל יצירת שאלות AI חדשות, ההורים יכולים להדביק מפתח Gemini חינמי באזור ההורים.');
      return;
    }
    if (aiBusy) return;
    const reqText = (quickRequest !== undefined ? quickRequest : aiPrompt).trim();
    if (quickRequest !== undefined) {
      setAiPrompt(quickRequest);
    }
    const controller = new AbortController();
    aiAbortRef.current = controller;
    setAiElapsedSec(0);
    setAiBusy(true);
    setAiError('');
    try {
      const res = await generateAdaptiveAiQuestions({
        apiKey: key,
        child,
        subject: effectiveSubject,
        customRequest: reqText || undefined,
        count: 5,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      playSound('celebrate', soundEnabled);
      setAiPrompt('');
      onStartAiPractice(effectiveSubject, res.titleHe, res.questions);
    } catch (err) {
      if (controller.signal.aborted) return;
      playSound('gentle-try', soundEnabled);
      setAiError(err instanceof Error ? err.message : 'לא הצלחנו ליצור שאלות AI כרגע — נסו שוב.');
    } finally {
      if (aiAbortRef.current === controller) {
        aiAbortRef.current = null;
      }
      setAiBusy(false);
    }
  };

  return (
    <div className={`hub-page ${isKindergarten ? 'kinder-hub' : ''}`}>
      {/* Top Navigation with ALWAYS-CLEAR Switch Child / Main Menu Button */}
      <header className="hub-topbar">
        <div className="hub-user-badge">
          <button
            type="button"
            className="btn btn-outline btn-sm btn-home-switch"
            onClick={onSwitchChild}
            title="חזרה לתפריט הראשי לבחירת ילד"
          >
            <Home size={17} /> {isKindergarten ? 'הַחְלָפַת יֶלֶד' : 'החלפת ילד'}
          </button>
          <div className="hub-avatar-smiley-wrap">
            <ChildAvatar avatarId={child.avatarId} frameId={child.frameId} size={54} alt={child.name} />
            {child.activeSmileyId && (
              <span className="hub-smiley-pin">
                <SmileyBadge smileyId={child.activeSmileyId} size={28} />
              </span>
            )}
          </div>
          <div>
            <div className="hub-greeting">
              {isKindergarten ? `שָׁלוֹם ${child.name}!` : `שלום ${child.name}!`}{' '}
              <span className="rank-pill">{displayRankTitle}</span>
            </div>
            <div className="hub-subline">
              {isKindergarten
                ? `גַּן חוֹבָה · ${syncStatus === 'synced' ? '☁️ שָׁמוּר בֶּעָנָן' : '💾 שָׁמוּר בַּמַּכְשִׁיר'}`
                : `${gradeLabel(child.grade)} · ${syncStatus === 'synced' ? '☁️ שמור בענן' : '💾 שמור במכשיר'}`}
            </div>
          </div>
        </div>

        <div className="hub-stats-nav">
          <button
            type="button"
            className="stat-chip coin-chip"
            onClick={onOpenWorldShop}
            title="חנות הפרסים והעולם שלי"
          >
            🪙 <strong>{child.coins}</strong>
          </button>
          <span className="stat-chip">
            🔥 <strong>{child.streakDays}</strong>
          </span>
          <button type="button" className="btn btn-soft btn-sm" onClick={onOpenWorldShop}>
            <span>{petEmoji}</span> {isKindergarten ? 'הַגָּן וְהַחֲנוּת' : 'העולם והחנות שלי'}
          </button>
          <button
            type="button"
            className="btn btn-soft btn-sm btn-voice-picker"
            onClick={() => setShowVoicePicker(true)}
            title={`בחירת קול קריינות אישי ל${child.name}`}
            aria-label="בחירת קול קריינות שלי"
          >
            <Mic2 size={16} /> {isKindergarten ? 'קוֹל' : 'הקול שלי'}
          </button>
          <button
            type="button"
            className="icon-pill"
            onClick={onToggleSound}
            aria-label="צלילים"
            title={soundEnabled ? 'השתק צלילים' : 'הפעל צלילים'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button type="button" className="icon-pill" onClick={onOpenParent} title="אזור הורים" aria-label="אזור הורים">
            <Lock size={17} />
          </button>
        </div>
      </header>

      <main className="hub-main">
        {/* PARENT SURPRISE GIFT BANNER (When parents send an encouragement note or coin bonus!) */}
        {unseenNote && (
          <section className="parent-gift-banner">
            <div className="gift-banner-icon">
              <Gift size={28} />
            </div>
            <div className="gift-banner-body">
              <div className="gift-banner-from">💌 הפתעה מ{unseenNote.fromLabel}!</div>
              <p className="gift-banner-msg">״{unseenNote.message}״</p>
              {unseenNote.bonusCoins > 0 && (
                <span className="gift-bonus-pill">🪙 +{unseenNote.bonusCoins} מטבעות נוספו לארנק שלך!</span>
              )}
            </div>
            <div className="gift-banner-actions">
              {isKindergarten && (
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  disabled={!soundEnabled}
                  title={soundEnabled ? 'הַשְׁמָעַת הַהוֹדָעָה' : 'הַצְּלִילִים מֻשְׁתָּקִים'}
                  onClick={() => {
                    if (soundEnabled) speakHebrew(`הפתעה מ${unseenNote.fromLabel}! ${unseenNote.message}`);
                  }}
                >
                  {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}{' '}
                  {g(child, 'שְׁמַע', 'שִׁמְעִי')}
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  playSound('celebrate', soundEnabled);
                  onDismissParentNote(unseenNote.id);
                }}
              >
                🎉 איזה כיף! תודה!
              </button>
            </div>
          </section>
        )}

        {/* UPGRADED MULTI-TOPIC DIAGNOSTIC INVITATION (preserves 100% of coins, XP, heroes & world!) */}
        {showReassessmentOffer && (
          <section className="reassessment-offer-banner">
            <div className="reassess-icon">🧭</div>
            <div className="reassess-body">
              <h3>
                {isKindergarten
                  ? `🌟 ${child.name}, יֵשׁ מִשְׂחַק הֶכֵּרוּת חָדָשׁ וְעוֹד יוֹתֵר מְדֻיָּק!`
                  : `🎯 ${child.name}, הכנו לך מבחן מיפוי חדש ומקיף יותר ב${subjectLabel(effectiveSubject)}!`}
              </h3>
              <p>
                {isKindergarten
                  ? effectiveSubject === 'math'
                    ? g(
                        child,
                        `הַמִּשְׂחָק בּוֹדֵק עוֹד מִסְפָּרִים, סְפִירָה וְצוּרוֹת כְּדֵי לְהַתְאִים לְךָ דְּרָגָה מְדֻיֶּקֶת! כָּל הַמַּטְבְּעוֹת (${child.coins} 🪙) וְהַגָּן שֶׁלְּךָ נִשְׁמָרִים בְּ-100%!`,
                        `הַמִּשְׂחָק בּוֹדֵק עוֹד מִסְפָּרִים, סְפִירָה וְצוּרוֹת כְּדֵי לְהַתְאִים לָךְ דְּרָגָה מְדֻיֶּקֶת! כָּל הַמַּטְבְּעוֹת (${child.coins} 🪙) וְהַגָּן שֶׁלָּךְ נִשְׁמָרִים בְּ-100%!`
                      )
                    : g(
                        child,
                        `הַמִּשְׂחָק בּוֹדֵק עוֹד אוֹתִיּוֹת וּמִלִּים כְּדֵי לְהַתְאִים לְךָ דְּרָגָה מְדֻיֶּקֶת! כָּל הַמַּטְבְּעוֹת (${child.coins} 🪙) וְהַגָּן שֶׁלְּךָ נִשְׁמָרִים בְּ-100%!`,
                        `הַמִּשְׂחָק בּוֹדֵק עוֹד אוֹתִיּוֹת וּמִלִּים כְּדֵי לְהַתְאִים לָךְ דְּרָגָה מְדֻיֶּקֶת! כָּל הַמַּטְבְּעוֹת (${child.coins} 🪙) וְהַגָּן שֶׁלָּךְ נִשְׁמָרִים בְּ-100%!`
                      )
                  : g(
                      child,
                      `המבחן החדש (${diagTotal} שאלות) בודק הרבה יותר נושאים כדי להתאים לך במדויק את הרמה. כל המטבעות (${child.coins} 🪙), הנקודות, הגיבורים והמפקדה שלך נשמרים ב-100%!`,
                      `המבחן החדש (${diagTotal} שאלות) בודק הרבה יותר נושאים כדי להתאים לך במדויק את הרמה. כל המטבעות (${child.coins} 🪙), הנקודות, הגיבורות והשמורה שלך נשמרים ב-100%!`
                    )}
              </p>
            </div>
            <div className="reassess-actions">
              {isKindergarten && (
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  disabled={!soundEnabled}
                  title={soundEnabled ? 'הַשְׁמָעַת הַהֶסְבֵּר' : 'הַצְּלִילִים מֻשְׁתָּקִים'}
                  onClick={() => {
                    if (!soundEnabled) return;
                    const areaText =
                      effectiveSubject === 'math' ? 'עוֹד מִסְפָּרִים וְצוּרוֹת' : 'עוֹד אוֹתִיּוֹת וּמִלִּים';
                    speakHebrew(
                      g(
                        child,
                        `שָׁלוֹם ${child.name}! הֵכַנּוּ לְךָ מִשְׂחַק הֶכֵּרוּת חָדָשׁ שֶׁבּוֹדֵק ${areaText}. כָּל הַמַּטְבְּעוֹת וְהַגָּן שֶׁלְּךָ נִשְׁמָרִים! לְחַץ עַל הַכַּפְתּוֹר הַיָּרֹק כְּדֵי לְהַתְחִיל.`,
                        `שָׁלוֹם ${child.name}! הֵכַנּוּ לָךְ מִשְׂחַק הֶכֵּרוּת חָדָשׁ שֶׁבּוֹדֵק ${areaText}. כָּל הַמַּטְבְּעוֹת וְהַגָּן שֶׁלָּךְ נִשְׁמָרִים! לַחֲצִי עַל הַכַּפְתּוֹר הַיָּרֹק כְּדֵי לְהַתְחִיל.`
                      )
                    );
                  }}
                >
                  {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}{' '}
                  {g(child, 'שְׁמַע', 'שִׁמְעִי')}
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onStartReassessment(effectiveSubject)}
              >
                <Compass size={16} />{' '}
                {isKindergarten
                  ? g(child, 'כֵּן, בּוֹא נִבְדֹּק!', 'כֵּן, בּוֹאִי נִבְדֹּק!')
                  : g(child, 'כן, בוא נבדוק את הרמה המדויקת!', 'כן, בואי נבדוק את הרמה המדויקת!')}
              </button>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => onDismissReassessment(effectiveSubject)}
              >
                {isKindergarten ? 'אוּלַי אַחַר כָּךְ' : 'אולי אחר כך'}
              </button>
            </div>
          </section>
        )}

        {/* KINDERGARTEN HUB — Zero-Reading Visual, Illustrated & Audio-First Playroom! */}
        {isKindergarten ? (
          <div className="kinder-playroom">
            {/* Giant Illustrated Subject Switcher + Talking Helper Mascot */}
            <div className="kinder-top-visual-bar">
              <div className="kinder-subject-switch" role="tablist" aria-label={`בחירת מקצוע ל${child.name}`}>
                {childSubjects.map((subId) => {
                  const tabMeta: Record<
                    Subject,
                    { graphic: React.ReactNode; caption: string; speech: string }
                  > = {
                    hebrew: {
                      graphic: <>📖 א ב ג</>,
                      caption: 'קְרִיאָה וּכְתִיבָה',
                      speech: 'אוֹתִיּוֹת וּמִלִּים בְּעִבְרִית!',
                    },
                    math: {
                      graphic: (
                        <>
                          🔢 <span dir="ltr">1 2 3</span>
                        </>
                      ),
                      caption: 'חֶשְׁבּוֹן לַגַּן',
                      speech: g(
                        child,
                        'מִסְפָּרִים וְצוּרוֹת! בּוֹא נִסְפֹּר וּנְשַׂחֵק!',
                        'מִסְפָּרִים וְצוּרוֹת! בּוֹאִי נִסְפֹּר וּנְשַׂחֵק!'
                      ),
                    },
                    geometry: {
                      graphic: <>📐 🔺 ⭕</>,
                      caption: 'גֵּאוֹמֶטְרִיָּה וְצוּרוֹת',
                      speech: g(
                        child,
                        'צוּרוֹת וְגֵאוֹמֶטְרִיָּה! בּוֹא נְגַלֶּה צוּרוֹת!',
                        'צוּרוֹת וְגֵאוֹמֶטְרִיָּה! בּוֹאִי נְגַלֶּה צוּרוֹת!'
                      ),
                    },
                    english: {
                      graphic: (
                        <>
                          🔤 <span dir="ltr">A B C</span>
                        </>
                      ),
                      caption: 'אַנְגְּלִית',
                      speech: g(
                        child,
                        'אַנְגְּלִית בְּכֵיף! בּוֹא נִלְמַד מִלִּים חֲדָשׁוֹת!',
                        'אַנְגְּלִית בְּכֵיף! בּוֹאִי נִלְמַד מִלִּים חֲדָשׁוֹת!'
                      ),
                    },
                  };
                  const meta = tabMeta[subId];
                  return (
                    <button
                      key={subId}
                      type="button"
                      role="tab"
                      aria-selected={effectiveSubject === subId}
                      className={`kinder-sub-btn ${effectiveSubject === subId ? 'active' : ''}`}
                      onClick={() => {
                        if (soundEnabled) speakHebrew(meta.speech);
                        onChangeSubject(subId);
                      }}
                    >
                      <span className="kinder-sub-graphic">{meta.graphic}</span>
                      <small className="kinder-adult-caption">{meta.caption}</small>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="kinder-mascot-guide-btn"
                disabled={!soundEnabled}
                title={soundEnabled ? 'הַשְׁמָעַת הֶסְבֵּר עַל הַמָּסָךְ' : 'הַצְּלִילִים מֻשְׁתָּקִים'}
                onClick={() => {
                  if (!soundEnabled) return;
                  speakHebrew(
                    effectiveSubject === 'math'
                      ? g(
                          child,
                          `שָׁלוֹם ${child.name}! לְחַץ עַל הַכַּפְתּוֹר הַגָּדוֹל הַיָּרֹק כְּדֵי לִסְפֹּר תַּפּוּחִים וּלְגַלּוֹת צוּרוֹת, אוֹ לְחַץ עַל כָּל תְּמוּנָה שֶׁתִּרְצֶה!`,
                          `שָׁלוֹם ${child.name}! לַחֲצִי עַל הַכַּפְתּוֹר הַגָּדוֹל הַיָּרֹק כְּדֵי לִסְפֹּר תַּפּוּחִים וּלְגַלּוֹת צוּרוֹת, אוֹ לַחֲצִי עַל כָּל תְּמוּנָה שֶׁתִּרְצִי!`
                        )
                      : g(
                          child,
                          `שָׁלוֹם ${child.name}! לְחַץ עַל הַכַּפְתּוֹר הַגָּדוֹל הַיָּרֹק עִם הַכּוֹכָב כְּדֵי לְשַׂחֵק! לְמַטָּה יֵשׁ לוּחַ צִיּוּר אוֹתִיּוֹת, מִשְׂחַק תְּמוּנוֹת, וְהַגָּן הַקָּסוּם עִם בּוּעוֹת!`,
                          `שָׁלוֹם ${child.name}! לַחֲצִי עַל הַכַּפְתּוֹר הַגָּדוֹל הַיָּרֹק עִם הַכּוֹכָב כְּדֵי לְשַׂחֵק! לְמַטָּה יֵשׁ לוּחַ צִיּוּר אוֹתִיּוֹת, מִשְׂחַק תְּמוּנוֹת, וְהַגָּן הַקָּסוּם עִם בּוּעוֹת!`
                        )
                  );
                }}
                aria-label="הסבירי לי בקול מה יש במסך"
              >
                <span className="mascot-guide-emoji">{petEmoji}</span>
                <span>
                  {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}{' '}
                  {soundEnabled ? 'הֶסְבֵּר בְּקוֹל!' : 'מֻשְׁתָּק'}
                </span>
              </button>
            </div>

            {/* GIANT ZERO-READING "TAP HERE TO PLAY!" HERO CARD */}
            <section className="hero-card kinder-hero kinder-visual-hero-card">
              <div className="kinder-hero-row">
                <div className="kinder-primary-launch">
                  <button
                    type="button"
                    className="kinder-giant-play-cta"
                    onClick={() => {
                      if (diag.status !== 'completed') {
                        if (soundEnabled) {
                          speakHebrew(
                            g(
                              child,
                              'בּוֹא נַתְחִיל לְשַׂחֵק! אֵיזֶה כֵּיף!',
                              'בּוֹאִי נַתְחִיל לְשַׂחֵק! אֵיזֶה כֵּיף!'
                            )
                          );
                        }
                        onStartDiagnostic();
                      } else {
                        if (soundEnabled) speakHebrew('יוֹצְאִים לְהַרְפַּתְקָה הַבָּאָה!');
                        onStartJourneyTopic(journeyTopicIds[0]);
                      }
                    }}
                  >
                    <span className="kinder-play-circle">
                      <Play size={38} fill="currentColor" />
                    </span>
                    <span className="kinder-cta-visual-stack">
                      <span className="kinder-cta-icons">
                        {effectiveSubject === 'math' ? '🍎 🔷 ⭐' : '🌟 א ב 📖'}
                      </span>
                      <strong>
                        {diag.status !== 'completed'
                          ? g(child, 'שַׂחֵק עַכְשָׁו!', 'שַׂחֲקִי עַכְשָׁו!')
                          : 'הַמִּשְׂחָק הַבָּא שֶׁלִּי!'}
                      </strong>
                      <small className="kinder-adult-hint">
                        {diag.status !== 'completed'
                          ? '(לְהוֹרִים: מִשְׂחַק הֶכֵּרוּת קָצָר עִם קוֹל וּתְמוּנוֹת)'
                          : `(לְהוֹרִים: הֶמְשֵׁךְ הַמַּסְלוּל הַמֻּתְאָם לְ${child.name})`}
                      </small>
                    </span>
                    <span className="kinder-bouncing-hand" aria-hidden="true">
                      👆
                    </span>
                  </button>
                </div>

                {/* Visual Star Progress Gauge (No reading needed — fill the stars!) */}
                <div className="kinder-goal-bubble">
                  <div
                    className="kinder-stars-visual-row"
                    aria-label={`${todayDone} מתוך ${dailyGoal} כוכבים`}
                  >
                    {Array.from({ length: Math.min(6, Math.max(3, dailyGoal)) }).map((_, idx) => {
                      const totalPips = Math.min(6, Math.max(3, dailyGoal));
                      const filled = idx < Math.round((todayDone / dailyGoal) * totalPips);
                      return (
                        <span key={idx} className={`kinder-pip-star ${filled ? 'lit' : ''}`}>
                          {filled ? '⭐' : '☆'}
                        </span>
                      );
                    })}
                  </div>
                  <div className="kinder-goal-num">
                    ⭐ {todayDone}/{dailyGoal}
                  </div>
                  <small className="kinder-adult-caption">כּוֹכָבִים הַיּוֹם</small>
                </div>
              </div>
            </section>

            {/* 4 GIANT PICTURE-FIRST ACTIVITY CARDS (Every card has a corner 🔊 audio preview button!) */}
            <section className="kinder-picture-grid">
              <div
                className="kinder-pic-card pic-write"
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (soundEnabled) {
                    speakHebrew(
                      g(
                        child,
                        'לוּחַ כְּתִיבָה וְאוֹתִיּוֹת! בּוֹא נְצַיֵּר אוֹתִיּוֹת בְּצִבְעֵי קֶשֶׁת!',
                        'לוּחַ כְּתִיבָה וְאוֹתִיּוֹת! בּוֹאִי נְצַיֵּר אוֹתִיּוֹת בְּצִבְעֵי קֶשֶׁת!'
                      )
                    );
                  }
                  onOpenQuickGames('writing');
                }}
                onKeyDown={(e) => e.key === 'Enter' && onOpenQuickGames('writing')}
              >
                <button
                  type="button"
                  className="kinder-corner-speak"
                  disabled={!soundEnabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (soundEnabled) speakHebrew('כָּאן מְצַיְּרִים וְכוֹתְבִים אוֹתִיּוֹת בְּצִבְעֵי קֶשֶׁת!');
                  }}
                  aria-label="השמעת הסבר על לוח הכתיבה"
                >
                  {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                <div className="kinder-pic-scene">
                  <span className="kinder-big-glyph">✍️</span>
                  <span className="kinder-mini-visual-badge">א ב ג</span>
                </div>
                <h3>צִיּוּר אוֹתִיּוֹת</h3>
                <small className="kinder-adult-caption">כְּתִיבַת א׳–ת׳ וּמִלִּים אֲהוּבוֹת</small>
                <span className="kinder-go-pill">
                  <PenTool size={15} /> ▶️
                </span>
              </div>

              <div
                className="kinder-pic-card pic-match"
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (soundEnabled) {
                    speakHebrew(
                      g(
                        child,
                        'מִשְׂחַק תְּמוּנוֹת וּמִלִּים! בּוֹא נַתְאִים כָּל תְּמוּנָה לַמִּלָּה שֶׁלָּהּ!',
                        'מִשְׂחַק תְּמוּנוֹת וּמִלִּים! בּוֹאִי נַתְאִים כָּל תְּמוּנָה לַמִּלָּה שֶׁלָּהּ!'
                      )
                    );
                  }
                  onOpenQuickGames('match');
                }}
                onKeyDown={(e) => e.key === 'Enter' && onOpenQuickGames('match')}
              >
                <button
                  type="button"
                  className="kinder-corner-speak"
                  disabled={!soundEnabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (soundEnabled) speakHebrew('מִשְׂחַק הַתְאָמָה שֶׁל תְּמוּנוֹת וּמִלִּים שְׂמֵחוֹת!');
                  }}
                  aria-label="השמעת הסבר על משחק התמונות"
                >
                  {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                <div className="kinder-pic-scene">
                  <span className="kinder-big-glyph">🐶</span>
                  <span className="kinder-mini-visual-badge">↔️ 🏠</span>
                </div>
                <h3>תְּמוּנוֹת וּמִלִּים</h3>
                <small className="kinder-adult-caption">הַתְאָמַת תְּמוּנוֹת לְמִלִּים עִם קוֹל</small>
                <span className="kinder-go-pill">
                  <Gamepad2 size={15} /> ▶️
                </span>
              </div>

              <div
                className="kinder-pic-card pic-garden"
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (soundEnabled) {
                    speakHebrew(
                      g(
                        child,
                        `הַגָּן הַקָּסוּם שֶׁל ${child.name}! בּוֹא נְפַצֵּץ בּוּעוֹת קֶסֶם וּנְשַׂחֵק עִם הַפַּרְפַּר!`,
                        `הַגָּן הַקָּסוּם שֶׁל ${child.name}! בּוֹאִי נְפַצֵּץ בּוּעוֹת קֶסֶם וּנְשַׂחֵק עִם הַפַּרְפַּר!`
                      )
                    );
                  }
                  onOpenWorldShop();
                }}
                onKeyDown={(e) => e.key === 'Enter' && onOpenWorldShop()}
              >
                <button
                  type="button"
                  className="kinder-corner-speak"
                  disabled={!soundEnabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (soundEnabled) speakHebrew('הַגָּן הַקָּסוּם עִם הַפַּרְפַּר, בּוּעוֹת הַקֶּסֶם וְהַחֲנוּת!');
                  }}
                  aria-label="השמעת הסבר על הגן הקסום"
                >
                  {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                <div className="kinder-pic-garden-thumb">
                  <img src="./assets/world-kinder-meadow.jpg" alt={`הגן הקסום של ${child.name}`} />
                  <span className="kinder-thumb-badge">{petEmoji} 🫧</span>
                </div>
                <h3>הַגָּן וְהַבּוּעוֹת</h3>
                <small className="kinder-adult-caption">🪙 {child.coins} מַטְבְּעוֹת · בּוּעוֹת וּפַרְפַּר</small>
                <span className="kinder-go-pill">
                  <Award size={15} /> ▶️
                </span>
              </div>

              <div
                className="kinder-pic-card pic-surprise"
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (soundEnabled) speakHebrew('הַפְתָּעַת הַיּוֹם! חָמֵשׁ שְׁאֵלוֹת כֵּיפִיּוֹת עִם מַטְבְּעוֹת כְּפוּלִים!');
                  onStartDailyChallenge();
                }}
                onKeyDown={(e) => e.key === 'Enter' && onStartDailyChallenge()}
              >
                <button
                  type="button"
                  className="kinder-corner-speak"
                  disabled={!soundEnabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (soundEnabled) speakHebrew('מַתָּנַת הַיּוֹם! מִשְׂחָק קָצָר שֶׁנּוֹתֵן הֲמוֹן מַטְבְּעוֹת!');
                  }}
                  aria-label="השמעת הסבר על הפתעת היום"
                >
                  {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                <div className="kinder-pic-scene">
                  <span className="kinder-big-glyph">🎁</span>
                  <span className="kinder-mini-visual-badge">×2 🪙</span>
                </div>
                <h3>הַפְתָּעַת הַיּוֹם</h3>
                <small className="kinder-adult-caption">
                  {challengeAlreadyDone
                    ? g(child, 'שַׂחֵק עוֹד הַפְתָּעָה!', 'שַׂחֲקִי עוֹד הַפְתָּעָה!')
                    : 'אֶתְגָּר יוֹמִי בְּמַטְבְּעוֹת כְּפוּלִים'}
                </small>
                <span className="kinder-go-pill">
                  <Zap size={15} /> ▶️
                </span>
              </div>
            </section>

            {/* AUDIO-FIRST DAILY RIDDLE (With 🔊 Speaker on EVERY Answer Option!) */}
            <section className="card-panel daily-riddle-card kinder-riddle-card">
              <div className="riddle-head">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!soundEnabled}
                  title={soundEnabled ? 'הַשְׁמָעַת הַחִידָה' : 'הַצְּלִילִים מֻשְׁתָּקִים'}
                  onClick={() => {
                    if (soundEnabled) {
                      speakHebrew(
                        `${riddle.audioHe || riddle.question} הָאֶפְשָׁרֻיּוֹת הֵן: ${riddle.options.join(', ')}`
                      );
                    }
                  }}
                >
                  {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />} {riddle.emoji}{' '}
                  {soundEnabled ? g(child, 'שְׁמַע אֶת הַחִידָה! 🔊', 'שִׁמְעִי אֶת הַחִידָה! 🔊') : 'מֻשְׁתָּק'}
                </button>
                <span className="riddle-cat-pill">
                  {riddle.emoji} חִידַת הַיּוֹם · +{riddle.coins} 🪙
                </span>
              </div>
              <h3 className="kinder-riddle-text">{riddle.question}</h3>
              {riddleAlreadyDone ? (
                <div className="done-chip">
                  🌟 כָּל הַכָּבוֹד! {g(child, 'פָּתַרְתָּ', 'פָּתַרְתְּ')} אֶת חִידַת הַיּוֹם (+{riddle.coins} 🪙)!
                </div>
              ) : (
                <div className="riddle-options-row kinder-riddle-opts">
                  {riddle.options.map((opt, i) => (
                    <div key={opt} className="kinder-riddle-opt-wrap">
                      <button
                        type="button"
                        className={`riddle-opt-btn ${
                          riddleChoice === i ? (i === riddle.correctIndex ? 'correct' : 'wrong') : ''
                        }`}
                        onClick={() => handleRiddleAnswer(i)}
                      >
                        {opt}
                      </button>
                      <button
                        type="button"
                        className="kinder-opt-speak-btn"
                        disabled={!soundEnabled}
                        onClick={() => {
                          if (soundEnabled) speakHebrew(opt, false);
                        }}
                        title={soundEnabled ? 'הַשְׁמָעַת הָאֶפְשָׁרוּת' : 'הַצְּלִילִים מֻשְׁתָּקִים'}
                        aria-label={`הקרא ${opt}`}
                      >
                        {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* PICTURE-FIRST JOURNEY MAP */}
            <section className="journey-section">
              <div className="section-intro-row">
                <div>
                  <h2>
                    {effectiveSubject === 'math'
                      ? '🔢 מִשְׂחֲקֵי מִסְפָּרִים וְצוּרוֹת'
                      : `🗺️ הַשְּׁלָבִים שֶׁל ${child.name}`}
                  </h2>
                  <p className="kinder-adult-caption">
                    {g(
                      child,
                      'לְחַץ עַל 🔊 לִשְׁמֹעַ, וְעַל ▶️ כְּדֵי לְשַׂחֵק!',
                      'לַחֲצִי עַל 🔊 לִשְׁמֹעַ, וְעַל ▶️ כְּדֵי לְשַׂחֵק!'
                    )}
                  </p>
                </div>
                {diag.status === 'completed' && (
                  <button type="button" className="btn btn-soft btn-sm" onClick={onStartDiagnostic}>
                    🔄 מִשְׂחַק הֶכֵּרוּת מֵחָדָשׁ
                  </button>
                )}
              </div>

              <div className="journey-path-grid kinder-visual-grid">
                {journeyTopicIds.map((tid, idx) => {
                  const topic = getTopicById(tid);
                  if (!topic) return null;
                  const m = masteryMap[tid];
                  const stars = m?.stars || 0;
                  const needsReinforcement = Boolean(m?.needsReinforcement);
                  const isCompleted = stars >= 2 && !needsReinforcement;
                  return (
                    <div
                      key={tid}
                      className={`journey-stage-card kinder-stage-card ${isCompleted ? 'completed' : ''} ${
                        idx === 0 && !isCompleted ? 'recommended' : ''
                      }`}
                    >
                      <div className="stage-top">
                        <span className="stage-num-badge">{idx + 1}</span>
                        {needsReinforcement && (
                          <span className="reinforce-pill">
                            🔄 {g(child, 'חֲזוֹר לְרַעֲנוּן', 'חִזְרִי לְרַעֲנוּן')}
                          </span>
                        )}
                        <button
                          type="button"
                          className="kinder-corner-speak inline"
                          disabled={!soundEnabled}
                          onClick={() => {
                            if (soundEnabled) speakHebrew(`${topic.title}. ${topic.shortDesc}`);
                          }}
                          title={soundEnabled ? 'הַשְׁמָעַת הֶסְבֵּר עַל הַשָּׁלָב' : 'הַצְּלִילִים מֻשְׁתָּקִים'}
                          aria-label={`הקרא ${topic.title}`}
                        >
                          {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
                        </button>
                      </div>
                      <div className="kinder-stage-emoji big">{topic.icon}</div>
                      <h3>{topic.title}</h3>
                      <small className="kinder-adult-caption">{topic.shortDesc}</small>

                      <div className="stars-row">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            size={24}
                            fill={s <= stars ? 'var(--star-gold)' : 'none'}
                            color={s <= stars ? 'var(--star-gold)' : 'var(--border-soft)'}
                          />
                        ))}
                      </div>

                      <div className="stage-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-lg kinder-stage-play"
                          onClick={() => {
                            if (soundEnabled) {
                              speakHebrew(
                                g(
                                  child,
                                  `בּוֹא נְשַׂחֵק ${topic.title}!`,
                                  `בּוֹאִי נְשַׂחֵק ${topic.title}!`
                                )
                              );
                            }
                            onStartJourneyTopic(tid);
                          }}
                        >
                          <Play size={22} fill="currentColor" /> {g(child, 'שַׂחֵק!', 'שַׂחֲקִי!')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : !subjectChosen ? (
          /* ================================================================ */
          /* STAGE 1: CLEAN SUBJECT CHOOSER LANDING (ONLY 3 BIG SUBJECTS ->   */
          /*          DAILY GENERAL KNOWLEDGE RIDDLE -> BIG WORLD/SHOP CARD!) */
          /* ================================================================ */
          <div className="subject-landing-stage">
            <section className="subject-chooser-hero">
              <div className="subject-chooser-head">
                <h1>באיזה מקצוע נלמד היום, {child.name}?</h1>
                <p className="muted-note">
                  {g(
                    child,
                    'בחר מקצוע כדי להיכנס לשיעורים המונפשים, לאבחון ולתרגולים שלך!',
                    'בחרי מקצוע כדי להיכנס לשיעורים המונפשים, לאבחון ולתרגולים שלך!'
                  )}
                </p>
              </div>

              <div className="subject-chooser-grid">
                {childSubjects.map((subId) => {
                  const SUBJECT_CARDS: Record<
                    Subject,
                    { id: Subject; title: string; subtitle: string; emoji: string; cls: string }
                  > = {
                    hebrew: {
                      id: 'hebrew',
                      title: 'קריאה וכתיבה',
                      subtitle: 'אותיות, ניקוד, קריאת מילים, הבנת משפטים וכתיבה',
                      emoji: '📖',
                      cls: 'subj-card-hebrew',
                    },
                    math: {
                      id: 'math',
                      title: 'חשבון',
                      subtitle:
                        child.grade <= 1
                          ? 'ספירה, חיבור, חיסור, השוואת כמויות וצורות (גן–ב׳)'
                          : 'מספרים, שברים, עשרוניים, אחוזים, בעיות ואלגברה (ג׳–ז׳)',
                      emoji: '🔢',
                      cls: 'subj-card-math',
                    },
                    geometry: {
                      id: 'geometry',
                      title: 'גאומטריה',
                      subtitle: 'זוויות, מצולעים, שטחים, היקפים, מעגל וגופים (ג׳–ז׳)',
                      emoji: '📐',
                      cls: 'subj-card-geo',
                    },
                    english: {
                      id: 'english',
                      title: 'אנגלית (English)',
                      subtitle: 'אוצר מילים, זמנים, הבנת הנקרא, הקראה ודיבור (ג׳–ז׳)',
                      emoji: '🔤',
                      cls: 'subj-card-eng',
                    },
                  };
                  const sub = SUBJECT_CARDS[subId];
                  const subDiag = child.diagnostics[sub.id];
                  const subTopics = getTopicsBySubject(sub.id).filter((t) =>
                    sub.id === 'math' && child.grade > 1 ? t.grade >= 2 : true
                  );
                  const totalStars = subTopics.reduce((acc, t) => acc + (child.mastery[t.id]?.stars || 0), 0);
                  const hasSaved =
                    child.savedPractice?.subject === sub.id || child.savedLesson?.subject === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      className={`subject-big-card ${sub.cls}`}
                      onClick={() => {
                        playSound('click', soundEnabled);
                        setGradeFilter('all');
                        onChangeSubject(sub.id);
                      }}
                    >
                      <div className="subject-big-top">
                        <span className="subject-big-emoji">{sub.emoji}</span>
                        {hasSaved ? (
                          <span className="subject-saved-pill">
                            ▶️ {g(child, 'המשך שמור', 'המשיכי מהמקום השמור')}
                          </span>
                        ) : (
                          <span className="subject-stars-pill">⭐ {totalStars}</span>
                        )}
                      </div>
                      <h2>{sub.title}</h2>
                      <p>{sub.subtitle}</p>
                      <div className="subject-big-foot">
                        <span className="subject-status-chip">
                          {subDiag?.status === 'completed'
                            ? `🎯 ${gradeEstimateDescription(subDiag.currentEstGrade, child.grade, sub.id, child)}`
                            : '🧭 אבחון היכרות + שיעורים'}
                        </span>
                        <span className="subject-enter-arrow">כניסה ←</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* RESUME SAVED PRACTICE / LESSON BANNER (if child paused mid-way!) */}
            {(child.savedPractice || (child.savedLesson && savedLessonTopic)) && (
              <section className="card-panel resume-saved-banner">
                <div className="resume-saved-info">
                  <strong>💾 שמרת התקדמות — אפשר להמשיך בדיוק מאיפה שעצרת!</strong>
                  <span>
                    {child.savedPractice
                      ? `תרגול ב${subjectLabel(child.savedPractice.subject)}: ${child.savedPractice.title} (שאלה ${child.savedPractice.stepIndex + 1} מתוך ${child.savedPractice.questions.length})`
                      : `שיעור מודרך: ${savedLessonTopic?.title}`}
                  </span>
                </div>
                <div className="chip-row">
                  {child.savedPractice && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={onResumeSavedPractice}>
                      <Play size={15} /> {g(child, 'המשך תרגול שמור', 'המשיכי תרגול שמור')}
                    </button>
                  )}
                  {child.savedLesson && savedLessonTopic && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setLessonModal({
                          open: true,
                          topic: savedLessonTopic,
                          step: child.savedLesson!.step,
                          ruleIdx: child.savedLesson!.ruleIdx,
                        })
                      }
                    >
                      <GraduationCap size={15} /> {g(child, 'המשך שיעור שמור', 'המשיכי שיעור שמור')}
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* DAILY GENERAL KNOWLEDGE RIDDLE (Above World & Shop!) */}
            <section className="card-panel daily-riddle-card landing-riddle-card">
              <div className="riddle-head">
                <span className="riddle-cat-pill">
                  <ScrollText size={14} /> {riddle.emoji} חידת היום בידע כללי · {riddle.category}
                </span>
                <span className="coin-mini-tag">+{riddle.coins} 🪙</span>
              </div>
              <h3>{riddle.question}</h3>
              {riddleAlreadyDone ? (
                <div className="riddle-done-box">
                  <strong>✅ פתרת את חידת היום!</strong>
                  <span>{riddle.explanation}</span>
                </div>
              ) : (
                <div className="riddle-options-row">
                  {riddle.options.map((opt, i) => (
                    <button
                      key={opt}
                      type="button"
                      className={`riddle-opt-btn ${
                        riddleChoice === i ? (i === riddle.correctIndex ? 'correct' : 'wrong') : ''
                      }`}
                      onClick={() => handleRiddleAnswer(i)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* BIG PROMINENT WORLD, 60-SEC BONUS GAME & SHOP CARD (Below Riddle!) */}
            <section className={`world-landing-banner ${dailyGoalReached ? 'game-ready' : ''}`}>
              <div className="world-landing-content">
                <div className="world-landing-badges">
                  <span className="world-landing-pill">
                    {petEmoji} {child.pet?.name || 'החבר המלווה'}{' '}
                    {petStage ? `· ${petStage.current.label}` : ''}
                  </span>
                  <span className="world-landing-pill coins">🪙 {child.coins} מטבעות בחנות</span>
                </div>
                <h2>🌍 העולם האישי, משחק הבונוס והחנות שלי!</h2>
                <p>
                  {dailyGoalReached
                    ? g(
                        child,
                        '🎉 כל הכבוד! השלמת את היעד היומי שלך — משחק הבונוס של 60 שניות פתוח עכשיו לשחק, לצבור שיאים ולשדרג ציוד וגיבורים!',
                        '🎉 כל הכבוד! השלמת את היעד היומי שלך — משחק הבונוס של 60 שניות פתוח עכשיו לשחק, לצבור שיאים ולשדרג ציוד וגיבורות!'
                      )
                    : g(
                        child,
                        `🎯 היעד היומי שלך: ${todayDone} מתוך ${dailyGoal} תרגילים (${goalPct}%). השלם עוד ${remainingForGame} תרגילים כדי לפתוח את משחק הבונוס של 60 שניות — או היכנס לחנות הגיבורים והשדרוגים!`,
                        `🎯 היעד היומי שלך: ${todayDone} מתוך ${dailyGoal} תרגילים (${goalPct}%). השלימי עוד ${remainingForGame} תרגילים כדי לפתוח את משחק הבונוס של 60 שניות — או היכנסי לחנות הגיבורות והשדרוגים!`
                      )}
                </p>
                <div className="world-landing-goal-bar">
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${goalPct}%` }} />
                  </div>
                  <span className="world-landing-goal-label">
                    {dailyGoalReached ? '🔓 המשחק פתוח!' : `🔒 עוד ${remainingForGame} תרגילים למשחק`}
                  </span>
                </div>
              </div>
              <div className="world-landing-cta">
                <button type="button" className="btn btn-light btn-lg world-enter-big-btn" onClick={onOpenWorldShop}>
                  <Gamepad2 size={22} />
                  <span>כניסה לעולם והחנות שלי ←</span>
                </button>
              </div>
            </section>
          </div>
        ) : (
          /* ================================================================ */
          /* STAGE 2: INSIDE CHOSEN SUBJECT — BIG TOP BANNER FOR OTHER        */
          /*          SUBJECTS + ALL LEARNING, DIAGNOSTIC & PRACTICE TOOLS!   */
          /* ================================================================ */
          <>
            {/* BIG PROMINENT TOP BANNER FOR SWITCHING TO OTHER SUBJECTS */}
            <section className="other-subjects-banner" aria-label="מעבר מהיר למקצועות אחרים">
              <div className="active-subject-strip">
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={onBackToSubjectChooser}
                >
                  ← כל המקצועות
                </button>
                <div className="active-subject-title">
                  <span>
                    {effectiveSubject === 'hebrew'
                      ? '📖'
                      : effectiveSubject === 'math'
                        ? '🔢'
                        : effectiveSubject === 'geometry'
                          ? '📐'
                          : '🔤'}
                  </span>
                  <strong>{subjectLabel(effectiveSubject)}</strong>
                </div>
              </div>

              <div className="other-subjects-switch-group">
                <span className="other-subjects-label">מעבר מהיר למקצוע אחר:</span>
                <div className="other-subjects-btns">
                  {childSubjects
                    .filter((s) => s !== effectiveSubject)
                    .map((otherSub) => (
                      <button
                        key={otherSub}
                        type="button"
                        className={`other-subject-pill other-${otherSub}`}
                        onClick={() => {
                          playSound('click', soundEnabled);
                          onChangeSubject(otherSub);
                          setGradeFilter('all');
                        }}
                      >
                        {otherSub === 'hebrew' ? (
                          <BookOpen size={18} />
                        ) : otherSub === 'math' ? (
                          <Calculator size={18} />
                        ) : otherSub === 'geometry' ? (
                          <Shapes size={18} />
                        ) : (
                          <Languages size={18} />
                        )}
                        <span>
                          {otherSub === 'hebrew'
                            ? 'קריאה וכתיבה'
                            : otherSub === 'math'
                              ? 'חשבון'
                              : otherSub === 'geometry'
                                ? 'גאומטריה'
                                : 'אנגלית (English)'}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </section>

            {/* Daily Goal Strip */}
            <section className="daily-goal-card">
              <div className="daily-goal-top">
                <span>
                  🎯 יעד יומי: {todayDone} / {dailyGoal} תרגילים{' '}
                  {dailyGoalReached ? '· 🔓 משחק ה-60 שניות פתוח!' : `· עוד ${remainingForGame} לפתיחת המשחק!`}
                </span>
                <strong>{goalPct}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${goalPct}%` }} />
              </div>
            </section>

            {/* Resume saved practice/lesson for THIS subject if present */}
            {((child.savedPractice && child.savedPractice.subject === effectiveSubject) ||
              (child.savedLesson && child.savedLesson.subject === effectiveSubject && savedLessonTopic)) && (
              <section className="card-panel resume-saved-banner">
                <div className="resume-saved-info">
                  <strong>
                    💾 {g(child, 'המשך', 'המשיכי')} מאיפה שעצרת ב{subjectLabel(effectiveSubject)}!
                  </strong>
                  <span>
                    {child.savedPractice && child.savedPractice.subject === effectiveSubject
                      ? `${child.savedPractice.title} (שאלה ${child.savedPractice.stepIndex + 1} מתוך ${child.savedPractice.questions.length})`
                      : `שיעור מודרך: ${savedLessonTopic?.title}`}
                  </span>
                </div>
                <div className="chip-row">
                  {child.savedPractice && child.savedPractice.subject === effectiveSubject && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={onResumeSavedPractice}>
                      <Play size={15} /> {g(child, 'המשך תרגול', 'המשיכי תרגול')}
                    </button>
                  )}
                  {child.savedLesson && child.savedLesson.subject === effectiveSubject && savedLessonTopic && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setLessonModal({
                          open: true,
                          topic: savedLessonTopic,
                          step: child.savedLesson!.step,
                          ruleIdx: child.savedLesson!.ruleIdx,
                        })
                      }
                    >
                      <GraduationCap size={15} /> {g(child, 'המשך שיעור', 'המשיכי שיעור')}
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Adaptive Diagnostic Hero Card */}
            {diag.status !== 'completed' ? (
              <section className="hero-card diagnostic-cta">
                <div className="hero-content">
                  <div className="hero-badge">
                    <Compass size={16} /> אבחון היכרות קצר וחכם
                  </div>
                  <h2>
                    {diag.status === 'in-progress'
                      ? `נמשיך את אבחון ההיכרות ב${subjectLabel(effectiveSubject)}!`
                      : g(
                          child,
                          `מוכן לגלות את הרמה האמיתית שלך ב${subjectLabel(effectiveSubject)}?`,
                          `מוכנה לגלות את הרמה האמיתית שלך ב${subjectLabel(effectiveSubject)}?`
                        )}
                  </h2>
                  <p>
                    {diag.status === 'in-progress'
                      ? `ענית כבר על ${(diag.answers || []).length} מתוך ${diagTotal} שאלות — אפשר להמשיך בדיוק מאיפה שעצרנו.`
                      : g(
                          child,
                          `מבחן מיפוי מקיף וידידותי (${diagTotal} שאלות) שבודק מגוון רחב של נושאים — ידע קודם וגם אתגרים מתקדמים. תמיד אפשר ללחוץ "לא יודע" בלי לחץ!`,
                          `מבחן מיפוי מקיף וידידותי (${diagTotal} שאלות) שבודק מגוון רחב של נושאים — ידע קודם וגם אתגרים מתקדמים. תמיד אפשר ללחוץ "לא יודעת" בלי לחץ!`
                        )}
                  </p>
                  <div className="hero-actions">
                    <button type="button" className="btn btn-light btn-lg" onClick={onStartDiagnostic}>
                      <Play size={18} />
                      {diag.status === 'in-progress'
                        ? g(child, 'המשך מבחן מיפוי', 'המשיכי מבחן מיפוי')
                        : g(child, `התחל מבחן מיפוי (${diagTotal} שאלות)`, `התחילי מבחן מיפוי (${diagTotal} שאלות)`)}
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <section className="diag-summary-strip">
                <div className="diag-summary-info">
                  <div className="diag-summary-title">
                    <Sparkles size={18} /> המסלול האישי שלך ב{subjectLabel(effectiveSubject)} מותאם!
                  </div>
                  <div className="diag-summary-detail">
                    רמה מאובחנת:{' '}
                    <strong>{gradeEstimateDescription(diag.currentEstGrade, child.grade, effectiveSubject, child)}</strong>
                    {(diag.strengths || []).length > 0 && (
                      <span> · חוזקות: {(diag.strengths || []).slice(0, 2).join(', ')}</span>
                    )}
                  </div>
                </div>
                <button type="button" className="btn btn-soft btn-sm" onClick={() => onStartReassessment(effectiveSubject)}>
                  אבחון מחדש
                </button>
              </section>
            )}

            {/* DAILY CHALLENGE CARD */}
            <section className="card-panel daily-challenge-card">
              <div className="riddle-cat-pill accent">
                <Zap size={15} /> אתגר היום · ×2 מטבעות (מתחדש כל יום!)
              </div>
              <h3>
                {allJourneyMastered
                  ? g(
                      child,
                      '🏆 מסלול אלופים — משימות אתגר והעשרה אינסופיות!',
                      '🏆 מסלול אלופות — משימות אתגר והעשרה אינסופיות!'
                    )
                  : `משימת בונוס יומית ב${subjectLabel(effectiveSubject)} (5 שאלות)`}
              </h3>
              <p className="muted-note">
                {challengeAlreadyDone
                  ? g(
                      child,
                      'אלוף! השלמת את אתגר היום — אפשר להמשיך למשימות בונוס נוספות בכל רגע!',
                      'אלופה! השלמת את אתגר היום — אפשר להמשיך למשימות בונוס נוספות בכל רגע!'
                    )
                  : 'שאלות מגוונות שמחזקות את הידע שלך, מזכות במטבעות כפולים ומצמיחות את החבר שלך בעולם האישי!'}
              </p>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={onStartDailyChallenge}>
                  <Zap size={16} />{' '}
                  {challengeAlreadyDone
                    ? 'עוד סבב אתגר!'
                    : g(child, 'צא לאתגר היום (×2 🪙)', 'צאי לאתגר היום (×2 🪙)')}
                </button>
              </div>
            </section>

            {/* AI ADAPTIVE PERSONALIZED PRACTICE STUDIO */}
            <section className={`card-panel ai-practice-card ${geminiApiKey?.trim() ? 'is-ready' : 'is-unconfigured'}`}>
              <div className="ai-practice-head">
                <span className="riddle-cat-pill ai-pill">
                  <Sparkles size={14} /> ✨ תרגול חכם בהתאמה אישית (Gemini AI)
                </span>
                {geminiApiKey?.trim() ? (
                  <span className="ai-ready-dot">🟢 מחובר ומוכן!</span>
                ) : (
                  <button type="button" className="btn btn-soft btn-xs" onClick={onOpenParent}>
                    ⚙️ חיבור באזור הורים
                  </button>
                )}
              </div>
              <h3>
                {g(
                  child,
                  `צור לך תרגילים חדשים ומקוריים ב${subjectLabel(effectiveSubject)}!`,
                  `צרי לך תרגילים חדשים ומקוריים ב${subjectLabel(effectiveSubject)}!`
                )}
              </h3>
              <p className="muted-note" style={{ margin: '0 0 10px' }}>
                {geminiApiKey?.trim()
                  ? g(
                      child,
                      'ה-AI מכיר את הרמה שלך ואת הנושאים לחיזוק — אפשר לבקש נושא או תחביב שאוהבים, או ללחוץ מיד כדי ליצור 5 שאלות מותאמות אישית!',
                      'ה-AI מכיר את הרמה שלך ואת הנושאים לחיזוק — אפשר לבקש נושא או תחביב שאוהבות, או ללחוץ מיד כדי ליצור 5 שאלות מותאמות אישית!'
                    )
                  : 'כשמחברים מפתח Gemini AI חינמי באזור ההורים (לשונית ✨ בינה מלאכותית), אפשר ליצור כאן אינסוף שאלות חדשות ומותאמות במדויק!'}
              </p>

              {geminiApiKey?.trim() && (
                <>
                  <form
                    className="ai-prompt-row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleGenerateAiPractice();
                    }}
                  >
                    <input
                      type="text"
                      enterKeyHint="go"
                      autoComplete="off"
                      className="text-input"
                      placeholder={
                        effectiveSubject === 'hebrew'
                          ? 'אופציונלי: למשל ״קריאת מילים עם ניקוד״ או ״הבנת משפטים קצרים״...'
                          : effectiveSubject === 'english'
                            ? 'אופציונלי: למשל ״אוצר מילים על טבע וטיולים״ או ״Past Simple״...'
                            : effectiveSubject === 'geometry'
                              ? 'אופציונלי: למשל ״זוויות במשולש״ או ״שטח והיקף של גינה״...'
                              : 'אופציונלי: למשל ״שברים עם פיצה״, ״אחוזים בחנות״ או ״בעיות מילוליות״...'
                      }
                      value={aiPrompt}
                      onChange={(e) => {
                        setAiPrompt(e.target.value);
                        if (aiError) setAiError('');
                      }}
                      onFocus={(e) => {
                        const target = e.currentTarget;
                        if (focusScrollTimerRef.current !== null) {
                          window.clearTimeout(focusScrollTimerRef.current);
                        }
                        focusScrollTimerRef.current = window.setTimeout(() => {
                          focusScrollTimerRef.current = null;
                          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 220);
                      }}
                      readOnly={aiBusy}
                    />
                    <button type="submit" className="btn btn-primary btn-sm" disabled={aiBusy}>
                      {aiBusy ? <RefreshCw size={15} className="spin" /> : <Sparkles size={15} />}{' '}
                      {aiBusy
                        ? `יוצר שאלות... (${aiElapsedSec || 1} שנ׳)`
                        : aiPrompt.trim()
                          ? g(child, '✨ צור לפי הבקשה!', '✨ צרי לפי הבקשה!')
                          : g(
                              child,
                              '✨ צור 5 שאלות מותאמות לרמה שלי!',
                              '✨ צרי 5 שאלות מותאמות לרמה שלי!'
                            )}
                    </button>
                  </form>

                  {aiBusy && (
                    <div className="ai-loading-banner" role="status" aria-live="polite">
                      <span className="ai-loading-text">
                        <RefreshCw size={16} className="spin" />
                        מכין 5 שאלות מותאמות אישית עם Gemini AI... ({aiElapsedSec || 1} שנ׳)
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={handleCancelAiPractice}
                      >
                        <X size={14} /> ביטול
                      </button>
                    </div>
                  )}

                  {aiError && (
                    <div className="ai-error-box" role="alert">
                      <span>⚠️ {aiError}</span>
                      <div className="chip-row">
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => void handleGenerateAiPractice()}
                        >
                          <RefreshCw size={14} /> {g(child, 'נסה שוב עם AI', 'נסי שוב עם AI')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          onClick={handleFallbackInstantPractice}
                        >
                          <Zap size={14} />{' '}
                          {g(
                            child,
                            'התחל מיד תרגול מותאם (מנוע מובנה)',
                            'התחילי מיד תרגול מותאם (מנוע מובנה)'
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="ai-quick-ideas">
                    {(effectiveSubject === 'hebrew'
                      ? ['קריאת מילים בניקוד', 'חרוזים וצלילים', 'הבנת משפטים קצרים']
                      : effectiveSubject === 'english'
                        ? ['מילים שימושיות ליום-יום', 'השלמת משפטים בזמנים', 'הבנת הנקרא קצרה ומעניינת']
                        : effectiveSubject === 'geometry'
                          ? ['חידות זוויות ומצולעים', 'שטח והיקף מהחיים', 'אתגר צורות ונפח']
                          : ['חיזוק הנושאים שהכי קשה לי בהם', 'בעיות מילוליות מהחיים', 'שברים ואחוזים בכיף']
                    ).map((idea) => (
                      <button
                        key={idea}
                        type="button"
                        className="mini-preset-btn"
                        disabled={aiBusy}
                        onClick={() => void handleGenerateAiPractice(idea)}
                      >
                        ✨ {idea}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {!geminiApiKey?.trim() && aiError && (
                <div className="ai-error-box" role="alert">
                  <span>⚠️ {aiError}</span>
                </div>
              )}
            </section>

            {/* Quick Mode Action Cards: Learn New Material + Exam Prep + Quick Games */}
            <section className="mode-cards-row three-cols">
              <button
                type="button"
                className="mode-card learn-mode-card"
                onClick={() => setLessonModal({ open: true, topic: null })}
              >
                <div className="mode-icon">
                  <GraduationCap size={26} />
                </div>
                <div className="mode-body">
                  <h3>🎓 מצב למידה חדשה — {g(child, 'למד חומר חדש!', 'למדי חומר חדש!')}</h3>
                  <p>
                    פספסת שיעור בכיתה, עוד לא למדתם או רוצה להתקדם לחומר הבא? שיעור אינטראקטיבי שלב אחר שלב + תרגול מיד אחרי!
                  </p>
                </div>
                <span className="pill-accent">חדש ✨</span>
              </button>

              <button type="button" className="mode-card exam-mode-card" onClick={onOpenExamPrep}>
                <div className="mode-icon">
                  <Target size={26} />
                </div>
                <div className="mode-body">
                  <h3>מתכוננים למבחן</h3>
                  <p>
                    {upcomingExam
                      ? `${upcomingExam.createdBy === 'parent' ? '📝 מאבא ואמא: ' : 'קרוב: '}${upcomingExam.title} (${
                          daysUntil(upcomingExam.examDateIso) > 0
                            ? `בעוד ${daysUntil(upcomingExam.examDateIso)} ימים`
                            : 'זמין לביצוע עכשיו!'
                        })`
                      : g(
                          child,
                          'הזן חומר, תאריך עברי או לועזי או רשימת מילים מהמורה — ונכין אותך ב-100%!',
                          'הזיני חומר, תאריך עברי או לועזי או רשימת מילים מהמורה — ונכין אותך ב-100%!'
                        )}
                  </p>
                </div>
                {upcomingExam && <span className="pill-accent">{upcomingExam.createdBy === 'parent' ? 'מבחן מההורים!' : 'פעיל!'}</span>}
              </button>

              <button type="button" className="mode-card games-mode-card" onClick={() => onOpenQuickGames()}>
                <div className="mode-icon">
                  <Gamepad2 size={26} />
                </div>
                <div className="mode-body">
                  <h3>
                    {effectiveSubject === 'hebrew'
                      ? 'לוח כתיבה והתאמת מילים ✍️'
                      : effectiveSubject === 'math'
                        ? 'משחקוני חיזוק — לוח הכפל'
                        : effectiveSubject === 'geometry'
                          ? 'מעבדת גאומטריה מהירה 📐'
                          : 'כרטיסיות מילים וסטודיו דיבור 🎙️'}
                  </h3>
                  <p>
                    {effectiveSubject === 'hebrew'
                      ? 'כתיבת אותיות ומילים בצבעי קשת ומשחק התאמת תמונות עם קול!'
                      : effectiveSubject === 'math'
                        ? 'תרגול מהנה וממוקד של לוח הכפל בלי לחץ זמן + מעקב התקדמות'
                        : effectiveSubject === 'geometry'
                          ? 'זיהוי זוויות, מצולעים, שטחים והיקפים במשחק מהיר עם רצף מטבעות!'
                          : 'התאמת מילים עם הקראה איטית ותרגול הגייה במיקרופון'}
                  </p>
                </div>
              </button>
            </section>

            {/* Spaced Repetition Refresh Strip (when older practiced topics need a quick tune-up) */}
            {reviewTopicIds.length > 0 && (
              <section className="card-panel review-strip">
                <div className="section-intro-row">
                  <div>
                    <h3>
                      <RefreshCw size={17} /> רענון זיכרון חכם (לשמור על שליטה כל השנה!)
                    </h3>
                    <p className="muted-note">נושאים שכדאי לרענן היום כדי שלא יישכחו:</p>
                  </div>
                  <div className="chip-row">
                    {reviewTopicIds.map((tid) => {
                      const t = getTopicById(tid);
                      if (!t) return null;
                      return (
                        <button
                          key={tid}
                          type="button"
                          className="filter-pill active"
                          onClick={() => onStartFreeTopic(tid)}
                        >
                          {t.icon} {t.title} ({child.mastery[tid]?.score || 0}%)
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Tabs: Personal Journey Map vs Free Topic Explorer */}
            <div className="section-switch-bar">
              <button
                type="button"
                className={`seg-btn ${section === 'journey' ? 'active' : ''}`}
                onClick={() => setSection('journey')}
              >
                🗺️ המסע האישי שלי
              </button>
              <button
                type="button"
                className={`seg-btn ${section === 'topics' ? 'active' : ''}`}
                onClick={() => setSection('topics')}
              >
                📚 כל הנושאים (תרגול חופשי)
              </button>
            </div>

            {section === 'journey' && (
              <section className="journey-section">
                <div className="section-intro">
                  <h2>
                    {diag.status === 'completed'
                      ? `מפת המסע האישית ב${subjectLabel(effectiveSubject)}`
                      : `מפת המסע המומלצת ב${subjectLabel(effectiveSubject)} ל${gradeLabel(child.grade)}`}
                  </h2>
                  <p>
                    {allJourneyMastered
                      ? g(
                          child,
                          '🏆 כל הכבוד! סיימת את כל שלבי המסלול — נפתחו לך אתגרי אלופים והעשרה לכיתה הבאה!',
                          '🏆 כל הכבוד! סיימת את כל שלבי המסלול — נפתחו לך אתגרי אלופות והעשרה לכיתה הבאה!'
                        )
                      : 'אפשר ללחוץ "🎓 שיעור והסבר" בכל נושא לפני התרגול, או לקפוץ ישר לשלב הבא!'}
                  </p>
                </div>

                <div className="journey-path-grid">
                  {journeyTopicIds.slice(0, 12).map((tid, idx) => {
                    const topic = getTopicById(tid);
                    if (!topic) return null;
                    const m = child.mastery[tid];
                    const stars = m?.stars || 0;
                    const needsReinforcement = Boolean(m?.needsReinforcement);
                    const isNext =
                      idx === 0 ||
                      needsReinforcement ||
                      (child.mastery[journeyTopicIds[idx - 1]]?.stars || 0) >= 1;
                    const isCompleted = stars >= 2 && !needsReinforcement;
                    return (
                      <div
                        key={tid}
                        className={`journey-stage-card ${isCompleted ? 'completed' : ''} ${
                          isNext && !isCompleted ? 'recommended' : ''
                        }`}
                      >
                        <div className="stage-num-badge">שלב {idx + 1}</div>
                        <div className="stage-top">
                          <span className="stage-emoji">{topic.icon}</span>
                          <div className="topic-badges">
                            <span className="grade-pill">{gradeLabel(topic.grade)}</span>
                            {needsReinforcement && (
                              <span className="reinforce-pill">
                                🔄 {g(child, 'חזור לרענון קצר', 'חזרי לרענון קצר')}
                              </span>
                            )}
                          </div>
                        </div>
                        <h3>{topic.title}</h3>
                        <p>{topic.shortDesc}</p>

                        <div className="stars-row" aria-label={`${stars} מתוך 3 כוכבים`}>
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              size={18}
                              fill={s <= stars ? 'var(--star-gold)' : 'none'}
                              color={s <= stars ? 'var(--star-gold)' : 'var(--border-soft)'}
                            />
                          ))}
                          {m && m.attempts > 0 && <span className="mastery-pct">{m.score}% שליטה</span>}
                        </div>

                        <div className="stage-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onStartJourneyTopic(tid)}
                          >
                            {isCompleted ? (
                              <>
                                <CheckCircle2 size={15} /> {g(child, 'תרגל שוב', 'תרגלי שוב')}
                              </>
                            ) : (
                              <>
                                <Play size={15} />{' '}
                                {needsReinforcement
                                  ? g(child, 'רענן עכשיו', 'רענני עכשיו')
                                  : g(child, 'התחל שלב', 'התחילי שלב')}
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn btn-accent btn-sm"
                            onClick={() => setLessonModal({ open: true, topic })}
                          >
                            <GraduationCap size={15} /> שיעור והסבר
                          </button>
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => setSummaryTopic(topic)}
                          >
                            <BookOpen size={15} /> סיכום
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'topics' && (
              <section className="topics-section">
                <div className="grade-filter-row">
                  <button
                    type="button"
                    className={`filter-pill ${gradeFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setGradeFilter('all')}
                  >
                    כל הכיתות
                  </button>
                  {availableGrades.map((gr) => (
                    <button
                      key={gr}
                      type="button"
                      className={`filter-pill ${gradeFilter === gr ? 'active' : ''}`}
                      onClick={() => setGradeFilter(gr)}
                    >
                      {gradeLabel(gr)}
                    </button>
                  ))}
                </div>

                <div className="topics-grid">
                  {filteredTopics.map((topic) => {
                    const m = child.mastery[topic.id];
                    const stars = m?.stars || 0;
                    const needsReinforcement = Boolean(m?.needsReinforcement);
                    return (
                      <div key={topic.id} className="topic-card">
                        <div className="topic-card-top">
                          <span className="stage-emoji">{topic.icon}</span>
                          <div className="topic-badges">
                            <span className="grade-pill">{gradeLabel(topic.grade)}</span>
                            <span className="strand-pill">{topic.strandLabel}</span>
                            {needsReinforcement && (
                              <span className="reinforce-pill">
                                🔄 {g(child, 'חזור לרענון קצר', 'חזרי לרענון קצר')}
                              </span>
                            )}
                          </div>
                        </div>
                        <h3>{topic.title}</h3>
                        <p>{topic.shortDesc}</p>

                        <div className="stars-row">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              size={16}
                              fill={s <= stars ? 'var(--star-gold)' : 'none'}
                              color={s <= stars ? 'var(--star-gold)' : 'var(--border-soft)'}
                            />
                          ))}
                          {m && (
                            <span className="mastery-pct">
                              {m.attempts} תרגילים · {m.score}%
                            </span>
                          )}
                        </div>

                        <div className="stage-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onStartFreeTopic(topic.id)}
                          >
                            תרגול חופשי
                          </button>
                          <button
                            type="button"
                            className="btn btn-accent btn-sm"
                            onClick={() => setLessonModal({ open: true, topic })}
                          >
                            <GraduationCap size={15} /> שיעור והסבר
                          </button>
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => setSummaryTopic(topic)}
                          >
                            <BookOpen size={15} /> סיכום
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {summaryTopic && (
        <SummaryModal
          topic={summaryTopic}
          englishAccent={englishAccent}
          onClose={() => setSummaryTopic(null)}
          onStartPractice={() => {
            const tid = summaryTopic.id;
            setSummaryTopic(null);
            onStartFreeTopic(tid);
          }}
        />
      )}

      {lessonModal.open && (
        <GuidedLessonModal
          child={child}
          initialSubject={lessonModal.topic?.subject || effectiveSubject}
          initialTopic={lessonModal.topic}
          initialStep={lessonModal.step}
          initialRuleIdx={lessonModal.ruleIdx}
          englishAccent={englishAccent}
          soundEnabled={soundEnabled}
          onClose={() => setLessonModal({ open: false, topic: null })}
          onSaveAndExit={(saved) => {
            onSaveLessonProgress(saved);
            setLessonModal({ open: false, topic: null });
          }}
          onStartTopicPractice={(topic) => {
            onClearSavedLesson();
            setLessonModal({ open: false, topic: null });
            if (topic.subject !== effectiveSubject) {
              onChangeSubject(topic.subject);
            }
            onStartFreeTopic(topic.id);
          }}
        />
      )}
      {showVoicePicker && (
        <VoicePickerModal
          child={child}
          englishAccent={englishAccent}
          fallbackVoice={fallbackVoice}
          onSelectVoice={(voiceId) => onSelectChildVoice(voiceId)}
          onClose={() => setShowVoicePicker(false)}
        />
      )}
    </div>
  );
};
