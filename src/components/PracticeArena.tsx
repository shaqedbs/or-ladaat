import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  HelpCircle,
  Lightbulb,
  Mic,
  MicOff,
  PenTool,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { getTopicById } from '../data/curriculum';
import {
  DIAGNOSTIC_TOTAL_QUESTIONS,
  generateQuestionForTopic,
  getNextDiagnosticQuestion,
} from '../engine/diagnostic';
import { getExtraAiExplanation } from '../engine/gemini';
import type { ChildProfile, Question, Subject } from '../types';
import {
  g,
  getCorrectPraise,
  getDontKnowEmpathy,
  getWrongEmpathy,
  gradeEstimateDescription,
  gradeLabel,
  subjectLabel,
} from '../utils/hebrew';
import {
  compareSpokenEnglish,
  isSpeechRecognitionSupported,
  listenEnglishSpeech,
  playSound,
  speakEnglish,
} from '../utils/sound';
import { MathDiagram } from './MathDiagram';
import { Scratchpad } from './Scratchpad';
import { SummaryModal } from './SummaryModal';

export type ArenaMode =
  | { type: 'diagnostic'; subject: Subject }
  | { type: 'topic'; subject: Subject; topicId: string; isJourney?: boolean; count?: number }
  | { type: 'exam-practice'; subject: Subject; examId: string; title: string; questions: Question[] }
  | { type: 'mock-exam'; subject: Subject; examId: string; title: string; questions: Question[] };

interface PracticeArenaProps {
  child: ChildProfile;
  mode: ArenaMode;
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  speechMicEnabled: boolean;
  geminiApiKey: string;
  onDiagnosticAnswer: (subject: Subject, question: Question, outcome: 'correct' | 'wrong' | 'dont-know') => void;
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
    topicResults: Record<string, { correct: number; total: number; dontKnow: number }>;
  }) => void;
  onRetryMissed?: (missed: Question[]) => void;
  onExit: () => void;
}

