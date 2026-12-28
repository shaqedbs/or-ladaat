import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Home,
  ListChecks,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTopicById, getTopicsBySubject } from '../data/curriculum';
import {
  buildCustomVocabDrillQuestions,
  buildMockExamQuestions,
  createExamPlan,
  matchTopicsFromSyllabus,
  MOCK_EXAM_PASS_SCORE,
  parseTeacherVocabList,
} from '../engine/examPrep';
import { analyzeExamSyllabusWithAI } from '../engine/gemini';
import type { ChildProfile, CurriculumTopic, ExamPlan, Question, Subject } from '../types';
import { daysUntil, formatHebrewDate, g, gradeLabel, resolveGenderedHebrew, subjectLabel } from '../utils/hebrew';
import { formatHebrewCalendarDate, getDefaultSchoolYearStartYear, getNextValidExamDateIso } from '../utils/hebrewCalendar';
import { isSoundEnabled, speakEnglish, stopSpeaking, subscribeSoundEnabled } from '../utils/sound';
import { BidiMathText } from './BidiMathText';
import { HebrewDateInput } from './HebrewDateInput';
import { StopSpeechButton } from './StopSpeechControl';
import { SummaryModal } from './SummaryModal';

function difficultyModeLabel(mode?: ExamPlan['difficultyMode']): string {
  if (mode === 'challenge') return 'רמת אתגר והעשרה';
  if (mode === 'grade') return 'רמת הכיתה בדיוק';
  return 'מותאם לרמה שלי';
}

interface ExamPrepViewProps {
  child: ChildProfile;
  subject: Subject;
  exams: ExamPlan[];
  schoolYearStartYear?: number;
  englishAccent: 'en-US' | 'en-GB';
  soundEnabled?: boolean;
  geminiApiKey: string;
  onSaveExam: (exam: ExamPlan) => void;
  onDeleteExam: (examId: string) => void;
  onStartExamPractice: (exam: ExamPlan, topicIds: string[], dayIndex?: number) => void;
  onStartExamVocabDrill?: (exam: ExamPlan, questions: Question[], dayIndex?: number) => void;
  onStartMockExam: (exam: ExamPlan, questions: Question[]) => void;
  onRetryMissed: (exam: ExamPlan, missed: Question[]) => void;
  onBack: () => void;
  onSwitchChild: () => void;
}

