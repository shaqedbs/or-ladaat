import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  GraduationCap,
  HelpCircle,
  Home,
  Lightbulb,
  Mic,
  MicOff,
  PenTool,
  RefreshCw,
  Save,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { getTopicById } from '../data/curriculum';
import { areEnglishAnswersEquivalent, ENGLISH_VOCAB_LIST, getSafeEnglishAudio } from '../data/englishBank';
import { generateCustomVocabQuestion } from '../data/englishExpansion';
import {
  generateQuestionForTopic,
  getDiagnosticTotalForSubject,
  getNextDiagnosticQuestion,
} from '../engine/diagnostic';
import { MOCK_EXAM_PASS_SCORE } from '../engine/examPrep';
import { getExtraAiExplanation } from '../engine/gemini';
import { getAlternativeExplanations, sanitizeHintNoSpoiler } from '../engine/teacherExplainer';
import type {
  ChildProfile,
  CustomVocabWord,
  ExamQuestionReviewItem,
  Question,
  QuestionDifficulty,
  QuestionReportSnapshot,
  Subject,
  TopicMastery,
  TopicSessionResult,
} from '../types';
import { getQuestionFingerprint } from '../utils/antiRepeat';
import { registerBackHandler } from '../utils/backNavigation';
import {
  g,
  getCorrectPraise,
  getDontKnowEmpathy,
  getWrongEmpathy,
  gradeEstimateDescription,
  gradeLabel,
  resolveGenderedHebrew,
  stripNikud,
  subjectLabel,
} from '../utils/hebrew';
import {
  compareSpokenEnglish,
  isSpeechRecognitionSupported,
  listenEnglishSpeech,
  playSound,
  playTrackedAudioUrl,
  speakEnglish,
  speakHebrew,
  stopSpeaking,
  subscribeSpeaking,
} from '../utils/sound';
import { BidiMathText } from './BidiMathText';
import { GuidedLessonModal } from './GuidedLessonModal';
import { LetterTracingPad } from './LetterTracingPad';
import { MathDiagram } from './MathDiagram';
import { Scratchpad } from './Scratchpad';
import { StopSpeechButton } from './StopSpeechControl';
import { SummaryModal } from './SummaryModal';