export const PracticeArena: React.FC<PracticeArenaProps> = ({
  child,
  mode,
  soundEnabled,
  englishAccent,
  speechMicEnabled,
  geminiApiKey,
  onDiagnosticAnswer,
  onSessionComplete,
  onRetryMissed,
  onExit,
}) => {
  const isDiagnostic = mode.type === 'diagnostic';
  const isMockExam = mode.type === 'mock-exam';
  const targetTotal = isDiagnostic
    ? DIAGNOSTIC_TOTAL_QUESTIONS
    : mode.type === 'topic'
      ? mode.count || 7
      : mode.questions.length;

  const [question, setQuestion] = useState<Question>(() => {
    if (mode.type === 'diagnostic') {
      return getNextDiagnosticQuestion(child.diagnostics[mode.subject], child);
    }
    if (mode.type === 'topic') {
      return generateQuestionForTopic(mode.topicId, child.grade);
    }
    return mode.questions[0];
  });

  const [stepIndex, setStepIndex] = useState<number>(() =>
    mode.type === 'diagnostic' ? child.diagnostics[mode.subject].answers.length : 0
  );
  const [inputVal, setInputVal] = useState('');
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  // Feedback state
  const [phase, setPhase] = useState<'answering' | 'feedback' | 'reinforce' | 'finished'>('answering');
  const [outcome, setOutcome] = useState<'correct' | 'wrong' | 'dont-know' | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [chosenOption, setChosenOption] = useState<string | null>(null);

  // Speaking mic state
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [spokenHeard, setSpokenHeard] = useState('');
  const [micError, setMicError] = useState('');
  const stopMicRef = useRef<(() => void) | null>(null);

  // Optional AI explanation
  const [aiExplain, setAiExplain] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  // Session counters
  const startedAtRef = useRef(Date.now());
  const [correctCount, setCorrectCount] = useState(0);
  const [dontKnowCount, setDontKnowCount] = useState(0);
  const [missedQuestions, setMissedQuestions] = useState<Question[]>([]);
  const [topicResults, setTopicResults] = useState<Record<string, { correct: number; total: number; dontKnow: number }>>({});
  const [isReinforcementStep, setIsReinforcementStep] = useState(false);

  // Cleanup mic on unmount
  useEffect(() => {
    return () => {
      stopMicRef.current?.();
    };
  }, []);

  // Auto-play audio for listening-mc questions once per new question
  useEffect(() => {
    if (question.kind === 'listening-mc' && question.audioText && soundEnabled) {
      const t = setTimeout(() => speakEnglish(question.audioText!, englishAccent, false), 350);
      return () => clearTimeout(t);
    }
  }, [question.id, question.kind, question.audioText, englishAccent, soundEnabled]);

  const resetForNextQuestion = (nextQ: Question) => {
    stopMicRef.current?.();
    setQuestion(nextQ);
    setInputVal('');
    setSelectedTiles([]);
    setHintLevel(0);
    setPhase('answering');
    setOutcome(null);
    setFeedbackMsg('');
    setChosenOption(null);
    setSpokenHeard('');
    setMicError('');
    setAiExplain('');
  };

  const normalizeAns = (val: string) =>
    val
      .trim()
      .toLowerCase()
      .replace(/,/g, '')
      .replace(/\s+/g, ' ')
      .replace(/[.?!]$/g, '');

  const checkAnswerValue = (userAnswer: string): boolean => {
    const cleanUser = normalizeAns(userAnswer);
    const validList = [question.correctAnswer, ...(question.acceptedAnswers || [])].map(normalizeAns);
    if (validList.includes(cleanUser)) return true;
    // Also numeric equality (e.g. 4.5 == 4.50)
    const numU = Number(cleanUser);
    const numC = Number(normalizeAns(question.correctAnswer));
    if (!Number.isNaN(numU) && !Number.isNaN(numC) && Math.abs(numU - numC) < 1e-6) return true;
    return false;
  };

  const recordOutcome = (res: 'correct' | 'wrong' | 'dont-know', answerText?: string) => {
    setOutcome(res);
    setChosenOption(answerText ?? null);

    if (res === 'correct') {
      playSound('correct', soundEnabled);
      setFeedbackMsg(getCorrectPraise(child));
    } else if (res === 'dont-know') {
      playSound('hint', soundEnabled);
      setFeedbackMsg(
        isDiagnostic
          ? g(
              child,
              'תודה על הכנות! זה עוזר לי להכיר בדיוק מאיפה להתחיל איתך 🌟',
              'תודה על הכנות! זה עוזר לי להכיר בדיוק מאיפה להתחיל איתך 🌟'
            )
          : getDontKnowEmpathy(child)
      );
    } else {
      playSound('gentle-try', soundEnabled);
      setFeedbackMsg(
        isDiagnostic
          ? 'מעולה שניסית! נמשיך לשאלה הבאה כדי לדייק את המסלול שלך.'
          : getWrongEmpathy(child)
      );
    }

    // Don't double-count reinforcement questions toward main progress
    if (!isReinforcementStep) {
      if (isDiagnostic) {
        onDiagnosticAnswer(mode.subject, question, res);
      }
      if (res === 'correct') setCorrectCount((c) => c + 1);
      if (res === 'dont-know') setDontKnowCount((d) => d + 1);
      if (res !== 'correct') setMissedQuestions((m) => [...m, question]);

      setTopicResults((prev) => {
        const cur = prev[question.topicId] || { correct: 0, total: 0, dontKnow: 0 };
        return {
          ...prev,
          [question.topicId]: {
            correct: cur.correct + (res === 'correct' ? 1 : 0),
            total: cur.total + 1,
            dontKnow: cur.dontKnow + (res === 'dont-know' ? 1 : 0),
          },
        };
      });
    }

    setPhase('feedback');
  };

  const handleSubmitTypedOrTiles = () => {
    if (phase !== 'answering') return;
    if (question.kind === 'word-tiles' && question.tiles) {
      const built = selectedTiles.map((idx) => question.tiles![idx]).join(' ');
      if (!built) return;
      recordOutcome(checkAnswerValue(built) ? 'correct' : 'wrong', built);
      return;
    }
    if (!inputVal.trim()) return;
    recordOutcome(checkAnswerValue(inputVal) ? 'correct' : 'wrong', inputVal.trim());
  };

  const handleSpeakMic = () => {
    if (isListeningMic) {
      stopMicRef.current?.();
      setIsListeningMic(false);
      return;
    }
    setMicError('');
    setSpokenHeard('');
    setIsListeningMic(true);
    stopMicRef.current = listenEnglishSpeech(
      englishAccent,
      (res) => {
        setSpokenHeard(res.transcript);
        const cmp = compareSpokenEnglish(res.transcript, question.correctAnswer);
        recordOutcome(cmp.match ? 'correct' : 'wrong', res.transcript);
      },
      (errMsg) => setMicError(errMsg),
      () => setIsListeningMic(false)
    );
  };

  const handlePracticeSimilar = () => {
    const similar = generateQuestionForTopic(question.topicId, child.grade, question.subSkill);
    setIsReinforcementStep(true);
    resetForNextQuestion(similar);
  };

  const handleNext = () => {
    if (isReinforcementStep) {
      setIsReinforcementStep(false);
    }
    const nextIdx = isReinforcementStep ? stepIndex + 1 : stepIndex + 1;

    if (nextIdx >= targetTotal) {
      playSound('celebrate', soundEnabled);
      setPhase('finished');
      const durationSec = Math.max(15, Math.round((Date.now() - startedAtRef.current) / 1000));
      onSessionComplete({
        subject: mode.subject,
        modeType: mode.type,
        topicId: mode.type === 'topic' ? mode.topicId : undefined,
        examId: mode.type === 'exam-practice' || mode.type === 'mock-exam' ? mode.examId : undefined,
        correct: correctCount,
        total: targetTotal,
        dontKnow: dontKnowCount,
        durationSec,
        missedQuestions,
        topicResults,
      });
      return;
    }

    setStepIndex(nextIdx);

    if (mode.type === 'diagnostic') {
      // Child's diagnostic state has already been updated via onDiagnosticAnswer!
      const nextQ = getNextDiagnosticQuestion(child.diagnostics[mode.subject], child);
      resetForNextQuestion(nextQ);
    } else if (mode.type === 'topic') {
      const nextQ = generateQuestionForTopic(mode.topicId, child.grade);
      resetForNextQuestion(nextQ);
    } else {
      resetForNextQuestion(mode.questions[nextIdx]);
    }
  };

  const handleAskAi = async () => {
    if (!geminiApiKey || loadingAi) return;
    setLoadingAi(true);
    try {
      const text = await getExtraAiExplanation({ apiKey: geminiApiKey, child, question });
      setAiExplain(text);
    } catch {
      setAiExplain('לא הצלחנו להתחבר ל-AI כרגע, אבל ההסבר המובנה למעלה כבר מראה את כל הדרך!');
    } finally {
      setLoadingAi(false);
    }
  };

  const currentTopic = getTopicById(question.topicId);
  const progressPct = Math.min(100, Math.round((stepIndex / Math.max(1, targetTotal)) * 100));

  // ---------- FINISHED CELEBRATION VIEW ----------
  if (phase === 'finished') {
    const pct = Math.round((correctCount / Math.max(1, targetTotal)) * 100);
    const diagNow = child.diagnostics[mode.subject];
    return (
      <div className="arena-page">
        <div className="celebration-card">
          <div className="celebration-icon">{isDiagnostic ? '🧭' : pct >= 80 ? '🏆' : '🌟'}</div>
          <h1>
            {isDiagnostic
              ? g(child, `כל הכבוד ${child.name}! סיימת את אבחון ההיכרות!`, `כל הכבוד ${child.name}! סיימת את אבחון ההיכרות!`)
              : isMockExam
                ? `סיימנו את מבחן הדמה — ציון: ${pct}%!`
                : g(child, `איזה אלוף ${child.name}! סיימת את האימון!`, `איזו אלופה ${child.name}! סיימת את האימון!`)}
          </h1>

          {isDiagnostic ? (
            <div className="diag-result-box">
              <div className="diag-result-grade">
                רמה משוערת ב{subjectLabel(mode.subject)}:{' '}
                <strong>{gradeEstimateDescription(diagNow.currentEstGrade, child.grade)}</strong>
              </div>
              {diagNow.strengths.length > 0 && (
                <p>
                  <strong>💪 חוזקות שזיהינו:</strong> {diagNow.strengths.join(' · ')}
                </p>
              )}
              {diagNow.areasToGrow.length > 0 && (
                <p>
                  <strong>🌱 מה שנחזק ונצמיח ביחד:</strong> {diagNow.areasToGrow.join(' · ')}
                </p>
              )}
              <p className="diag-note">בניתי עבורך מפת מסע אישית שמתחילה בדיוק מהמקום שהכי מתאים לך!</p>
            </div>
          ) : (
            <div className="session-stats-grid">
              <div className="session-stat">
                <span>תשובות מדויקות</span>
                <strong>
                  {correctCount} / {targetTotal} ({pct}%)
                </strong>
              </div>
              <div className="session-stat">
                <span>מטבעות שהרווחת</span>
                <strong>🪙 +{Math.max(10, correctCount * 5 + 10)}</strong>
              </div>
              {dontKnowCount > 0 && (
                <div className="session-stat">
                  <span>אומץ לומר "לא יודע/ת"</span>
                  <strong>💡 {dontKnowCount} (למידה אמיתית!)</strong>
                </div>
              )}
            </div>
          )}

          <div className="celebration-actions">
            {missedQuestions.length > 0 && onRetryMissed && !isDiagnostic && (
              <button
                type="button"
                className="btn btn-accent btn-lg"
                onClick={() => onRetryMissed(missedQuestions)}
              >
                <RefreshCw size={18} /> תרגול ממוקד על {missedQuestions.length} השאלות לחיזוק
              </button>
            )}
            <button type="button" className="btn btn-primary btn-lg" onClick={onExit}>
              {isDiagnostic ? 'צפייה במסלול האישי שלי ←' : 'חזרה למסך הבית ←'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- ACTIVE QUESTION VIEW ----------
  return (
    <div className="arena-page">
      <header className="arena-topbar">
        <button type="button" className="btn btn-soft btn-sm" onClick={onExit}>
          <ArrowRight size={16} /> {isDiagnostic ? 'שמור וצא (אפשר להמשיך אחר כך)' : 'חזרה'}
        </button>

        <div className="arena-progress-wrap">
          <div className="arena-title-line">
            <span>
              {isDiagnostic
                ? `🧭 אבחון היכרות — ${subjectLabel(mode.subject)}`
                : isMockExam
                  ? `🎯 מבחן דמה: ${mode.title}`
                  : isReinforcementStep
                    ? '🔄 שאלת חיזוק דומה (לביטחון!)'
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
          {mode.subject === 'math' && (
            <button
              type="button"
              className={`btn btn-sm ${showScratchpad ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => setShowScratchpad((v) => !v)}
            >
              <PenTool size={15} /> לוח טיוטה
            </button>
          )}
          {!isDiagnostic && !isMockExam && currentTopic && (
            <button type="button" className="btn btn-soft btn-sm" onClick={() => setShowSummary(true)}>
              <BookOpen size={15} /> דף סיכום
            </button>
          )}
        </div>
      </header>

      <div className={`arena-layout ${showScratchpad ? 'with-scratchpad' : ''}`}>
        <main className="question-card">
          <div className="question-meta-strip">
            <span className="grade-pill">{gradeLabel(question.grade)}</span>
            {question.isAiGenerated && <span className="ai-pill">✨ מותאם למבחן</span>}
            {isReinforcementStep && <span className="reinforce-pill">🔄 שאלת חיזוק</span>}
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
                    onClick={() => speakEnglish(`${question.passage!.title}. ${question.passage!.paragraphs.join(' ')}`, englishAccent, false)}
                  >
                    <Volume2 size={15} /> הקרא סיפור
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft btn-xs"
                    onClick={() => speakEnglish(`${question.passage!.title}. ${question.passage!.paragraphs.join(' ')}`, englishAccent, true)}
                  >
                    🐢 לאט
                  </button>
                </div>
              </div>
              {question.passage.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </article>
          )}

          {/* Prompt */}
          <h2 className="question-prompt">{question.promptHe}</h2>

          {/* Stimulus (English sentence or Math formula) */}
          {question.stimulus && (
            <div className="question-stimulus" dir={question.stimulusDir || 'ltr'}>
              {question.stimulus}
            </div>
          )}

          {/* Audio Player for English */}
          {question.audioText && !question.passage && (
            <div className="audio-controls-bar">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => speakEnglish(question.audioText!, englishAccent, false)}
              >
                <Volume2 size={18} /> השמע באנגלית
              </button>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => speakEnglish(question.audioText!, englishAccent, true)}
              >
                🐢 השמע לאט וברור
              </button>
            </div>
          )}

          {/* Math & Geometry SVG Diagram */}
          {question.diagram && <MathDiagram diagram={question.diagram} />}

          {/* ANSWER INTERACTION AREA */}
          {phase === 'answering' && (
            <div className="answer-area">
              {/* 1. Multiple Choice / Listening MC */}
              {(question.kind === 'multiple-choice' || question.kind === 'listening-mc') && question.options && (
                <div className="options-grid">
                  {question.options.map((opt, idx) => {
                    const isLtr = /^[A-Za-z0-9\-+/.<>=\s()'?!:%]+$/.test(opt);
                    return (
                      <button
                        key={idx}
                        type="button"
                        className="option-btn"
                        onClick={() => recordOutcome(checkAnswerValue(opt) ? 'correct' : 'wrong', opt)}
                      >
                        <span className="opt-letter">{['א', 'ב', 'ג', 'ד'][idx] || idx + 1}</span>
                        <span className="opt-text" dir={isLtr ? 'ltr' : 'rtl'}>
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 2. Numeric or English Spelling Text Input */}
              {(question.kind === 'numeric-input' || question.kind === 'text-input') && (
                <div className="typed-answer-box">
                  <input
                    type={question.kind === 'numeric-input' ? 'text' : 'text'}
                    inputMode={question.kind === 'numeric-input' ? 'decimal' : 'text'}
                    dir="ltr"
                    className="big-answer-input"
                    placeholder={question.kind === 'numeric-input' ? 'הקלידו את המספר...' : 'Type the English word...'}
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
                    <Check size={18} /> בדוק תשובה
                  </button>
                </div>
              )}

              {/* 3. Word Tiles Sentence Builder */}
              {question.kind === 'word-tiles' && question.tiles && (
                <div className="tiles-builder">
                  <div className="tiles-dropzone" dir="ltr">
                    {selectedTiles.length === 0 ? (
                      <span className="tiles-placeholder">לחצו על המילים למטה לפי הסדר הנכון...</span>
                    ) : (
                      selectedTiles.map((tileIdx, pos) => (
                        <button
                          key={`${tileIdx}-${pos}`}
                          type="button"
                          className="word-tile placed"
                          onClick={() => setSelectedTiles((prev) => prev.filter((_, p) => p !== pos))}
                        >
                          {question.tiles![tileIdx]}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="tiles-bank" dir="ltr">
                    {question.tiles.map((word, idx) => {
                      const used = selectedTiles.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={used}
                          className={`word-tile ${used ? 'used' : ''}`}
                          onClick={() => setSelectedTiles((prev) => [...prev, idx])}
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
                    <Check size={18} /> בדוק את המשפט
                  </button>
                </div>
              )}

              {/* 4. Speaking Pronunciation Practice */}
              {question.kind === 'speaking' && (
                <div className="speaking-box">
                  {speechMicEnabled && isSpeechRecognitionSupported() ? (
                    <button
                      type="button"
                      className={`btn btn-lg ${isListeningMic ? 'btn-accent' : 'btn-primary'}`}
                      onClick={handleSpeakMic}
                    >
                      {isListeningMic ? <MicOff size={20} /> : <Mic size={20} />}
                      {isListeningMic ? 'מקשיב לך עכשיו... (לחצו לעצירה)' : 'לחצו ואמרו את המשפט באנגלית'}
                    </button>
                  ) : (
                    <p className="muted-note">האזינו למשפט ואמרו אותו בקול רם בבית!</p>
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

              {/* Tiered Hints Box */}
              {hintLevel > 0 && !isDiagnostic && !isMockExam && (
                <div className="hint-card">
                  <div className="hint-header">
                    <Lightbulb size={18} /> רמז {hintLevel}
                  </div>
                  <p>{question.hints[0]}</p>
                  {hintLevel === 2 && <p className="hint-second">{question.hints[1]}</p>}
                </div>
              )}

              {/* Empathetic Helper Row: Hint + "I Don't Know" */}
              <div className="helper-row">
                {!isDiagnostic && !isMockExam && hintLevel < 2 && (
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => {
                      playSound('hint', soundEnabled);
                      setHintLevel((h) => (h < 2 ? ((h + 1) as 1 | 2) : 2));
                    }}
                  >
                    <Lightbulb size={16} /> {hintLevel === 0 ? 'אפשר רמז?' : 'עוד רמז קטן'}
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-dontknow btn-sm"
                  onClick={() => recordOutcome('dont-know')}
                >
                  <HelpCircle size={16} /> {g(child, 'עוד לא למדתי / לא יודע', 'עוד לא למדתי / לא יודעת')}
                </button>
              </div>
            </div>
          )}

          {/* FEEDBACK & STEP-BY-STEP VISUAL EXPLANATION */}
          {phase === 'feedback' && (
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
                      <strong dir={question.stimulusDir || 'auto'}>{question.correctAnswer}</strong>
                      {chosenOption && outcome === 'wrong' && (
                        <span className="your-choice"> (בחרת: {chosenOption})</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!isDiagnostic && (
                <div className="explanation-steps">
                  <div className="exp-title">דרך הפתרון שלב אחר שלב:</div>
                  <ol>
                    {question.explanationSteps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ol>
                </div>
              )}

              {aiExplain && (
                <div className="ai-explain-box">
                  <strong>✨ הסבר נוסף מותאם אישית:</strong>
                  <p>{aiExplain}</p>
                </div>
              )}

              <div className="feedback-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={handleNext}>
                  {stepIndex + 1 >= targetTotal ? 'לסיכום התוצאות ←' : 'לשאלה הבאה ←'}
                </button>

                {outcome !== 'correct' && !isDiagnostic && !isMockExam && !isReinforcementStep && (
                  <button type="button" className="btn btn-accent" onClick={handlePracticeSimilar}>
                    <RefreshCw size={16} /> {g(child, 'נסה שאלה דומה לחיזוק', 'נסי שאלה דומה לחיזוק')}
                  </button>
                )}

                {outcome !== 'correct' && !isDiagnostic && geminiApiKey && !aiExplain && (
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

        {showScratchpad && <Scratchpad onClose={() => setShowScratchpad(false)} />}
      </div>

      {showSummary && currentTopic && (
        <SummaryModal
          topic={currentTopic}
          englishAccent={englishAccent}
          onClose={() => setShowSummary(false)}
        />
      )}
    </div>
  );
};