export const ExamPrepView: React.FC<ExamPrepViewProps> = ({
  child,
  subject,
  exams,
  schoolYearStartYear = getDefaultSchoolYearStartYear(),
  englishAccent,
  soundEnabled,
  geminiApiKey,
  onSaveExam,
  onDeleteExam,
  onStartExamPractice,
  onStartExamVocabDrill,
  onStartMockExam,
  onRetryMissed,
  onBack,
  onSwitchChild,
}) => {
  const [globalSoundEnabled, setGlobalSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  useEffect(() => subscribeSoundEnabled(setGlobalSoundEnabled), []);
  const effectiveSoundEnabled = soundEnabled ?? globalSoundEnabled;

  const myExams = exams
    .filter((e) => e.childId === child.id && e.subject === subject)
    .sort((a, b) => a.examDateIso.localeCompare(b.examDateIso));

  const [selectedExamId, setSelectedExamId] = useState<string | null>(myExams[0]?.id || null);
  const [creating, setCreating] = useState(myExams.length === 0);
  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  // Form state for new exam
  const [title, setTitle] = useState('');
  const [examKind, setExamKind] = useState<'school' | 'independent-summer'>('school');
  const [questionCount, setQuestionCount] = useState<number>(12);
  const [difficultyMode, setDifficultyMode] = useState<'adaptive' | 'grade' | 'challenge'>('adaptive');
  const [examDate, setExamDate] = useState(() => getNextValidExamDateIso(schoolYearStartYear, false, 5));
  const [syllabus, setSyllabus] = useState('');
  const [customVocabRaw, setCustomVocabRaw] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [aiStatus, setAiStatus] = useState('');
  const [formWarn, setFormWarn] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiCustomQs, setAiCustomQs] = useState<Question[]>([]);
  const [summaryTopic, setSummaryTopic] = useState<CurriculumTopic | null>(null);
  const [flashIdx, setFlashIdx] = useState(0);
  const [showFlashcards, setShowFlashcards] = useState(false);

  const allTopics = useMemo(
    () =>
      getTopicsBySubject(subject).filter((t) =>
        subject === 'math' && child.grade > 1 ? t.grade >= 2 : true
      ),
    [subject, child.grade]
  );

  const parsedVocab = useMemo(
    () => (subject === 'english' ? parseTeacherVocabList(customVocabRaw) : []),
    [subject, customVocabRaw]
  );

  const activeExam = myExams.find((e) => e.id === selectedExamId) || myExams[0] || null;
  const showCreateForm = creating || !activeExam;

  const toggleTopic = (tid: string) => {
    setFormWarn('');
    setSelectedTopics((prev) => (prev.includes(tid) ? prev.filter((x) => x !== tid) : [...prev, tid]));
  };

  const handleSmartMatch = () => {
    setFormWarn('');
    const matched = matchTopicsFromSyllabus(subject, syllabus, child.grade);
    if (matched.length > 0) {
      setSelectedTopics(matched);
      const names = matched.map((id) => getTopicById(id)?.title).filter(Boolean).join(' · ');
      setAiStatus(
        g(
          child,
          `✅ זוהו בדיוק ${matched.length} נושאים מתאימים: ${names}. בדוק ואשר למטה (אפשר להוסיף או להסיר בלחיצה)!`,
          `✅ זוהו בדיוק ${matched.length} נושאים מתאימים: ${names}. בדקי ואשרי למטה (אפשר להוסיף או להסיר בלחיצה)!`
        )
      );
    } else {
      setAiStatus(
        g(
          child,
          'לא זוהה שם נושא מדויק בטקסט — סמן למטה בדיוק את הנושאים שבמבחן (או הדבק רשימת מילים מהמורה באנגלית).',
          'לא זוהה שם נושא מדויק בטקסט — סמני למטה בדיוק את הנושאים שבמבחן (או הדביקי רשימת מילים מהמורה באנגלית).'
        )
      );
    }
  };

  const handleAiAnalyze = async () => {
    if (!geminiApiKey || !syllabus.trim() || aiLoading) return;
    aiAbortRef.current?.abort();
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    setAiLoading(true);
    setAiStatus('מנתח את חומר המבחן ויוצר שאלות מותאמות...');
    try {
      const res = await analyzeExamSyllabusWithAI({
        apiKey: geminiApiKey,
        subject,
        grade: child.grade,
        gender: child.gender,
        syllabusText: syllabus,
        signal: ctrl.signal,
      });
      if (ctrl.signal.aborted) return;
      if (res.matchedTopicIds.length > 0) {
        setSelectedTopics(res.matchedTopicIds);
      }
      setAiCustomQs(res.customQuestions);
      setAiStatus(
        `✨ מעולה! ${resolveGenderedHebrew(res.studyTipHe, child)} (נוצרו גם ${res.customQuestions.length} שאלות מותאמות במיוחד לחומר שלך!)`
      );
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setAiStatus(e instanceof Error ? e.message : 'שגיאה בניתוח AI — אפשר להשתמש בזיהוי החכם המובנה.');
    } finally {
      if (!ctrl.signal.aborted) setAiLoading(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const autoTopics =
      selectedTopics.length > 0
        ? selectedTopics
        : matchTopicsFromSyllabus(subject, syllabus, child.grade);

    if (autoTopics.length === 0 && parsedVocab.length === 0 && aiCustomQs.length === 0) {
      setFormWarn(
        g(
          child,
          'כדי שהמבחן יתרגל בדיוק את החומר הנכון (בלי נושאים לא קשורים), סמן לפחות נושא אחד מהרשימה למטה או הדבק מילים מהמורה!',
          'כדי שהמבחן יתרגל בדיוק את החומר הנכון (בלי נושאים לא קשורים), סמני לפחות נושא אחד מהרשימה למטה או הדביקי מילים מהמורה!'
        )
      );
      return;
    }

    const plan = createExamPlan({
      childId: child.id,
      subject,
      title: title || `מבחן ב${subjectLabel(subject)}`,
      examDateIso: examDate,
      examKind,
      questionCount,
      difficultyMode,
      syllabusText: syllabus,
      topicIds: autoTopics,
      customVocabWords: parsedVocab,
      createdBy: 'child',
      customAiQuestions: aiCustomQs,
    });
    onSaveExam(plan);
    setSelectedExamId(plan.id);
    setCreating(false);
    setTitle('');
    setSyllabus('');
    setCustomVocabRaw('');
    setSelectedTopics([]);
    setAiCustomQs([]);
    setAiStatus('');
    setFormWarn('');
  };

  const activeCustomWords = activeExam?.customVocabWords || [];

  return (
    <div className="subpage-wrap">
      <header className="subpage-header">
        <div className="topbar-nav-group">
          <button type="button" className="btn btn-outline btn-sm btn-home-switch" onClick={onSwitchChild}>
            <Home size={16} /> החלף ילד
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
            <ArrowRight size={16} /> חזרה למסך הבית
          </button>
        </div>
        <div className="subpage-title">
          <Target size={22} />
          <h1>מתכוננים למבחן — {subjectLabel(subject)}</h1>
        </div>
        {myExams.length > 0 && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreating((v) => !v)}>
            <Plus size={16} /> {showCreateForm ? 'הצג מבחנים קיימים' : 'מבחן חדש'}
          </button>
        )}
      </header>

      <main className="subpage-main">
        {/* Existing exams tabs */}
        {myExams.length > 0 && !showCreateForm && (
          <div className="exam-tabs-row">
            {myExams.map((ex) => {
              const left = daysUntil(ex.examDateIso);
              return (
                <button
                  key={ex.id}
                  type="button"
                  className={`exam-tab-pill ${activeExam?.id === ex.id ? 'active' : ''}`}
                  onClick={() => {
                    stopSpeaking();
                    setSelectedExamId(ex.id);
                    setShowFlashcards(false);
                    setExpandedReviewId(null);
                  }}
                >
                  <span>
                    {ex.examKind === 'independent-summer' ? '☀️ ' : ''}
                    {ex.title}
                  </span>
                  <small>{left > 0 ? `עוד ${left} ימים` : left === 0 ? 'היום!' : 'זמין לביצוע'}</small>
                </button>
              );
            })}
          </div>
        )}

        {/* CREATE NEW EXAM PLAN */}
        {showCreateForm && (
          <form className="card-panel exam-form" onSubmit={handleCreateSubmit}>
            <h2>
              {g(
                child,
                `בוא נבנה תוכנית הכנה מנצחת למבחן, ${child.name}!`,
                `בואי נבנה תוכנית הכנה מנצחת למבחן, ${child.name}!`
              )}
            </h2>
            <p className="muted-note">
              {g(
                child,
                'בחר סוג מבחן (שנת הלימודים או מבחן עצמאי לחופשת הקיץ), בחר תאריך ואשר את הנושאים — האפליקציה תכין אותך ותבדוק את התשובות עם ציון והסבר מפורט!',
                'בחרי סוג מבחן (שנת הלימודים או מבחן עצמאי לחופשת הקיץ), בחרי תאריך ואשרי את הנושאים — האפליקציה תכין אותך ותבדוק את התשובות עם ציון והסבר מפורט!'
              )}
            </p>

            {/* School Year vs Summer/Independent Exam Switch */}
            <div className="exam-kind-switch">
              <button
                type="button"
                className={`seg-btn ${examKind === 'school' ? 'active' : ''}`}
                onClick={() => setExamKind('school')}
              >
                🏫 מבחן בית ספר (שנת הלימודים 1.9 – 30.6)
              </button>
              <button
                type="button"
                className={`seg-btn ${examKind === 'independent-summer' ? 'active' : ''}`}
                onClick={() => setExamKind('independent-summer')}
              >
                ☀️ מבחן עצמאי / חזרה לחופשת הקיץ
              </button>
            </div>

            <div className="form-grid-2">
              <div className="games-stack" style={{ gap: 12 }}>
                <label className="field-label">
                  שם המבחן
                  <input
                    type="text"
                    className="text-input"
                    placeholder={
                      subject === 'math'
                        ? 'למשל: מבחן בשברים, סדר פעולות ואחוזים'
                        : subject === 'geometry'
                          ? 'למשל: מבחן בזוויות, משולשים ושטחים'
                          : 'למשל: מבחן מילים ו-Past Simple'
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </label>

                <div className="form-grid-2">
                  <label className="field-label">
                    כמות שאלות במבחן
                    <select
                      className="text-input"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                    >
                      <option value={8}>8 שאלות (קצר)</option>
                      <option value={12}>12 שאלות (מומלץ)</option>
                      <option value={16}>16 שאלות (מקיף)</option>
                      <option value={20}>20 שאלות (מלא)</option>
                    </select>
                  </label>
                  <label className="field-label">
                    רמת המבחן
                    <select
                      className="text-input"
                      value={difficultyMode}
                      onChange={(e) => setDifficultyMode(e.target.value as 'adaptive' | 'grade' | 'challenge')}
                    >
                      <option value="adaptive">מותאם לרמה שלי (מומלץ)</option>
                      <option value="grade">רמת הכיתה בדיוק</option>
                      <option value="challenge">רמת אתגר והעשרה</option>
                    </select>
                  </label>
                </div>

                <div className="info-banner" style={{ marginTop: 2 }}>
                  🔒 <strong>תנאי מבחן הדמה:</strong> רמה נבחרת — <strong>{difficultyModeLabel(difficultyMode)}</strong> · סף הצלחה:{' '}
                  <strong>{MOCK_EXAM_PASS_SCORE}+</strong> · ללא רמזים ובדיקה רק בסיום (עם תחקור מלא ופתרונות מיד לאחר ההגשה).
                </div>
              </div>

              <HebrewDateInput
                valueIso={examDate}
                onChangeIso={setExamDate}
                schoolYearStartYear={schoolYearStartYear}
                allowSummer={examKind === 'independent-summer'}
                label="תאריך המבחן (לוח עברי / לועזי)"
              />
            </div>

            <label className="field-label">
              מה החומר למבחן? (כתבו בחופשיות — האפליקציה תזהה בדיוק את הנושאים ותציג לכם לאישור)
              <textarea
                className="text-area"
                rows={3}
                placeholder={
                  subject === 'math'
                    ? 'למשל: חיבור וחיסור שברים, סדר פעולות חשבון, אחוזים...'
                    : subject === 'geometry'
                      ? 'למשל: זוויות, שטח משולש, היקף מלבן, נפח תיבה...'
                      : 'למשל: Past Simple, השוואת תארים, הבנת הנקרא...'
                }
                value={syllabus}
                onChange={(e) => setSyllabus(e.target.value)}
              />
            </label>

            <div className="syllabus-match-actions">
              <button type="button" className="btn btn-soft btn-sm" onClick={handleSmartMatch} disabled={!syllabus.trim()}>
                🔍 זהה נושאים מדויקים מהטקסט
              </button>
              {geminiApiKey && (
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={handleAiAnalyze}
                  disabled={!syllabus.trim() || aiLoading}
                >
                  <Sparkles size={15} /> {aiLoading ? 'מנתח...' : 'נתח וצור שאלות מותאמות ב-AI'}
                </button>
              )}
            </div>

            {aiStatus && <div className="info-banner">{aiStatus}</div>}

            {/* TEACHER ENGLISH WORD LIST INPUT */}
            {subject === 'english' && (
              <div className="teacher-vocab-box">
                <label className="field-label">
                  <span>📝 מחברת מילים מהמורה למבחן באנגלית (אופציונלי — נתרגל ונכתיב <strong>רק</strong> את המילים האלה!)</span>
                  <textarea
                    className="text-area"
                    rows={4}
                    dir="auto"
                    placeholder={'הדביקו שורה לכל מילה, למשל:\nlibrary - ספרייה\nimportant - חשוב\nremember - לזכור\nאו פשוט רשימת מילים באנגלית מופרדת בפסיקים: apple, morning, family'}
                    value={customVocabRaw}
                    onChange={(e) => {
                      setCustomVocabRaw(e.target.value);
                      setFormWarn('');
                    }}
                  />
                </label>
                {parsedVocab.length > 0 && (
                  <div className="parsed-vocab-preview">
                    <strong>✅ נקלטו {parsedVocab.length} מילות מבחן מהמורה:</strong>
                    <div className="chip-row">
                      {parsedVocab.slice(0, 14).map((w) => (
                        <span key={w.en} className="vocab-preview-chip">
                          <span dir="ltr">{w.en}</span>
                          {w.he ? ` — ${w.he}` : ''}
                        </span>
                      ))}
                      {parsedVocab.length > 14 && <span className="vocab-preview-chip">+{parsedVocab.length - 14} נוספות</span>}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="topic-picker-section">
              <div className="topic-picker-head">
                <h3>
                  <ListChecks size={18} /> אשרו בדיוק אילו נושאים יהיו במבחן ({selectedTopics.length} נבחרו):
                </h3>
                {selectedTopics.length > 0 && (
                  <button type="button" className="btn btn-soft btn-sm" onClick={() => setSelectedTopics([])}>
                    נקה בחירה
                  </button>
                )}
              </div>
              <div className="topic-chips-grid">
                {allTopics.map((t) => {
                  const active = selectedTopics.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`topic-check-chip ${active ? 'selected' : ''}`}
                      onClick={() => toggleTopic(t.id)}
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

            {formWarn && <div className="inline-warn">{formWarn}</div>}

            <div className="form-submit-row">
              <button type="submit" className="btn btn-primary btn-lg">
                🎯 בנה לי תוכנית הכנה למבחן!
              </button>
              {myExams.length > 0 && (
                <button type="button" className="btn btn-soft" onClick={() => setCreating(false)}>
                  ביטול
                </button>
              )}
            </div>
          </form>
        )}

        {/* ACTIVE EXAM PLAN DASHBOARD */}
        {!showCreateForm && activeExam && (
          <div className="exam-workspace">
            <section className="hero-card exam-hero">
              <div className="exam-hero-top">
                <div>
                  <div className="hero-badge">
                    <Calendar size={15} /> {activeExam.examDateHebrew || formatHebrewCalendarDate(activeExam.examDateIso)} (
                    {formatHebrewDate(activeExam.examDateIso)}) ·{' '}
                    {daysUntil(activeExam.examDateIso) > 0
                      ? `עוד ${daysUntil(activeExam.examDateIso)} ימים`
                      : daysUntil(activeExam.examDateIso) === 0
                        ? 'המבחן היום — בהצלחה!'
                        : 'המבחן עבר'}
                    {activeExam.createdBy === 'parent' && ' · הוגדר על ידי ההורים'}
                  </div>
                  <h2>{activeExam.title}</h2>
                  {activeExam.syllabusText && <p className="exam-syllabus-quote">חומר המבחן: {activeExam.syllabusText}</p>}
                  <div className="chip-row" style={{ marginTop: 10 }}>
                    <span className="hero-badge">🎯 רמת קושי: {difficultyModeLabel(activeExam.difficultyMode)}</span>
                    <span className="hero-badge">✅ סף הצלחה: {MOCK_EXAM_PASS_SCORE}+</span>
                    <span className="hero-badge">📝 {activeExam.questionCount || 12} שאלות מעורבבות</span>
                  </div>
                  <p className="exam-syllabus-quote" style={{ marginTop: 8 }}>
                    {g(
                      child,
                      `🔒 מבחן הדמה מתקיים בתנאי אמת: ללא רמזים ובדיקה רק בסיום — ומיד לאחר ההגשה תקבל ציון (סף הצלחה ${MOCK_EXAM_PASS_SCORE}+) ותחקור מלא של כל טעות.`,
                      `🔒 מבחן הדמה מתקיים בתנאי אמת: ללא רמזים ובדיקה רק בסיום — ומיד לאחר ההגשה תקבלי ציון (סף הצלחה ${MOCK_EXAM_PASS_SCORE}+) ותחקור מלא של כל טעות.`
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  className="icon-pill on-dark"
                  title="מחק מבחן"
                  onClick={() => {
                    onDeleteExam(activeExam.id);
                    setSelectedExamId(null);
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-light btn-lg"
                  onClick={() => onStartMockExam(activeExam, buildMockExamQuestions(activeExam, child))}
                >
                  <ClipboardCheck size={19} />{' '}
                  {g(
                    child,
                    `בצע מבחן מוערך מלא (${activeExam.questionCount || 12} שאלות + ציון ומשוב)`,
                    `בצעי מבחן מוערך מלא (${activeExam.questionCount || 12} שאלות + ציון ומשוב)`
                  )}
                </button>
                {activeExam.topicIds.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline-light"
                    onClick={() => onStartExamPractice(activeExam, activeExam.topicIds)}
                  >
                    תרגול מרוכז על הנושאים שנבחרו
                  </button>
                )}
              </div>
            </section>

            {/* TEACHER VOCABULARY DRILL & AUDIO FLASHCARDS */}
            {activeCustomWords.length > 0 && (
              <section className="card-panel teacher-vocab-active-card">
                <div className="section-intro-row">
                  <div>
                    <h3>📝 מילות המבחן מהמורה ({activeCustomWords.length} מילים)</h3>
                    <p className="muted-note">כרטיסיות הקראה איטית + תרגול והכתבה קולית רק על המילים שלך!</p>
                  </div>
                  <div className="hero-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        const drillQs = buildCustomVocabDrillQuestions(
                          activeCustomWords,
                          child.grade,
                          Math.min(12, Math.max(6, activeCustomWords.length))
                        );
                        if (onStartExamVocabDrill) {
                          onStartExamVocabDrill(activeExam, drillQs);
                        } else {
                          onStartExamPractice(activeExam, ['custom-exam-vocab']);
                        }
                      }}
                    >
                      ✍️ תרגול והכתבה על המילים שלי
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => {
                        stopSpeaking();
                        setFlashIdx(0);
                        setShowFlashcards((v) => !v);
                      }}
                    >
                      {showFlashcards ? 'סגור כרטיסיות' : '🃏 כרטיסיות האזנה'}
                    </button>
                  </div>
                </div>

                {showFlashcards ? (
                  <div className="vocab-flashcard-stage">
                    <div className="flashcard-en" dir="ltr">
                      {activeCustomWords[flashIdx % activeCustomWords.length].en}
                    </div>
                    {activeCustomWords[flashIdx % activeCustomWords.length].he && (
                      <div className="flashcard-he">{activeCustomWords[flashIdx % activeCustomWords.length].he}</div>
                    )}
                    <div className="audio-controls-row">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!effectiveSoundEnabled}
                        title={effectiveSoundEnabled ? 'השמע מילה באנגלית' : 'השמע מושתק'}
                        onClick={() => {
                          if (!effectiveSoundEnabled) return;
                          speakEnglish(activeCustomWords[flashIdx % activeCustomWords.length].en, englishAccent, false);
                        }}
                      >
                        {effectiveSoundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />} השמע
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        disabled={!effectiveSoundEnabled}
                        title={effectiveSoundEnabled ? 'השמעה איטית מאוד' : 'השמע מושתק'}
                        onClick={() => {
                          if (!effectiveSoundEnabled) return;
                          speakEnglish(activeCustomWords[flashIdx % activeCustomWords.length].en, englishAccent, true);
                        }}
                      >
                        🐢 לאט מאוד
                      </button>
                      <StopSpeechButton size="sm" label="עצור" />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          stopSpeaking();
                          setFlashIdx((i) => (i + 1) % activeCustomWords.length);
                        }}
                      >
                        מילה הבאה ← ({(flashIdx % activeCustomWords.length) + 1}/{activeCustomWords.length})
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="chip-row">
                    {activeCustomWords.map((w) => (
                      <button
                        key={w.en}
                        type="button"
                        className="vocab-preview-chip clickable"
                        disabled={!effectiveSoundEnabled}
                        onClick={() => {
                          if (!effectiveSoundEnabled) return;
                          speakEnglish(w.en, englishAccent, true);
                        }}
                        title={effectiveSoundEnabled ? 'שמיעה איטית' : 'השמע מושתק'}
                      >
                        {effectiveSoundEnabled ? '🔊' : '🔇'} <strong dir="ltr">{w.en}</strong>
                        {w.he ? ` — ${w.he}` : ''}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Key Summary Sheets Row */}
            {activeExam.topicIds.length > 0 && (
              <section className="card-panel">
                <h3>
                  <BookOpen size={18} /> דפי סיכום וכללי מפתח לחזרה לפני התרגול
                </h3>
                <div className="summary-pills-row">
                  {activeExam.topicIds.map((tid) => {
                    const topic = getTopicById(tid);
                    if (!topic) return null;
                    return (
                      <button
                        key={tid}
                        type="button"
                        className="summary-sheet-pill"
                        onClick={() => setSummaryTopic(topic)}
                      >
                        <span>{topic.icon}</span>
                        <span>{topic.title}</span>
                        <span className="pill-open-tag">פתח סיכום</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Day-by-Day Study Schedule */}
            <section className="card-panel">
              <h3>🗓️ תוכנית האימון היומית עד למבחן</h3>
              <div className="study-days-list">
                {activeExam.studyDays.map((day) => (
                  <div key={day.dayIndex} className={`study-day-row ${day.completed ? 'completed' : ''}`}>
                    <div className="day-badge">יום {day.dayIndex}</div>
                    <div className="day-info">
                      <strong>
                        {day.title} ({formatHebrewCalendarDate(day.dateIso)} · {formatHebrewDate(day.dateIso)})
                      </strong>
                      <div className="day-topics-list">
                        {day.topicIds.length > 0
                          ? day.topicIds
                              .map((id) => getTopicById(id)?.title)
                              .filter(Boolean)
                              .join(' · ')
                          : activeCustomWords.length > 0
                            ? `תרגול ${activeCustomWords.length} מילות המבחן מהמורה`
                            : 'חזרה ממוקדת'}
                      </div>
                    </div>
                    <div className="day-action">
                      {day.completed ? (
                        <span className="done-chip">
                          <CheckCircle2 size={16} /> הושלם!
                        </span>
                      ) : day.activityType === 'mock-exam' ? (
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => onStartMockExam(activeExam, buildMockExamQuestions(activeExam, child))}
                        >
                          {g(child, 'התחל מבחן מוערך', 'התחילי מבחן מוערך')}
                        </button>
                      ) : day.topicIds.length === 0 && activeCustomWords.length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const drillQs = buildCustomVocabDrillQuestions(
                              activeCustomWords,
                              child.grade,
                              Math.min(10, Math.max(6, activeCustomWords.length))
                            );
                            if (onStartExamVocabDrill) {
                              onStartExamVocabDrill(activeExam, drillQs, day.dayIndex);
                            } else {
                              onStartExamPractice(activeExam, ['custom-exam-vocab'], day.dayIndex);
                            }
                          }}
                        >
                          {g(child, 'התחל תרגול מילים', 'התחילי תרגול מילים')}
                        </button>
                      ) : day.topicIds.length === 0 ? (
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => onStartMockExam(activeExam, buildMockExamQuestions(activeExam, child))}
                        >
                          {g(child, 'התחל מבחן מוערך', 'התחילי מבחן מוערך')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onStartExamPractice(activeExam, day.topicIds, day.dayIndex)}
                        >
                          {g(child, 'התחל אימון היום', 'התחילי אימון היום')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Past Graded Exam Results + Detailed Mistake-by-Mistake Solution Review */}
            {activeExam.mockResults.length > 0 && (
              <section className="card-panel">
                <h3>📊 ציוני המבחנים ומשוב מפורט על שגיאות</h3>
                <div className="mock-results-list">
                  {[...activeExam.mockResults].reverse().map((res) => {
                    const wrongDetails = (res.detailedAnswers || []).filter((it) => it.outcome !== 'correct');
                    const hasSolutions = wrongDetails.length > 0 || res.missedQuestions.length > 0;
                    const isOpen = expandedReviewId === res.id;
                    const passed = res.scorePercent >= MOCK_EXAM_PASS_SCORE;
                    return (
                      <div key={res.id} className="mock-result-block">
                        <div className="mock-result-row">
                          <div>
                            <strong>ציון: {res.scorePercent} / 100</strong> ({res.correctCount} מתוך {res.totalQuestions}){' '}
                            <span className={passed ? 'done-chip' : 'muted-note'} style={{ marginInlineStart: 6 }}>
                              {passed
                                ? g(
                                    child,
                                    `✅ עבר את סף ההצלחה (${MOCK_EXAM_PASS_SCORE}+)`,
                                    `✅ עברה את סף ההצלחה (${MOCK_EXAM_PASS_SCORE}+)`
                                  )
                                : `📌 מתחת לסף ההצלחה (${MOCK_EXAM_PASS_SCORE})`}
                            </span>
                            <div className="muted-note">
                              {new Date(res.takenAt).toLocaleDateString('he-IL', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                          <div className="chip-row">
                            {hasSolutions ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-soft btn-sm"
                                  onClick={() => setExpandedReviewId(isOpen ? null : res.id)}
                                >
                                  {isOpen ? 'הסתר משוב ופתרונות' : '📝 הצג פתרונות לטעויות'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-accent btn-sm"
                                  onClick={() => onRetryMissed(activeExam, res.missedQuestions)}
                                >
                                  <RefreshCw size={15} /> חזרה על {res.missedQuestions.length} טעויות
                                </button>
                              </>
                            ) : (
                              <span className="done-chip">🏆 מושלם 100%!</span>
                            )}
                          </div>
                        </div>

                        {isOpen && hasSolutions && (
                          <div className="exam-review-list compact">
                            {(wrongDetails.length > 0
                              ? wrongDetails
                              : res.missedQuestions.map((q) => ({
                                  question: q,
                                  userAnswer: '—',
                                  outcome: 'wrong' as const,
                                }))
                            ).map((item, idx) => (
                              <div key={`${item.question.id}-${idx}`} className="exam-review-item">
                                <div className="exam-review-q">
                                  <span className="exam-review-num">טעות {idx + 1}</span>
                                  <strong>
                                    <BidiMathText
                                      text={resolveGenderedHebrew(item.question.promptHe, child)}
                                      separateEquations={false}
                                    />
                                  </strong>
                                  {item.question.stimulus && (
                                    <div className="exam-review-stim" dir={item.question.stimulusDir || 'ltr'}>
                                      {item.question.stimulusDir === 'rtl' || subject === 'math' || subject === 'geometry' ? (
                                        <BidiMathText
                                          text={resolveGenderedHebrew(item.question.stimulus, child)}
                                          separateEquations={false}
                                        />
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
                                      {subject === 'math' || subject === 'geometry' ? (
                                        <BidiMathText text={item.userAnswer || '—'} separateEquations={false} />
                                      ) : (
                                        item.userAnswer || '—'
                                      )}
                                    </strong>
                                  </div>
                                  <div className="review-ans correct">
                                    <span>✅ התשובה הנכונה:</span>
                                    <strong dir="auto">
                                      {subject === 'math' || subject === 'geometry' ? (
                                        <BidiMathText text={item.question.correctAnswer} separateEquations={false} />
                                      ) : (
                                        item.question.correctAnswer
                                      )}
                                    </strong>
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
          </div>
        )}
      </main>

      {summaryTopic && (
        <SummaryModal
          topic={summaryTopic}
          englishAccent={englishAccent}
          soundEnabled={effectiveSoundEnabled}
          onClose={() => setSummaryTopic(null)}
        />
      )}
    </div>
  );
};