const NUMERIC_UNIT_PREFIX_RE = /^(?:₪\s*)+/;
const NUMERIC_UNIT_SUFFIX_RE =
  /(?:\s*(?:°\s*[cf]|°|%|₪|סמ["״]ר|סמ["״]ק|ס["״]מ|ק["״]מ|מ["״]ר|מ["״]ל|ק["״]ג|ש["״]ח|מ['׳]|מעלות|מעלה|מטרים|מטר|אחוזים|אחוז|שקלים|שקל|דקות|דקה|שעות|שעה|גרם|ליטר|cm²|cm³|cm|m²|m³|km|kg|ml))+$/i;

/** Choose adaptive practice difficulty tier based on real topic mastery (R2-18) */
function getAdaptiveDifficultyForTopic(mastery?: TopicMastery): QuestionDifficulty {
  if (!mastery || mastery.needsReinforcement || mastery.attempts < 3 || mastery.score < 60) {
    return 'basic';
  }
  if (mastery.difficultyTier) {
    return mastery.difficultyTier;
  }
  if (mastery.stars >= 2 && mastery.score >= 82 && mastery.attempts >= 5) {
    return 'challenge';
  }
  return 'standard';
}

/** Normalize numeric-input strings by trimming common Hebrew/math measurement units without affecting negatives (R2-29) */
function normalizeNumericInputText(val: string): string {
  const base = stripNikud(val)
    .trim()
    .toLowerCase()
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.?!]$/g, '')
    .trim();
  return base.replace(NUMERIC_UNIT_PREFIX_RE, '').replace(NUMERIC_UNIT_SUFFIX_RE, '').trim();
}

/** Pure answer checker for PracticeArena (R2-29, R3-16) */
function isAnswerCorrect(
  userAnswer: string,
  question: Pick<Question, 'kind' | 'correctAnswer' | 'acceptedAnswers' | 'subject'>
): boolean {
  const normalizeAns = (val: string) =>
    stripNikud(val)
      .replace(/[\u2018\u2019]/g, "'")
      .trim()
      .toLowerCase()
      .replace(/[\u2212\u2013]/g, '-')
      .replace(/,/g, '')
      .replace(/\s+/g, ' ')
      .replace(/[.?!]+$/g, '')
      .trim();

  const cleanUser = normalizeAns(userAnswer);
  const cleanCorrect = normalizeAns(question.correctAnswer);
  if (!cleanUser) return false;

  const rawValidList = [question.correctAnswer, ...(question.acceptedAnswers || [])];
  const validList = rawValidList.map(normalizeAns);
  if (validList.includes(cleanUser)) return true;

  // Fair English normalization (contractions, curly apostrophes, UK/US spelling, multiple punctuation)
  if (question.subject === 'english' || (question.kind !== 'numeric-input' && /[a-z]/i.test(cleanUser))) {
    if (rawValidList.some((acc) => areEnglishAnswersEquivalent(userAnswer, acc))) {
      return true;
    }
  }

  if (question.kind === 'numeric-input') {
    const normUserNumStr = normalizeNumericInputText(userAnswer);
    if (!normUserNumStr) return false;
    const numU = Number(normUserNumStr);
    if (!Number.isFinite(numU)) return false;
    return rawValidList.some((acc) => {
      const normAccStr = normalizeNumericInputText(acc);
      if (!normAccStr) return false;
      const numC = Number(normAccStr);
      return Number.isFinite(numC) && Math.abs(numU - numC) < 1e-6;
    });
  }

  // Numeric equality for other question kinds (guarded against empty string -> 0!)
  if (cleanCorrect !== '') {
    const numU = Number(cleanUser);
    const numC = Number(cleanCorrect);
    if (!Number.isNaN(numU) && !Number.isNaN(numC) && Math.abs(numU - numC) < 1e-6) return true;
  }
  return false;
}

interface SessionRewardsResult {
  meetsEffortThreshold: boolean;
  coinsEarned: number;
  xpEarned: number;
  petXpGain: number;
  dailyGoalCredit: number;
  markDailyChallengeDone: boolean;
  passedMockExam: boolean;
}

/** Honest session reward calculator blocking coins/XP/daily-goal credit on 0% or all "I don't know" (R2-08, R2-20) */
function calculateSessionRewards(params: {
  modeType: ArenaMode['type'];
  correct: number;
  total: number;
  dontKnow: number;
}): SessionRewardsResult {
  const safeTotal = Math.max(1, params.total);
  const pct = Math.round((params.correct / safeTotal) * 100);
  const attemptedCount = Math.max(0, params.total - params.dontKnow);
  const passedMockExam = params.modeType === 'mock-exam' && pct >= MOCK_EXAM_PASS_SCORE;

  if (params.modeType === 'diagnostic') {
    const diagParticipated =
      attemptedCount > 0 && (params.correct >= 1 || attemptedCount >= Math.ceil(safeTotal * 0.4));
    if (!diagParticipated) {
      return {
        meetsEffortThreshold: false,
        coinsEarned: 0,
        xpEarned: 0,
        petXpGain: 0,
        dailyGoalCredit: 0,
        markDailyChallengeDone: false,
        passedMockExam: false,
      };
    }
    return {
      meetsEffortThreshold: true,
      coinsEarned: Math.max(10, params.correct * 5 + 10),
      xpEarned: Math.max(15, params.correct * 10 + params.total * 3),
      petXpGain: Math.max(8, params.correct * 3 + 5),
      dailyGoalCredit: attemptedCount,
      markDailyChallengeDone: false,
      passedMockExam: false,
    };
  }

  const meetsEffortThreshold =
    attemptedCount > 0 &&
    (safeTotal <= 7
      ? params.correct >= 2 || (params.correct >= 1 && pct >= 30)
      : params.correct >= 2 && pct >= 30);

  if (!meetsEffortThreshold) {
    return {
      meetsEffortThreshold: false,
      coinsEarned: 0,
      xpEarned: params.correct > 0 ? params.correct * 3 : 0,
      petXpGain: 0,
      dailyGoalCredit: 0,
      markDailyChallengeDone: false,
      passedMockExam: false,
    };
  }

  const baseCoins =
    params.modeType === 'mock-exam' && !passedMockExam
      ? Math.max(5, params.correct * 3)
      : Math.max(10, params.correct * 5 + 10);
  const coinsEarned = params.modeType === 'daily-challenge' ? baseCoins * 2 : baseCoins;
  const xpEarned = Math.max(15, params.correct * 10 + params.total * 3);
  const petXpGain = Math.max(8, params.correct * 3 + 5);
  const dailyGoalCredit = Math.max(params.correct, attemptedCount);

  return {
    meetsEffortThreshold: true,
    coinsEarned,
    xpEarned,
    petXpGain,
    dailyGoalCredit,
    markDailyChallengeDone: params.modeType === 'daily-challenge',
    passedMockExam,
  };
}

/** Split mixed Hebrew/English explanation prose into language-tagged speech segments (R3-15) */
function splitMixedLanguageSegments(raw: string): { lang: 'he' | 'en'; text: string }[] {
  const prepared = raw
    .replace(/\bV1\b/g, 'צורת הבסיס')
    .replace(/\bV2\b/g, 'צורת העבר')
    .replace(/\s*→\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!prepared) return [];

  const segments: { lang: 'he' | 'en'; text: string }[] = [];
  // Match multi-letter English words/phrases (with contractions, spaces, basic punctuation inside English runs)
  const enRunRe = /[A-Za-z][A-Za-z'’-]*(?:[\s,;:!?/-]+[A-Za-z0-9'’-]+)*/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const pushSeg = (lang: 'he' | 'en', chunk: string) => {
    const cleaned = chunk.replace(/^[\s"״'׳():,;.\-–—]+|[\s"״'׳():,;.\-–—]+$/g, '').trim();
    if (!cleaned) return;
    if (lang === 'he' && !/[\u0590-\u05FF0-9]/.test(cleaned)) return;
    if (lang === 'en' && !/[A-Za-z]/.test(cleaned)) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.lang === lang) {
      prev.text = `${prev.text}. ${cleaned}`;
    } else {
      segments.push({ lang, text: cleaned });
    }
  };

  while ((match = enRunRe.exec(prepared)) !== null) {
    const token = match[0];
    // Keep single-letter grammar markers (e.g. "s", "e", "y", "a") attached to Hebrew prose unless multi-word
    const hasWord = /[A-Za-z]{2,}/.test(token) || /\s/.test(token);
    if (!hasWord) continue;
    if (match.index > lastIdx) {
      pushSeg('he', prepared.slice(lastIdx, match.index));
    }
    pushSeg('en', token);
    lastIdx = match.index + token.length;
  }
  if (lastIdx < prepared.length) {
    pushSeg('he', prepared.slice(lastIdx));
  }
  return segments;
}

export type ArenaMode =
  | { type: 'diagnostic'; subject: Subject }
  | {
      type: 'topic';
      subject: Subject;
      topicId: string;
      isJourney?: boolean;
      count?: number;
      resume?: NonNullable<ChildProfile['savedPractice']>;
    }
  | {
      type: 'exam-practice';
      subject: Subject;
      examId: string;
      title: string;
      questions: Question[];
      resume?: NonNullable<ChildProfile['savedPractice']>;
    }
  | {
      type: 'mock-exam';
      subject: Subject;
      examId: string;
      title: string;
      questions: Question[];
      resume?: NonNullable<ChildProfile['savedPractice']>;
    }
  | {
      type: 'daily-challenge';
      subject: Subject;
      title: string;
      questions: Question[];
      resume?: NonNullable<ChildProfile['savedPractice']>;
    };

interface PracticeArenaProps {
  child: ChildProfile;
  mode: ArenaMode;
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  speechMicEnabled: boolean;
  geminiApiKey: string;
  customVocabWords?: CustomVocabWord[];
  onDiagnosticAnswer: (subject: Subject, question: Question, outcome: 'correct' | 'wrong' | 'dont-know') => void;
  onRecordTracedLetter?: (text: string) => void;
  onSaveProgressAndExit?: (saved: NonNullable<ChildProfile['savedPractice']>) => void;
  onSessionComplete: (summary: {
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
  }) => void;
  onRetryMissed?: (missed: Question[]) => void;
  onActiveQuestionChange?: (snapshot: QuestionReportSnapshot | undefined) => void;
  onExit: () => void;
  onSwitchChild: () => void;
}

export const PracticeArena: React.FC<PracticeArenaProps> = ({
  child,
  mode,
  soundEnabled,
  englishAccent,
  speechMicEnabled,
  geminiApiKey,
  customVocabWords,
  onDiagnosticAnswer,
  onRecordTracedLetter,
  onSaveProgressAndExit,
  onSessionComplete,
  onRetryMissed,
  onActiveQuestionChange,
  onExit,
  onSwitchChild,
}) => {
  const isDiagnostic = mode.type === 'diagnostic';
  const isMockExam = mode.type === 'mock-exam';
  const isHebrewKinder = mode.subject === 'hebrew' || child.grade === 0;
  const isMathOrGeo = mode.subject === 'math' || mode.subject === 'geometry';
  const diagTotal = getDiagnosticTotalForSubject(mode.subject, child.grade);
  const resumeState = mode.type !== 'diagnostic' ? mode.resume : undefined;
  const topicAdaptiveDifficulty: QuestionDifficulty =
    mode.type === 'topic' ? getAdaptiveDifficultyForTopic(child.mastery[mode.topicId]) : 'standard';
  const targetTotal = isDiagnostic
    ? diagTotal
    : mode.type === 'topic'
      ? mode.count || (isHebrewKinder ? 5 : 7)
      : Math.max(1, mode.questions.length);

  // Per-session fingerprint tracker so consecutive exercises NEVER repeat identically
  const seenFingerprintsRef = useRef<Set<string>>(new Set());

  const [question, setQuestion] = useState<Question>(() => {
    if (resumeState && resumeState.questions[resumeState.stepIndex]) {
      return resumeState.questions[resumeState.stepIndex];
    }
    if (mode.type === 'diagnostic') {
      return getNextDiagnosticQuestion(child.diagnostics[mode.subject], child);
    }
    if (mode.type === 'topic') {
      return generateQuestionForTopic(mode.topicId, child.grade, undefined, undefined, topicAdaptiveDifficulty);
    }
    return mode.questions[0] || generateQuestionForTopic('math-order-ops-4', child.grade);
  });

  const [stepIndex, setStepIndex] = useState<number>(() =>
    resumeState
      ? resumeState.stepIndex
      : mode.type === 'diagnostic'
        ? (child.diagnostics[mode.subject]?.answers || []).length
        : 0
  );
  const [inputVal, setInputVal] = useState('');
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [altExplainLevel, setAltExplainLevel] = useState<0 | 1 | 2>(0);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [showLesson, setShowLesson] = useState(false);

  // Feedback state
  const [phase, setPhase] = useState<'answering' | 'feedback' | 'reinforce' | 'finished'>('answering');
  const [outcome, setOutcome] = useState<'correct' | 'wrong' | 'dont-know' | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [chosenOption, setChosenOption] = useState<string | null>(null);
  const [mockSavedNotice, setMockSavedNotice] = useState('');

  // Speaking mic state (real PC / Android mic level + live status + playback!)
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micStatus, setMicStatus] = useState('');
  const [micAudioUrl, setMicAudioUrl] = useState<string | null>(null);
  const [spokenHeard, setSpokenHeard] = useState('');
  const [micError, setMicError] = useState('');
  const stopMicRef = useRef<((abort?: boolean) => void) | null>(null);
  const micAudioUrlRef = useRef<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const mockNoticeTimerRef = useRef<number | null>(null);
  const aiExplainAbortRef = useRef<AbortController | null>(null);
  const mixedSpeechSeqRef = useRef(0);
  const mixedSpeechCleanupRef = useRef<(() => void) | null>(null);

  const cancelMixedSpeech = () => {
    mixedSpeechSeqRef.current += 1;
    mixedSpeechCleanupRef.current?.();
    mixedSpeechCleanupRef.current = null;
  };

  // Optional AI explanation
  const [aiExplain, setAiExplain] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  // Session counters (accurately preserves prior answers when resuming!)
  const startedAtRef = useRef(0);
  const [correctCount, setCorrectCount] = useState(() =>
    resumeState
      ? resumeState.correctCount
      : mode.type === 'diagnostic'
        ? (child.diagnostics[mode.subject]?.answers || []).filter((a) => a.outcome === 'correct').length
        : 0
  );
  const [dontKnowCount, setDontKnowCount] = useState(() =>
    resumeState
      ? resumeState.dontKnowCount
      : mode.type === 'diagnostic'
        ? (child.diagnostics[mode.subject]?.answers || []).filter((a) => a.outcome === 'dont-know').length
        : 0
  );
  const [missedQuestions, setMissedQuestions] = useState<Question[]>(() => resumeState?.missedQuestions || []);
  const [detailedAnswers, setDetailedAnswers] = useState<ExamQuestionReviewItem[]>(
    () => resumeState?.detailedAnswers || []
  );
  const [topicResults, setTopicResults] = useState<Record<string, TopicSessionResult>>(
    () => resumeState?.topicResults || {}
  );
  const [isReinforcementStep, setIsReinforcementStep] = useState(false);

  const replaceMicAudioUrl = (nextUrl: string | null) => {
    if (micAudioUrlRef.current && micAudioUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(micAudioUrlRef.current);
    }
    micAudioUrlRef.current = nextUrl;
    setMicAudioUrl(nextUrl);
  };

  // Register every displayed question's fingerprint outside render
  useEffect(() => {
    seenFingerprintsRef.current.add(getQuestionFingerprint(question));
  }, [question]);

  // Track start time and cleanup mic, speech, timers, AI requests, and blob URLs on unmount
  useEffect(() => {
    startedAtRef.current = Date.now();
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
      if (mockNoticeTimerRef.current !== null) {
        window.clearTimeout(mockNoticeTimerRef.current);
        mockNoticeTimerRef.current = null;
      }
      cancelMixedSpeech();
      aiExplainAbortRef.current?.abort();
      stopMicRef.current?.(true);
      if (micAudioUrlRef.current) {
        URL.revokeObjectURL(micAudioUrlRef.current);
        micAudioUrlRef.current = null;
      }
      stopSpeaking();
      onActiveQuestionChange?.(undefined);
    };
  }, [onActiveQuestionChange]);

  // Report current active question snapshot to App for universal Bug/Suggestion reporting
  useEffect(() => {
    if (!onActiveQuestionChange) return;
    if (phase === 'finished') {
      onActiveQuestionChange(undefined);
      return;
    }
    onActiveQuestionChange({
      questionId: question.id,
      topicId: question.topicId,
      subject: question.subject,
      grade: question.grade,
      promptHe: question.promptHe,
      stimulus: question.stimulus,
      options: question.options,
      correctAnswer: question.correctAnswer,
      kind: question.kind,
    });
  }, [question, phase, onActiveQuestionChange]);

  // Auto-play audio for listening-mc (English) AND for Tehila's Hebrew audio-guided prompts!
  useEffect(() => {
    if (!soundEnabled || phase !== 'answering') return;
    if (question.audioHe && isHebrewKinder) {
      const t = setTimeout(() => speakHebrew(question.audioHe!, false), 320);
      return () => clearTimeout(t);
    }
    if (question.kind === 'listening-mc' && question.audioText) {
      const t = setTimeout(() => speakEnglish(question.audioText!, englishAccent, false), 350);
      return () => clearTimeout(t);
    }
  }, [question.id, question.kind, question.audioText, question.audioHe, isHebrewKinder, englishAccent, soundEnabled, phase]);

  const resetForNextQuestion = (nextQ: Question) => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    cancelMixedSpeech();
    aiExplainAbortRef.current?.abort();
    aiExplainAbortRef.current = null;
    setLoadingAi(false);
    stopMicRef.current?.(true);
    stopSpeaking();
    seenFingerprintsRef.current.add(getQuestionFingerprint(nextQ));
    setQuestion(nextQ);
    setInputVal('');
    setSelectedTiles([]);
    setHintLevel(0);
    setAltExplainLevel(0);
    setPhase('answering');
    setOutcome(null);
    setFeedbackMsg('');
    setChosenOption(null);
    setSpokenHeard('');
    setMicError('');
    setMicStatus('');
    setMicLevel(0);
    replaceMicAudioUrl(null);
    setAiExplain('');
  };

  const checkAnswerValue = (userAnswer: string): boolean => isAnswerCorrect(userAnswer, question);

  const scheduleFeedbackSpeech = (text: string, delayMs: number) => {
    if (!soundEnabled) return;
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      feedbackTimerRef.current = null;
      if (soundEnabled) speakHebrew(text);
    }, delayMs);
  };

  const speakMixedExplanation = (steps: string[]) => {
    if (!soundEnabled) return;
    cancelMixedSpeech();
    const mySeq = ++mixedSpeechSeqRef.current;
    const combined = steps.map((s) => resolveGenderedHebrew(s, child)).join('. ');
    if (!combined.trim()) return;

    const segments = splitMixedLanguageSegments(combined);
    const hasBothLanguages =
      segments.some((s) => s.lang === 'he') && segments.some((s) => s.lang === 'en');

    if (question.subject !== 'english' || !hasBothLanguages) {
      speakHebrew(combined, false);
      return;
    }

    const playAt = (idx: number) => {
      if (mixedSpeechSeqRef.current !== mySeq || idx >= segments.length) return;
      const seg = segments[idx];
      const started =
        seg.lang === 'en'
          ? speakEnglish(seg.text, englishAccent, false)
          : speakHebrew(seg.text, false);
      if (!started) {
        playAt(idx + 1);
        return;
      }
      let sawActive = false;
      let settled = false;
      let pauseTimer: number | null = null;
      const maxTimer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          unsub();
          if (mixedSpeechSeqRef.current === mySeq) playAt(idx + 1);
        }
      }, 15000);

      const unsub = subscribeSpeaking((isSpeakingNow) => {
        if (mixedSpeechSeqRef.current !== mySeq) {
          unsub();
          window.clearTimeout(maxTimer);
          if (pauseTimer !== null) window.clearTimeout(pauseTimer);
          return;
        }
        if (isSpeakingNow) {
          sawActive = true;
        } else if (sawActive && !settled) {
          settled = true;
          unsub();
          window.clearTimeout(maxTimer);
          pauseTimer = window.setTimeout(() => {
            if (mixedSpeechSeqRef.current === mySeq) playAt(idx + 1);
          }, 140);
        }
      });

      mixedSpeechCleanupRef.current = () => {
        settled = true;
        unsub();
        window.clearTimeout(maxTimer);
        if (pauseTimer !== null) window.clearTimeout(pauseTimer);
      };
    };

    playAt(0);
  };

  const finishSession = (override?: {
    correct: number;
    dontKnow: number;
    missedQuestions: Question[];
    detailedAnswers: ExamQuestionReviewItem[];
    topicResults: Record<string, TopicSessionResult>;
  }) => {
    if (mockNoticeTimerRef.current !== null) {
      window.clearTimeout(mockNoticeTimerRef.current);
      mockNoticeTimerRef.current = null;
    }
    setMockSavedNotice('');

    const finalCorrect = override ? override.correct : correctCount;
    const finalDontKnow = override ? override.dontKnow : dontKnowCount;
    const finalMissed = override ? override.missedQuestions : missedQuestions;
    const finalDetailed = override ? override.detailedAnswers : detailedAnswers;
    const finalTopicResults = override ? override.topicResults : topicResults;

    const rewards = calculateSessionRewards({
      modeType: mode.type,
      correct: finalCorrect,
      total: targetTotal,
      dontKnow: finalDontKnow,
    });

    if (isMockExam) {
      playSound(rewards.passedMockExam ? 'celebrate' : 'click', soundEnabled);
    } else if (rewards.meetsEffortThreshold) {
      playSound('celebrate', soundEnabled);
      if (isHebrewKinder && soundEnabled) {
        speakHebrew(`כל הכבוד ${child.name}! סיימת בהצלחה וזכית בכוכבים ובמטבעות!`);
      }
    } else {
      playSound('gentle-try', soundEnabled);
      if (isHebrewKinder && soundEnabled) {
        speakHebrew(`אל דאגה ${child.name}, בואי נלמד יחד את הנושא וננסה שוב!`);
      }
    }

    setPhase('finished');
    const durationSec = Math.max(15, Math.round((Date.now() - startedAtRef.current) / 1000));
    onSessionComplete({
      subject: mode.subject,
      modeType: mode.type,
      topicId: mode.type === 'topic' ? mode.topicId : undefined,
      examId: mode.type === 'exam-practice' || mode.type === 'mock-exam' ? mode.examId : undefined,
      correct: finalCorrect,
      total: targetTotal,
      dontKnow: finalDontKnow,
      durationSec,
      missedQuestions: finalMissed,
      detailedAnswers: finalDetailed,
      topicResults: finalTopicResults,
    });
  };

  const recordOutcome = (res: 'correct' | 'wrong' | 'dont-know', answerText?: string) => {
    if (phase !== 'answering') return;

    const effectiveHintLevel = isDiagnostic || isMockExam ? 0 : hintLevel;
    const usedHint = effectiveHintLevel > 0;
    const gaveUp = res === 'dont-know';
    const answerWeight =
      res !== 'correct' ? 0 : effectiveHintLevel === 0 ? 1 : effectiveHintLevel === 1 ? 0.5 : 0.25;

    let nextCorrectCount = correctCount;
    let nextDontKnowCount = dontKnowCount;
    let nextMissedQuestions = missedQuestions;
    let nextDetailedAnswers = detailedAnswers;
    let nextTopicResults = topicResults;

    if (!isReinforcementStep) {
      if (isDiagnostic) {
        onDiagnosticAnswer(mode.subject, question, res);
      }
      if (res === 'correct') nextCorrectCount = correctCount + 1;
      if (res === 'dont-know') nextDontKnowCount = dontKnowCount + 1;
      if (res !== 'correct') nextMissedQuestions = [...missedQuestions, question];

      const reviewItem: ExamQuestionReviewItem = {
        question,
        questionNumber: stepIndex + 1,
        userAnswer: answerText || (res === 'dont-know' ? g(child, 'לא יודע', 'לא יודעת') : ''),
        outcome: res,
        usedHint,
        hintLevel: effectiveHintLevel,
        subSkill: question.subSkill,
        difficulty: question.difficulty,
        gaveUp,
      };
      nextDetailedAnswers = [...detailedAnswers, reviewItem];

      const cur = topicResults[question.topicId] || {
        correct: 0,
        total: 0,
        dontKnow: 0,
        weightedCorrect: 0,
        cleanCorrect: 0,
        hintedCorrect: 0,
        cleanSubSkills: [],
      };
      const prevCleanSkills = cur.cleanSubSkills || [];
      const nextCleanSkills =
        res === 'correct' && !usedHint && question.subSkill && !prevCleanSkills.includes(question.subSkill)
          ? [...prevCleanSkills, question.subSkill]
          : prevCleanSkills;

      nextTopicResults = {
        ...topicResults,
        [question.topicId]: {
          correct: cur.correct + (res === 'correct' ? 1 : 0),
          total: cur.total + 1,
          dontKnow: cur.dontKnow + (res === 'dont-know' ? 1 : 0),
          weightedCorrect: Number(((cur.weightedCorrect ?? cur.correct) + answerWeight).toFixed(4)),
          cleanCorrect: (cur.cleanCorrect ?? cur.correct) + (res === 'correct' && !usedHint ? 1 : 0),
          hintedCorrect: (cur.hintedCorrect ?? 0) + (res === 'correct' && usedHint ? 1 : 0),
          cleanSubSkills: nextCleanSkills,
        },
      };

      setCorrectCount(nextCorrectCount);
      setDontKnowCount(nextDontKnowCount);
      setMissedQuestions(nextMissedQuestions);
      setDetailedAnswers(nextDetailedAnswers);
      setTopicResults(nextTopicResults);
    }

    // R2-09: Real Mock Exam — NEVER reveal answers, correctness sounds, steps, or AI mid-exam!
    if (isMockExam) {
      playSound('click', soundEnabled);
      stopSpeaking();
      const nextIdx = stepIndex + 1;
      if (nextIdx >= targetTotal) {
        finishSession({
          correct: nextCorrectCount,
          dontKnow: nextDontKnowCount,
          missedQuestions: nextMissedQuestions,
          detailedAnswers: nextDetailedAnswers,
          topicResults: nextTopicResults,
        });
        return;
      }
      setMockSavedNotice(`התשובה לשאלה ${stepIndex + 1} נשמרה ✓`);
      if (mockNoticeTimerRef.current !== null) {
        window.clearTimeout(mockNoticeTimerRef.current);
      }
      mockNoticeTimerRef.current = window.setTimeout(() => {
        mockNoticeTimerRef.current = null;
        setMockSavedNotice('');
      }, 1300);
      setStepIndex(nextIdx);
      resetForNextQuestion(mode.questions[nextIdx]);
      return;
    }

    setOutcome(res);
    setChosenOption(answerText ?? null);

    let msg = '';
    if (res === 'correct') {
      playSound('correct', soundEnabled);
      msg = getCorrectPraise(child);
      if (isHebrewKinder && soundEnabled) {
        scheduleFeedbackSpeech(msg, 240);
      }
    } else if (res === 'dont-know') {
      playSound('hint', soundEnabled);
      msg = isDiagnostic
        ? 'תודה על הכנות! זה עוזר לי להכיר בדיוק מאיפה להתחיל איתך 🌟'
        : getDontKnowEmpathy(child);
      if (isHebrewKinder && soundEnabled) {
        const spokenStep = question.explanationSteps[0] || '';
        scheduleFeedbackSpeech(isDiagnostic ? msg : `${msg} ${spokenStep}`, 220);
      }
    } else {
      playSound('gentle-try', soundEnabled);
      msg = isDiagnostic
        ? 'מעולה שניסית! נמשיך לשאלה הבאה כדי לדייק את המסלול שלך.'
        : getWrongEmpathy(child);
      if (isHebrewKinder && soundEnabled) {
        const spokenStep = question.explanationSteps[0] || '';
        scheduleFeedbackSpeech(isDiagnostic ? msg : `${msg} ${spokenStep}`, 220);
      }
    }
    setFeedbackMsg(msg);
    setPhase('feedback');
  };

  const handleSubmitTypedOrTiles = () => {
    if (phase !== 'answering') return;
    if (question.kind === 'word-tiles' && question.tiles) {
      const joiner = question.tileJoin ?? ' ';
      const built = selectedTiles.map((idx) => question.tiles![idx]).join(joiner);
      if (!built) return;
      recordOutcome(checkAnswerValue(built) ? 'correct' : 'wrong', built);
      return;
    }
    if (!inputVal.trim()) return;
    recordOutcome(checkAnswerValue(inputVal) ? 'correct' : 'wrong', inputVal.trim());
  };

  const handleSpeakMic = () => {
    if (isListeningMic) {
      stopMicRef.current?.(false);
      return;
    }
    setMicError('');
    setMicStatus('');
    replaceMicAudioUrl(null);
    setSpokenHeard('');
    setIsListeningMic(true);
    const activeQId = question.id;
    stopMicRef.current = listenEnglishSpeech(
      {
        accent: englishAccent,
        expectedText: question.correctAnswer,
        onLevel: (lvl) => setMicLevel(lvl),
        onPartial: (txt) => setMicStatus(`🎙️ שומע: "${txt}"...`),
        onStatus: (msg) => setMicStatus(msg),
        onRecordedAudioUrl: (url) => replaceMicAudioUrl(url),
      },
      (res) => {
        if (res.recordedAudioUrl) replaceMicAudioUrl(res.recordedAudioUrl);
        if (question.id !== activeQId) return;
        const cmp = compareSpokenEnglish(res.alternatives || res.transcript, question.correctAnswer);
        setSpokenHeard(cmp.bestSpoken || res.transcript);
        recordOutcome(cmp.match ? 'correct' : 'wrong', cmp.bestSpoken || res.transcript);
      },
      (errMsg) => setMicError(errMsg),
      () => {
        setIsListeningMic(false);
        setMicLevel(0);
        setMicStatus('');
      }
    );
  };

  const canPracticeSimilar =
    question.topicId !== 'custom-exam-vocab' || Boolean(customVocabWords && customVocabWords.length > 0);

  const handlePracticeSimilar = () => {
    const similarDifficulty: QuestionDifficulty =
      question.difficulty === 'challenge' ? 'standard' : 'basic';
    const similar =
      question.topicId === 'custom-exam-vocab' && customVocabWords && customVocabWords.length > 0
        ? generateCustomVocabQuestion(customVocabWords, child.grade, ENGLISH_VOCAB_LIST)
        : generateQuestionForTopic(
            question.topicId,
            child.grade,
            question.subSkill,
            seenFingerprintsRef.current,
            similarDifficulty
          );
    setIsReinforcementStep(true);
    resetForNextQuestion(similar);
  };

  const handleNext = () => {
    cancelMixedSpeech();
    stopSpeaking();
    if (isReinforcementStep) {
      setIsReinforcementStep(false);
    }
    const nextIdx = stepIndex + 1;

    if (nextIdx >= targetTotal) {
      finishSession();
      return;
    }

    setStepIndex(nextIdx);

    if (mode.type === 'diagnostic') {
      const nextQ = getNextDiagnosticQuestion(child.diagnostics[mode.subject], child, seenFingerprintsRef.current);
      resetForNextQuestion(nextQ);
    } else if (mode.type === 'topic') {
      const nextQ =
        resumeState?.questions[nextIdx] ||
        generateQuestionForTopic(
          mode.topicId,
          child.grade,
          undefined,
          seenFingerprintsRef.current,
          topicAdaptiveDifficulty
        );
      resetForNextQuestion(nextQ);
    } else {
      resetForNextQuestion(mode.questions[nextIdx]);
    }
  };

  const handleAskAi = async () => {
    if (!geminiApiKey || loadingAi || isMockExam) return;
    aiExplainAbortRef.current?.abort();
    const ctrl = new AbortController();
    aiExplainAbortRef.current = ctrl;
    setLoadingAi(true);
    try {
      const text = await getExtraAiExplanation({ apiKey: geminiApiKey, child, question, signal: ctrl.signal });
      if (!ctrl.signal.aborted) setAiExplain(text);
    } catch {
      if (!ctrl.signal.aborted) {
        setAiExplain('לא הצלחנו להתחבר ל-AI כרגע, אבל ההסברים הנוספים למעלה כבר מראים את כל הדרך!');
      }
    } finally {
      if (!ctrl.signal.aborted) setLoadingAi(false);
    }
  };

  const currentTopic = getTopicById(question.topicId);
  const progressPct = Math.min(100, Math.round((stepIndex / Math.max(1, targetTotal)) * 100));
  const safeEnglishAudio = getSafeEnglishAudio(question, phase);
  const safeHint1 = useMemo(
    () => sanitizeHintNoSpoiler(question.hints[0], question.correctAnswer, child),
    [question.hints, question.correctAnswer, child]
  );
  const safeHint2 = useMemo(
    () => sanitizeHintNoSpoiler(question.hints[1], question.correctAnswer, child),
    [question.hints, question.correctAnswer, child]
  );
  const altExplanations = useMemo(
    () => getAlternativeExplanations(question, currentTopic, child),
    [question, currentTopic, child]
  );

  const handleSaveAndExit = () => {
    cancelMixedSpeech();
    stopSpeaking();
    stopMicRef.current?.(true);
    if (!isDiagnostic && onSaveProgressAndExit && phase !== 'finished') {
      const alreadyAnsweredCurrent = phase === 'feedback' || isReinforcementStep;
      const saveStepIndex = alreadyAnsweredCurrent ? stepIndex + 1 : stepIndex;
      if (saveStepIndex >= targetTotal) {
        finishSession();
        return;
      }
      const baseQuestions =
        mode.type === 'topic'
          ? Array.from({ length: targetTotal }, (_, idx) =>
              idx === stepIndex && !isReinforcementStep
                ? question
                : resumeState?.questions[idx] ||
                  generateQuestionForTopic(
                    mode.topicId,
                    child.grade,
                    undefined,
                    seenFingerprintsRef.current,
                    topicAdaptiveDifficulty
                  )
            )
          : mode.questions;
      onSaveProgressAndExit({
        subject: mode.subject,
        modeType: mode.type,
        topicId: mode.type === 'topic' ? mode.topicId : undefined,
        examId: 'examId' in mode ? mode.examId : undefined,
        title: 'title' in mode ? mode.title : currentTopic?.title || subjectLabel(mode.subject),
        isJourney: mode.type === 'topic' ? mode.isJourney : undefined,
        questions: baseQuestions,
        stepIndex: saveStepIndex,
        correctCount,
        dontKnowCount,
        missedQuestions,
        detailedAnswers,
        topicResults,
        savedAt: Date.now(),
      });
      return;
    }
    onExit();
  };

  const saveAndExitRef = useRef(handleSaveAndExit);
  useEffect(() => {
    saveAndExitRef.current = handleSaveAndExit;
  });

  // Hardware Android Back during active practice saves progress cleanly instead of discarding it!
  useEffect(() => {
    return registerBackHandler(() => {
      if (showScratchpad || showSummary || showLesson) return false;
      saveAndExitRef.current();
      return true;
    });
  }, [showScratchpad, showSummary, showLesson]);

  // ---------- FINISHED CELEBRATION & DETAILED EXAM REPORT VIEW ----------
  if (phase === 'finished') {
    const pct = Math.round((correctCount / Math.max(1, targetTotal)) * 100);
    const diagNow = child.diagnostics[mode.subject];
    const wrongReviewItems = detailedAnswers.filter((item) => item.outcome !== 'correct');
    const topicBreakdownEntries = Object.entries(diagNow?.topicBreakdown || {});
    const sessionRewards = calculateSessionRewards({
      modeType: mode.type,
      correct: correctCount,
      total: targetTotal,
      dontKnow: dontKnowCount,
    });
    const displayedCoins = sessionRewards.coinsEarned;
    const finishedTopic =
      mode.type === 'topic' ? getTopicById(mode.topicId) : currentTopic || undefined;

    return (
      <div className="arena-page">
        <div className="arena-topbar">
          <button type="button" className="btn btn-outline btn-sm btn-home-switch" onClick={onSwitchChild}>
            <Home size={16} /> תפריט ראשי / החלף ילד
          </button>
          <div />
        </div>
        <div className={`celebration-card ${isMockExam && wrongReviewItems.length > 0 ? 'wide-report' : ''}`}>
          <div className="celebration-icon">
            {isDiagnostic
              ? '🧭'
              : isMockExam
                ? sessionRewards.passedMockExam
                  ? pct >= 90
                    ? '🏆'
                    : '🌟'
                  : '📝'
                : !sessionRewards.meetsEffortThreshold
                  ? '📚'
                  : pct >= 85
                    ? '🏆'
                    : pct >= 65
                      ? '🌟'
                      : '💪'}
          </div>
          <h1>
            {isDiagnostic
              ? `כל הכבוד ${child.name}! סיימת את מבחן המיפוי!`
              : isMockExam
                ? `סיימת את המבחן ${child.name} — הציון שלך: ${pct} / 100!`
                : !sessionRewards.meetsEffortThreshold
                  ? `אל דאגה ${child.name}! ממשיכים ללמוד צעד אחר צעד`
                  : g(
                      child,
                      `איזה אלוף ${child.name}! סיימת את האימון!`,
                      `איזו אלופה ${child.name}! סיימת את האימון!`
                    )}
          </h1>

          {isDiagnostic ? (
            <div className="diag-result-box">
              <div className="diag-result-grade">
                רמה מאובחנת ב{subjectLabel(mode.subject)}:{' '}
                <strong>{gradeEstimateDescription(diagNow.currentEstGrade, child.grade, mode.subject)}</strong>
              </div>
              {(diagNow?.strengths || []).length > 0 && (
                <p>
                  <strong>💪 חוזקות שזיהינו:</strong> {(diagNow?.strengths || []).join(' · ')}
                </p>
              )}
              {(diagNow?.areasToGrow || []).length > 0 && (
                <p>
                  <strong>🌱 מה שנחזק ונצמיח ביחד:</strong> {(diagNow?.areasToGrow || []).join(' · ')}
                </p>
              )}
              {topicBreakdownEntries.length > 0 && (
                <div className="diag-topics-chips">
                  {topicBreakdownEntries.map(([tid, info]) => {
                    const ok = info.correct >= info.total;
                    return (
                      <span key={tid} className={`diag-topic-chip ${ok ? 'strong' : 'grow'}`}>
                        {ok ? '✅' : '🌱'} {info.title} ({info.correct}/{info.total})
                      </span>
                    );
                  })}
                </div>
              )}
              <p className="diag-note">
                בניתי עבורך מפת מסע אישית שמתחילה בדיוק מהמקום שהכי מתאים לך — וכל המטבעות והנקודות שלך נשמרו!
              </p>
            </div>
          ) : (
            <div className="session-stats-grid">
              <div className="session-stat">
                <span>{isMockExam ? 'ציון במבחן' : 'תשובות מדויקות'}</span>
                <strong>
                  {isMockExam ? `${pct} / 100` : `${correctCount} / ${targetTotal} (${pct}%)`}
                </strong>
              </div>
              <div className="session-stat">
                <span>תשובות נכונות</span>
                <strong>
                  {correctCount} מתוך {targetTotal}
                </strong>
              </div>
              <div className="session-stat">
                <span>מטבעות שהרווחת</span>
                <strong>🪙 {displayedCoins > 0 ? `+${displayedCoins}` : '0'}</strong>
              </div>
              {dontKnowCount > 0 && (
                <div className="session-stat">
                  <span>{g(child, 'אומץ לומר "לא יודע"', 'אומץ לומר "לא יודעת"')}</span>
                  <strong>💡 {dontKnowCount}</strong>
                </div>
              )}
            </div>
          )}

          {!isDiagnostic && !isMockExam && !sessionRewards.meetsEffortThreshold && (
            <div className="info-banner" style={{ marginTop: 12 }}>
              🎓{' '}
              {g(
                child,
                'כדי לצבור מטבעות, כוכבים ולהתקדם ביעד היומי צריך לפתור לפחות חלק מהשאלות בעצמך. בוא נעבור יחד על שיעור מודרך קצר בנושא וננסה שוב!',
                'כדי לצבור מטבעות, כוכבים ולהתקדם ביעד היומי צריך לפתור לפחות חלק מהשאלות בעצמך. בואי נעבור יחד על שיעור מודרך קצר בנושא וננסה שוב!'
              )}
            </div>
          )}

          {isMockExam && (
            <div className="info-banner" style={{ marginTop: 12 }}>
              {sessionRewards.passedMockExam
                ? g(
                    child,
                    `🏆 כל הכבוד ${child.name}! עברת את סף המעבר (${MOCK_EXAM_PASS_SCORE}+) וזכית בתג מוכנות למבחן!`,
                    `🏆 כל הכבוד ${child.name}! עברת את סף המעבר (${MOCK_EXAM_PASS_SCORE}+) וזכית בתג מוכנות למבחן!`
                  )
                : g(
                    child,
                    `📝 סף המעבר במבחן הדמה הוא ${MOCK_EXAM_PASS_SCORE}. עבור על התחקור למטה, תרגל את השאלות שפספסת ונסה שוב כדי להשלים את המבחן!`,
                    `📝 סף המעבר במבחן הדמה הוא ${MOCK_EXAM_PASS_SCORE}. עברי על התחקור למטה, תרגלי את השאלות שפספסת ונסי שוב כדי להשלים את המבחן!`
                  )}
            </div>
          )}

          {/* DETAILED MISTAKE-BY-MISTAKE SOLUTION FEEDBACK AFTER EXAMS */}
          {isMockExam && wrongReviewItems.length > 0 && (
            <div className="exam-review-panel">
              <h3>📝 משוב מפורט ודרך הפתרון הנכונה לשאלות שדורשות חיזוק ({wrongReviewItems.length})</h3>
              <p className="muted-note">
                {g(
                  child,
                  'עבור על כל שאלה שבה טעית — כך תדע בדיוק מה היה צריך לעשות ותשלוט בחומר ב-100%!',
                  'עברי על כל שאלה שבה טעית — כך תדעי בדיוק מה היה צריך לעשות ותשלטי בחומר ב-100%!'
                )}
              </p>
              <div className="exam-review-list">
                {wrongReviewItems.map((item, idx) => {
                  const isItemMath = item.question.subject === 'math' || item.question.subject === 'geometry';
                  return (
                    <div key={`${item.question.id}-${idx}`} className="exam-review-item">
                      <div className="exam-review-q">
                        <span className="exam-review-num">שאלה {item.questionNumber ?? idx + 1}</span>
                        <strong>
                          <BidiMathText text={resolveGenderedHebrew(item.question.promptHe, child)} separateEquations={false} />
                        </strong>
                        {item.question.stimulus && (
                          <div className="exam-review-stim" dir={item.question.stimulusDir || 'ltr'}>
                            {item.question.stimulusDir === 'rtl' ? (
                              <BidiMathText text={resolveGenderedHebrew(item.question.stimulus, child)} />
                            ) : isItemMath ? (
                              <BidiMathText text={item.question.stimulus} separateEquations={false} />
                            ) : (
                              item.question.stimulus
                            )}
                          </div>
                        )}
                      </div>
                      <div className="exam-review-compare">
                        <div className="review-ans wrong">
                          <span>❌ מה ענית:</span>
                          <strong dir="auto">
                            {item.outcome === 'dont-know' ? (
                              g(child, 'בחרתי "לא יודע"', 'בחרתי "לא יודעת"')
                            ) : item.userAnswer ? (
                              isItemMath ? (
                                <BidiMathText text={item.userAnswer} separateEquations={false} />
                              ) : (
                                item.userAnswer
                              )
                            ) : (
                              '—'
                            )}
                          </strong>
                        </div>
                        <div className="review-ans correct">
                          <span>✅ התשובה הנכונה:</span>
                          <strong dir="auto">
                            {isItemMath ? (
                              <BidiMathText text={item.question.correctAnswer} separateEquations={false} />
                            ) : (
                              item.question.correctAnswer
                            )}
                          </strong>
                        </div>
                      </div>
                      <div className="exam-review-steps">
                        <strong>💡 מה היה צריך לעשות ומה הדרך הנכונה לפתרון:</strong>
                        <ol>
                          {(item.question.explanationSteps || []).map((st, sIdx) => (
                            <li key={sIdx}>
                              <BidiMathText text={resolveGenderedHebrew(st, child)} />
                            </li>
                          ))}
                        </ol>
                        {item.question.hints?.[0] && (
                          <div className="exam-review-tip">
                            ✨ טיפ לזכור לפעם הבאה:{' '}
                            <BidiMathText
                              text={sanitizeHintNoSpoiler(item.question.hints[0], item.question.correctAnswer, child)}
                              separateEquations={false}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {isMockExam && wrongReviewItems.length === 0 && (
            <div className="info-banner" style={{ marginTop: 12 }}>
              🏆{' '}
              {g(
                child,
                `מדהים ${child.name}! ענית נכון על כל השאלות במבחן — 100 מושלם!`,
                `מדהימה ${child.name}! ענית נכון על כל השאלות במבחן — 100 מושלם!`
              )}
            </div>
          )}

          <div className="celebration-actions">
            {!isDiagnostic && !isMockExam && !sessionRewards.meetsEffortThreshold && finishedTopic && (
              <button
                type="button"
                className="btn btn-accent btn-lg"
                onClick={() => setShowLesson(true)}
              >
                <GraduationCap size={18} />{' '}
                {g(child, 'פתח שיעור מודרך בנושא', 'פתחי שיעור מודרך בנושא')}
              </button>
            )}
            {missedQuestions.length > 0 && onRetryMissed && !isDiagnostic && !isHebrewKinder && (
              <button
                type="button"
                className="btn btn-accent btn-lg"
                onClick={() => onRetryMissed(missedQuestions)}
              >
                <RefreshCw size={18} />{' '}
                {g(
                  child,
                  `תרגל שוב את ${missedQuestions.length} השאלות לחיזוק`,
                  `תרגלי שוב את ${missedQuestions.length} השאלות לחיזוק`
                )}
              </button>
            )}
            <button type="button" className="btn btn-primary btn-lg" onClick={onExit}>
              {isDiagnostic ? 'צפייה במסלול האישי שלי ←' : isMockExam ? 'חזרה למסך המבחן ←' : 'חזרה למסך הבית ←'}
            </button>
          </div>
        </div>
        {showLesson && finishedTopic && (
          <GuidedLessonModal
            child={child}
            initialSubject={finishedTopic.subject}
            initialTopic={finishedTopic}
            englishAccent={englishAccent}
            soundEnabled={soundEnabled}
            ctaLabel="חזרה לתוצאות ←"
            onClose={() => setShowLesson(false)}
            onStartTopicPractice={() => setShowLesson(false)}
          />
        )}
      </div>
    );
  }

  // ---------- ACTIVE QUESTION VIEW ----------
  return (
    <div className={`arena-page ${isHebrewKinder ? 'kinder-arena' : ''} ${showScratchpad ? 'arena-wide' : ''}`}>
      <header className="arena-topbar">
        <div className="topbar-nav-group">
          <button
            type="button"
            className="btn btn-outline btn-sm btn-home-switch"
            onClick={() => {
              stopSpeaking();
              onSwitchChild();
            }}
            title="חזרה לתפריט הראשי לבחירת ילד"
          >
            <Home size={16} /> החלף ילד
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={handleSaveAndExit}>
            {isDiagnostic || onSaveProgressAndExit ? <Save size={15} /> : <ArrowRight size={16} />}{' '}
            {isDiagnostic || onSaveProgressAndExit ? 'שמור וצא' : 'חזרה'}
          </button>
        </div>

        <div className="arena-progress-wrap">
          <div className="arena-title-line">
            <span>
              {isDiagnostic
                ? `🧭 ${isHebrewKinder ? 'מִשְׂחַק הֶכֵּרוּת' : 'אבחון היכרות'} — ${subjectLabel(mode.subject)}`
                : isMockExam
                  ? `🎯 מבחן דמה: ${mode.title}`
                  : isReinforcementStep
                    ? '🔄 שאלת חיזוק דומה (לביטחון!)'
                    : mode.type === 'exam-practice' && !mode.examId
                      ? mode.title
                      : currentTopic?.title || subjectLabel(mode.subject)}
            </span>
            <strong dir="ltr">
              {Math.min(stepIndex + 1, targetTotal)} / {targetTotal}
            </strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="arena-tools">
          {isMathOrGeo && !isHebrewKinder && (
            <button
              type="button"
              className={`btn btn-sm ${showScratchpad ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => setShowScratchpad((v) => !v)}
            >
              <PenTool size={15} /> לוח טיוטה
            </button>
          )}
          {!isDiagnostic && !isMockExam && currentTopic && (
            <>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setShowLesson(true)}>
                <GraduationCap size={15} /> מדריך לנושא
              </button>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setShowSummary(true)}>
                <BookOpen size={15} /> דף סיכום
              </button>
            </>
          )}
        </div>
      </header>

      <div className={`arena-layout ${showScratchpad ? 'with-scratchpad' : ''}`}>
        <main className="question-card">
          <div className="question-meta-strip">
            <span className="grade-pill">{gradeLabel(question.grade)}</span>
            {question.isAiGenerated && (
              <span className="ai-pill">
                {mode.type === 'exam-practice' && !mode.examId ? '✨ תרגול AI אישי' : '✨ מותאם למבחן'}
              </span>
            )}
            {isReinforcementStep && <span className="reinforce-pill">🔄 שאלת חיזוק</span>}
            {isMockExam && mockSavedNotice && (
              <span className="grade-pill" role="status" aria-live="polite">
                {mockSavedNotice}
              </span>
            )}
          </div>

          {/* Reading Comprehension Passage */}
          {question.passage && (
            <article className="reading-passage" dir="ltr">
              <div className="passage-header">
                <h3>{question.passage.title}</h3>
                <div className="audio-btn-group">
                  <button
                    type="button"
                    className="btn btn-soft btn-xs"
                    disabled={!soundEnabled}
                    onClick={() => {
                      if (!soundEnabled) return;
                      cancelMixedSpeech();
                      speakEnglish(
                        `${question.passage!.title}. ${question.passage!.paragraphs.join(' ')}`,
                        englishAccent,
                        false
                      );
                    }}
                  >
                    <Volume2 size={15} /> הקרא סיפור
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft btn-xs"
                    disabled={!soundEnabled}
                    onClick={() => {
                      if (!soundEnabled) return;
                      cancelMixedSpeech();
                      speakEnglish(
                        `${question.passage!.title}. ${question.passage!.paragraphs.join(' ')}`,
                        englishAccent,
                        true
                      );
                    }}
                  >
                    🐢 לאט
                  </button>
                  <StopSpeechButton size="xs" label="עצור" />
                </div>
              </div>
              {question.passage.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </article>
          )}

          {/* Big Friendly Visual Emoji for Tehila's Kindergarten Reading */}
          {question.visualEmoji && (
            <div className="kinder-visual-hero" aria-hidden="true">
              <span>{question.visualEmoji}</span>
            </div>
          )}

          {/* Zero-Reading Visual Gesture Guide Strip for Tehila */}
          {isHebrewKinder && phase === 'answering' && (
            <div
              className="kinder-gesture-guide"
              role="button"
              tabIndex={0}
              onClick={() => soundEnabled && question.audioHe && speakHebrew(question.audioHe, false)}
              onKeyDown={(e) => e.key === 'Enter' && soundEnabled && question.audioHe && speakHebrew(question.audioHe, false)}
              title="לחצי כדי לשמוע שוב"
            >
              <div className="gesture-steps-icons">
                {question.kind === 'letter-trace' ? (
                  <>
                    <span>✍️ 👆</span>
                    <span className="gesture-arrow">←</span>
                    <span>🅰️</span>
                    <span className="gesture-arrow">←</span>
                    <span>✨</span>
                  </>
                ) : question.kind === 'word-tiles' ? (
                  <>
                    <span>👂</span>
                    <span className="gesture-arrow">←</span>
                    <span>👆 🟦 🟦</span>
                    <span className="gesture-arrow">←</span>
                    <span>⭐</span>
                  </>
                ) : (
                  <>
                    <span>👂 🔊</span>
                    <span className="gesture-arrow">←</span>
                    <span>👀</span>
                    <span className="gesture-arrow">←</span>
                    <span>👆 ⭐</span>
                  </>
                )}
              </div>
              <small className="kinder-adult-caption">
                {question.kind === 'letter-trace'
                  ? 'העבירי אצבע לאורך האות ואז לחצי סיימתי'
                  : question.kind === 'word-tiles'
                    ? 'לחצי על האותיות למטה לפי הסדר'
                    : 'הקשיבי ובחרי את התשובה הנכונה'}
              </small>
            </div>
          )}

          {/* Hebrew Voice Replay Bar for Tehila */}
          {question.audioHe && (
            <div className="audio-controls-bar center">
              <button
                type="button"
                className="btn btn-primary btn-lg kinder-listen-hero-btn"
                disabled={!soundEnabled}
                onClick={() => {
                  if (!soundEnabled) return;
                  cancelMixedSpeech();
                  speakHebrew(question.audioHe!, false);
                }}
              >
                <Volume2 size={24} /> הַקְשִׁיבִי שׁוּב 🔊
              </button>
              <button
                type="button"
                className="btn btn-soft"
                disabled={!soundEnabled}
                onClick={() => {
                  if (!soundEnabled) return;
                  cancelMixedSpeech();
                  speakHebrew(question.audioHe!, true);
                }}
              >
                🐢 לְאַט
              </button>
              <StopSpeechButton size="md" label="עֲצוֹר" />
            </div>
          )}

          {/* Prompt (Strict RTL Hebrew prose + LTR isolated math expressions, including Kindergarten math!) */}
          <h2 className={`question-prompt ${isHebrewKinder ? 'kinder-prompt-sub' : ''}`}>
            {isMathOrGeo ? (
              <BidiMathText text={resolveGenderedHebrew(question.promptHe, child)} separateEquations={false} />
            ) : (
              resolveGenderedHebrew(question.promptHe, child)
            )}
          </h2>

          {/* Stimulus (English sentence, Big Hebrew Nikud Word, or Math formula strictly LTR with stacked fractions!) */}
          {question.stimulus && (
            <div
              className={`question-stimulus ${isHebrewKinder ? 'kinder-stimulus' : ''}`}
              dir={question.stimulusDir || 'ltr'}
            >
              {question.stimulusDir === 'rtl' ? (
                isMathOrGeo ? (
                  <BidiMathText text={resolveGenderedHebrew(question.stimulus, child)} />
                ) : (
                  resolveGenderedHebrew(question.stimulus, child)
                )
              ) : isMathOrGeo ? (
                <BidiMathText text={question.stimulus} separateEquations={false} />
              ) : (
                question.stimulus
              )}
            </div>
          )}

          {/* Audio Player for English (Zero-Spoiler blank-pause while answering; full sentence after answering!) */}
          {safeEnglishAudio && (
            <div className="audio-controls-stack">
              <div className="audio-controls-bar">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!soundEnabled}
                  onClick={() => {
                    if (!soundEnabled) return;
                    cancelMixedSpeech();
                    speakEnglish(safeEnglishAudio.text, englishAccent, false);
                  }}
                >
                  <Volume2 size={18} />{' '}
                  {phase === 'feedback' && /__+/.test(question.stimulus || '')
                    ? 'השמע משפט מלא באנגלית'
                    : 'השמע באנגלית'}
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  disabled={!soundEnabled}
                  onClick={() => {
                    if (!soundEnabled) return;
                    cancelMixedSpeech();
                    speakEnglish(safeEnglishAudio.text, englishAccent, true);
                  }}
                >
                  🐢 השמע לאט וברור
                </button>
                <StopSpeechButton size="sm" label="עצור הקראה" />
              </div>
              {safeEnglishAudio.isBlanked && (
                <div className="audio-blank-hint">
                  ✨ ההקראה מדלגת על המילה החסרה עם השהיה קצרה כדי שתשימו לב לרווח
                </div>
              )}
            </div>
          )}

          {/* Math & Geometry SVG Diagram */}
          {question.diagram && <MathDiagram diagram={question.diagram} />}

          {/* ANSWER INTERACTION AREA */}
          {phase === 'answering' && (
            <div className="answer-area">
              {/* 0. Guided Hebrew Letter/Word Tracing (Tehila!) */}
              {question.kind === 'letter-trace' && question.traceTarget && (
                <LetterTracingPad
                  key={question.id}
                  text={question.traceTarget.text}
                  spokenText={question.traceTarget.letterName}
                  emoji={question.traceTarget.emoji}
                  subtitle={question.traceTarget.wordExample}
                  soundEnabled={soundEnabled}
                  onComplete={() => {
                    onRecordTracedLetter?.(question.traceTarget!.text);
                    recordOutcome('correct', question.traceTarget!.text);
                  }}
                />
              )}

              {/* 1. Multiple Choice / Listening MC */}
              {(question.kind === 'multiple-choice' || question.kind === 'listening-mc') && question.options && (
                <div className={`options-grid ${isHebrewKinder ? 'kinder-options' : ''}`}>
                  {question.options.map((opt, idx) => {
                    const isLtr = /^[A-Za-z0-9\-+/.<>=\s()'’‘?!:%]+$/.test(opt);
                    const displayOpt = isMathOrGeo ? opt : resolveGenderedHebrew(opt, child);
                    const allowKinderOptSpeak =
                      isHebrewKinder &&
                      (question.subject === 'math' ||
                        question.subSkill === 'rhyme' ||
                        question.subSkill === 'letter-to-pic' ||
                        question.topicId === 'heb-sentences-1');
                    const emojiMatch = isHebrewKinder
                      ? displayOpt.match(/^(\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}]*)\s*(.*)$/u)
                      : null;

                    return (
                      <div key={idx} className={`option-btn-shell ${isHebrewKinder ? 'kinder-opt-shell' : ''}`}>
                        <button
                          type="button"
                          className={`option-btn ${isHebrewKinder ? 'kinder-option-btn' : ''}`}
                          onClick={() => recordOutcome(checkAnswerValue(opt) ? 'correct' : 'wrong', opt)}
                        >
                          {!isHebrewKinder && (
                            <span className="opt-letter">{['א', 'ב', 'ג', 'ד'][idx] || idx + 1}</span>
                          )}
                          {emojiMatch ? (
                            <span className="kinder-opt-visual-stack">
                              <span className="kinder-opt-big-emoji">{emojiMatch[1]}</span>
                              {emojiMatch[2] && <span className="kinder-opt-word-sub">{emojiMatch[2]}</span>}
                            </span>
                          ) : (
                            <span className="opt-text" dir={isLtr ? 'ltr' : 'rtl'}>
                              {isMathOrGeo ? (
                                <BidiMathText text={opt} separateEquations={false} />
                              ) : (
                                <bdi dir={isLtr ? 'ltr' : 'auto'}>{displayOpt}</bdi>
                              )}
                            </span>
                          )}
                        </button>
                        {allowKinderOptSpeak && (
                          <button
                            type="button"
                            className="kinder-opt-speak-pill"
                            disabled={!soundEnabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!soundEnabled) return;
                              cancelMixedSpeech();
                              speakHebrew(displayOpt, false);
                            }}
                            title={g(child, 'שמע אפשרות זו', 'שמעי אפשרות זו')}
                            aria-label={`הקרא ${displayOpt}`}
                          >
                            <Volume2 size={16} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 2. Numeric or English Spelling Text Input */}
              {(question.kind === 'numeric-input' || question.kind === 'text-input') && (
                <div className="typed-answer-box">
                  <input
                    type="text"
                    inputMode={question.kind === 'numeric-input' ? 'decimal' : 'text'}
                    dir="ltr"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="big-answer-input"
                    placeholder={
                      question.kind === 'numeric-input' ? 'הקלידו את המספר...' : 'Type the English word...'
                    }
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmitTypedOrTiles()}
                    autoFocus
                  />
                  {question.kind === 'numeric-input' && (
                    <div className="mini-keypad" dir="ltr">
                      {['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', '.', '⌫'].map((key) => (
                        <button
                          key={key}
                          type="button"
                          className="keypad-btn"
                          onClick={() =>
                            key === '⌫' ? setInputVal((v) => v.slice(0, -1)) : setInputVal((v) => v + key)
                          }
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    disabled={!inputVal.trim()}
                    onClick={handleSubmitTypedOrTiles}
                  >
                    <Check size={18} /> {g(child, 'בדוק תשובה', 'בדקי תשובה')}
                  </button>
                </div>
              )}

              {/* 3. Word / Syllable Tiles Builder (English LTR or Hebrew RTL!) */}
              {question.kind === 'word-tiles' && question.tiles && (
                <div className="tiles-builder">
                  <div className="tiles-dropzone" dir={isHebrewKinder ? 'rtl' : 'ltr'}>
                    {selectedTiles.length === 0 ? (
                      <span className="tiles-placeholder">
                        {isHebrewKinder
                          ? 'לַחֲצִי עַל הָאוֹתִיּוֹת לְמַטָּה לְפִי הַסֵּדֶר...'
                          : 'לחצו על המילים למטה לפי הסדר הנכון...'}
                      </span>
                    ) : (
                      selectedTiles.map((tileIdx, pos) => (
                        <button
                          key={`${tileIdx}-${pos}`}
                          type="button"
                          className={`word-tile placed ${isHebrewKinder ? 'kinder-tile' : ''}`}
                          onClick={() => setSelectedTiles((prev) => prev.filter((_, p) => p !== pos))}
                        >
                          {question.tiles![tileIdx]}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="tiles-bank" dir={isHebrewKinder ? 'rtl' : 'ltr'}>
                    {question.tiles.map((word, idx) => {
                      const used = selectedTiles.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={used}
                          className={`word-tile ${used ? 'used' : ''} ${isHebrewKinder ? 'kinder-tile' : ''}`}
                          onClick={() => {
                            if (isHebrewKinder && soundEnabled) speakHebrew(word);
                            setSelectedTiles((prev) => [...prev, idx]);
                          }}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    disabled={selectedTiles.length !== question.tiles.length}
                    onClick={handleSubmitTypedOrTiles}
                  >
                    <Check size={18} />{' '}
                    {isHebrewKinder ? 'בִּדְקִי אֶת הַמִּלָּה! ✨' : g(child, 'בדוק את המשפט', 'בדקי את המשפט')}
                  </button>
                </div>
              )}

              {/* 4. Speaking Pronunciation Practice (Real PC / Android Mic + VU Meter + Playback!) */}
              {question.kind === 'speaking' && (
                <div className="speaking-box">
                  {speechMicEnabled && isSpeechRecognitionSupported() ? (
                    <>
                      <button
                        type="button"
                        className={`btn btn-lg ${isListeningMic ? 'btn-accent' : 'btn-primary'}`}
                        onClick={handleSpeakMic}
                      >
                        {isListeningMic ? <MicOff size={20} /> : <Mic size={20} />}
                        {isListeningMic
                          ? g(child, 'מקשיב לך עכשיו... (לחץ לסיום)', 'מקשיב לך עכשיו... (לחצי לסיום)')
                          : g(child, 'לחץ ואמור את המשפט באנגלית', 'לחצי ואמרי את המשפט באנגלית')}
                      </button>
                      {isListeningMic && (
                        <div className="mic-vu-wrap" aria-label="מד עוצמת קול המיקרופון">
                          <div className="mic-vu-bars">
                            {[0.25, 0.5, 0.85, 1, 0.75, 0.45, 0.25].map((w, idx) => (
                              <span
                                key={idx}
                                className="mic-vu-bar"
                                style={{ height: `${Math.max(8, Math.round(micLevel * w * 38) + 6)}px` }}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                      {micStatus && <div className="mic-status-note">{micStatus}</div>}
                      {micAudioUrl && !isListeningMic && (
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          disabled={!soundEnabled}
                          onClick={() => soundEnabled && playTrackedAudioUrl(micAudioUrl)}
                        >
                          <Volume2 size={16} /> {g(child, 'שמע את ההקלטה שלי', 'שמעי את ההקלטה שלי')}
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="muted-note">
                      {g(child, 'האזן למשפט ואמור אותו בקול רם בבית!', 'האזיני למשפט ואמרי אותו בקול רם בבית!')}
                    </p>
                  )}
                  {micError && <div className="inline-warn">{micError}</div>}
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => recordOutcome('correct', question.correctAnswer)}
                  >
                    ✓ תרגלתי את המשפט בקול רם!
                  </button>
                </div>
              )}

              {/* Tiered Non-Spoiling Hints Box */}
              {hintLevel > 0 && !isDiagnostic && !isMockExam && (
                <div className="hint-card">
                  <div className="hint-header">
                    <Lightbulb size={18} /> רמז {hintLevel} (מכוון את החשיבה בלי לגלות את התשובה!)
                  </div>
                  <p>
                    <BidiMathText text={safeHint1} separateEquations={false} />
                  </p>
                  {hintLevel === 2 && (
                    <p className="hint-second">
                      <BidiMathText text={safeHint2} separateEquations={false} />
                    </p>
                  )}
                </div>
              )}

              {/* Empathetic Helper Row: Hint + Guided Lesson + "I Don't Know" */}
              <div className="helper-row">
                {!isDiagnostic && !isMockExam && hintLevel < 2 && (
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => {
                      playSound('hint', soundEnabled);
                      const nextLevel = hintLevel < 2 ? ((hintLevel + 1) as 1 | 2) : 2;
                      setHintLevel(nextLevel);
                      if (isHebrewKinder && soundEnabled) {
                        speakHebrew(nextLevel === 1 ? safeHint1 : safeHint2);
                      }
                    }}
                  >
                    <Lightbulb size={16} /> {hintLevel === 0 ? 'אֶפְשָׁר רֶמֶז? 💡' : 'עוֹד רֶמֶז קָטָן'}
                  </button>
                )}

                {!isDiagnostic && !isMockExam && !isHebrewKinder && currentTopic && (
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => setShowLesson(true)}
                  >
                    <GraduationCap size={16} /> למד אותי את הנושא קודם
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-dontknow btn-sm"
                  onClick={() => recordOutcome('dont-know')}
                >
                  <HelpCircle size={16} />{' '}
                  {g(child, 'עוד לא למדתי / לא יודע', 'עוֹד לֹא לָמַדְתִּי / לֹא יוֹדַעַת')}
                </button>
              </div>
            </div>
          )}

          {/* FEEDBACK & STEP-BY-STEP VISUAL EXPLANATION (never shown mid-exam in mock-exam mode) */}
          {phase === 'feedback' && !isMockExam && (
            <div className={`feedback-panel ${outcome === 'correct' ? 'is-ok' : 'is-learn'}`}>
              <div className="feedback-headline">
                <span className="feedback-emoji">
                  {outcome === 'correct' ? '🌟' : outcome === 'dont-know' ? '💡' : '💛'}
                </span>
                <div>
                  <h3>{feedbackMsg}</h3>
                  {spokenHeard && (
                    <div className="heard-line" dir="ltr">
                      Heard: &ldquo;{spokenHeard}&rdquo;
                    </div>
                  )}
                  {outcome !== 'correct' && !isDiagnostic && (
                    <div className="correct-reveal">
                      התשובה הנכונה:{' '}
                      <strong dir={question.stimulusDir || 'auto'}>
                        {isMathOrGeo ? (
                          <BidiMathText text={question.correctAnswer} separateEquations={false} />
                        ) : (
                          <bdi dir="auto">{resolveGenderedHebrew(question.correctAnswer, child)}</bdi>
                        )}
                      </strong>
                      {chosenOption && outcome === 'wrong' && (
                        <span className="your-choice">
                          {' '}
                          (בחרת:{' '}
                          {isMathOrGeo ? (
                            <BidiMathText text={chosenOption} separateEquations={false} />
                          ) : (
                            <bdi dir="auto">{resolveGenderedHebrew(chosenOption, child)}</bdi>
                          )}
                          )
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!isDiagnostic && (
                <div className="explanation-steps">
                  <div className="exp-title-row">
                    <span className="exp-title">דרך הפתרון שלב אחר שלב:</span>
                    <div className="audio-btn-group">
                      <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        disabled={!soundEnabled}
                        onClick={() => speakMixedExplanation(question.explanationSteps)}
                      >
                        <Volume2 size={14} /> הקרא הסבר
                      </button>
                      <span
                        onClick={() => cancelMixedSpeech()}
                        style={{ display: 'inline-flex' }}
                      >
                        <StopSpeechButton size="xs" label="עצור" />
                      </span>
                    </div>
                  </div>
                  <ol>
                    {question.explanationSteps.map((st, idx) => (
                      <li key={idx}>
                        <BidiMathText text={resolveGenderedHebrew(st, child)} />
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* PROGRESSIVE "I STILL DIDN'T UNDERSTAND" ALTERNATIVE EXPLANATIONS */}
              {!isDiagnostic && altExplainLevel > 0 && (
                <div className="alt-explain-stack">
                  {altExplanations.slice(0, altExplainLevel).map((alt) => (
                    <div key={alt.id} className="alt-explain-card">
                      <div className="alt-explain-top">
                        <span className="alt-explain-badge">{alt.badge}</span>
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          disabled={!soundEnabled}
                          onClick={() => speakMixedExplanation([`${alt.title}. ${alt.body}`])}
                        >
                          <Volume2 size={13} /> הקרא
                        </button>
                      </div>
                      <h4>{alt.title}</h4>
                      {alt.body.split('\n').map((line, lineIdx) => (
                        <p key={lineIdx}>
                          <BidiMathText text={line} separateEquations />
                        </p>
                      ))}
                      {alt.miniExample && (
                        <div className="alt-mini-example">
                          <span className="alt-mini-label">{alt.miniExampleLabel || 'דוגמה פשוטה:'}</span>
                          <BidiMathText text={alt.miniExample} separateEquations />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* "I didn't understand — explain another way!" prominent empathetic button */}
              {!isDiagnostic && !isHebrewKinder && (
                <div className="still-unclear-bar">
                  {altExplainLevel < altExplanations.length && (
                    <button
                      type="button"
                      className="btn btn-still-unclear btn-sm"
                      onClick={() => {
                        playSound('hint', soundEnabled);
                        setAltExplainLevel((lvl) => (lvl < 2 ? ((lvl + 1) as 1 | 2) : 2));
                      }}
                    >
                      <HelpCircle size={16} />{' '}
                      {altExplainLevel === 0
                        ? '🤔 לא הבנתי — הסבר לי בדרך אחרת!'
                        : '💡 עדיין לא ברור? הסבר הכי פשוט שיש!'}
                    </button>
                  )}
                  {!isMockExam && currentTopic && (
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => setShowLesson(true)}
                    >
                      <GraduationCap size={16} /> פתח שיעור מלא בנושא הזה
                    </button>
                  )}
                </div>
              )}

              {aiExplain && (
                <div className="ai-explain-box">
                  <strong>✨ הסבר נוסף מותאם אישית:</strong>
                  <p>
                    <BidiMathText text={resolveGenderedHebrew(aiExplain, child)} />
                  </p>
                </div>
              )}

              <div className="feedback-actions">
                <button
                  type="button"
                  className={`btn btn-primary btn-lg ${isHebrewKinder ? 'kinder-pulse-go' : ''}`}
                  onClick={handleNext}
                >
                  {stepIndex + 1 >= targetTotal
                    ? isHebrewKinder
                      ? '🏆 לַפְּרָס שֶׁלִּי! ←'
                      : 'לְסִכּוּם הַתּוֹצָאוֹת ←'
                    : isHebrewKinder
                      ? '➡️ קָדִימָה! לַבָּא ←'
                      : 'לַשְּׁאֵלָה הַבָּאָה ←'}
                </button>

                {outcome !== 'correct' && !isDiagnostic && !isMockExam && !isReinforcementStep && canPracticeSimilar && (
                  <button type="button" className="btn btn-accent" onClick={handlePracticeSimilar}>
                    <RefreshCw size={16} /> {g(child, 'נסה שאלה דומה לחיזוק', 'נסי שאלה דומה לחיזוק')}
                  </button>
                )}

                {outcome !== 'correct' && !isDiagnostic && !isMockExam && geminiApiKey && !aiExplain && !isHebrewKinder && (
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={handleAskAi}
                    disabled={loadingAi}
                  >
                    <Sparkles size={15} /> {loadingAi ? 'מכין הסבר...' : 'בקש הסבר נוסף מ-AI'}
                  </button>
                )}
              </div>
            </div>
          )}
        </main>

        {showScratchpad && (
          <Scratchpad
            onClose={() => setShowScratchpad(false)}
            questionHint={`${question.promptHe}${question.stimulus ? ` — ${question.stimulus}` : ''}`}
          />
        )}
      </div>

      {showSummary && currentTopic && (
        <SummaryModal
          topic={currentTopic}
          englishAccent={englishAccent}
          onClose={() => setShowSummary(false)}
        />
      )}

      {showLesson && currentTopic && (
        <GuidedLessonModal
          child={child}
          initialSubject={currentTopic.subject}
          initialTopic={currentTopic}
          englishAccent={englishAccent}
          soundEnabled={soundEnabled}
          ctaLabel="חזרה לתרגול ←"
          onClose={() => setShowLesson(false)}
          onStartTopicPractice={() => {
            setShowLesson(false);
            if (phase === 'feedback' && !isDiagnostic && !isMockExam) {
              handlePracticeSimilar();
            }
          }}
        />
      )}
    </div>
  );
};
