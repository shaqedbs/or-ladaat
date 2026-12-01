import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Home,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { getTopicById, getTopicsBySubject } from '../data/curriculum';
import { buildMockExamQuestions, createExamPlan, matchTopicsFromSyllabus } from '../engine/examPrep';
import { analyzeExamSyllabusWithAI } from '../engine/gemini';
import type { ChildProfile, CurriculumTopic, ExamPlan, Question, Subject } from '../types';
import { daysUntil, formatHebrewDate, g, gradeLabel, subjectLabel } from '../utils/hebrew';
import { SummaryModal } from './SummaryModal';

interface ExamPrepViewProps {
  child: ChildProfile;
  subject: Subject;
  exams: ExamPlan[];
  englishAccent: 'en-US' | 'en-GB';
  geminiApiKey: string;
  onSaveExam: (exam: ExamPlan) => void;
  onDeleteExam: (examId: string) => void;
  onStartExamPractice: (exam: ExamPlan, topicIds: string[], dayIndex?: number) => void;
  onStartMockExam: (exam: ExamPlan, questions: Question[]) => void;
  onRetryMissed: (exam: ExamPlan, missed: Question[]) => void;
  onBack: () => void;
  onSwitchChild: () => void;
}

function defaultFutureDateIso(daysAhead = 5): string {
  const d = new Date(Date.now() + daysAhead * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const ExamPrepView: React.FC<ExamPrepViewProps> = ({
  child,
  subject,
  exams,
  englishAccent,
  geminiApiKey,
  onSaveExam,
  onDeleteExam,
  onStartExamPractice,
  onStartMockExam,
  onRetryMissed,
  onBack,
  onSwitchChild,
}) => {
  const myExams = exams
    .filter((e) => e.childId === child.id && e.subject === subject)
    .sort((a, b) => a.examDateIso.localeCompare(b.examDateIso));

  const [selectedExamId, setSelectedExamId] = useState<string | null>(myExams[0]?.id || null);
  const [creating, setCreating] = useState(myExams.length === 0);

  // Form state for new exam
  const [title, setTitle] = useState('');
  const [examDate, setExamDate] = useState(defaultFutureDateIso(5));
  const [syllabus, setSyllabus] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [aiStatus, setAiStatus] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiCustomQs, setAiCustomQs] = useState<Question[]>([]);
  const [summaryTopic, setSummaryTopic] = useState<CurriculumTopic | null>(null);

  const allTopics = getTopicsBySubject(subject);
  const activeExam = myExams.find((e) => e.id === selectedExamId) || myExams[0] || null;

  const toggleTopic = (tid: string) => {
    setSelectedTopics((prev) => (prev.includes(tid) ? prev.filter((x) => x !== tid) : [...prev, tid]));
  };

  const handleSmartMatch = () => {
    const matched = matchTopicsFromSyllabus(subject, syllabus, child.grade);
    if (matched.length > 0) {
      setSelectedTopics((prev) => Array.from(new Set([...prev, ...matched])));
      setAiStatus(`זיהינו אוטומטית ${matched.length} נושאים מתאימים מתוכנית הלימודים!`);
    } else {
      setAiStatus('לא זיהינו מילות מפתח מדויקות — אפשר פשוט לסמן את הנושאים מהרשימה למטה.');
    }
  };

  const handleAiAnalyze = async () => {
    if (!geminiApiKey || !syllabus.trim()) return;
    setAiLoading(true);
    setAiStatus('מנתח את חומר המבחן ויוצר שאלות מותאמות...');
    try {
      const res = await analyzeExamSyllabusWithAI({
        apiKey: geminiApiKey,
        subject,
        grade: child.grade,
        syllabusText: syllabus,
      });
      if (res.matchedTopicIds.length > 0) {
        setSelectedTopics((prev) => Array.from(new Set([...prev, ...res.matchedTopicIds])));
      }
      setAiCustomQs(res.customQuestions);
      setAiStatus(`✨ מעולה! ${res.studyTipHe} (נוצרו גם ${res.customQuestions.length} שאלות מותאמות במיוחד לחומר שלך!)`);
    } catch (e) {
      setAiStatus(e instanceof Error ? e.message : 'שגיאה בניתוח AI — אפשר להשתמש בזיהוי החכם המובנה.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const autoTopics =
      selectedTopics.length > 0
        ? selectedTopics
        : matchTopicsFromSyllabus(subject, syllabus, child.grade);
    const finalTopics =
      autoTopics.length > 0
        ? autoTopics
        : allTopics
            .filter((t) => t.grade === child.grade)
            .slice(0, 3)
            .map((t) => t.id);

    const plan = createExamPlan({
      childId: child.id,
      subject,
      title: title || `מבחן ב${subjectLabel(subject)}`,
      examDateIso: examDate,
      syllabusText: syllabus,
      topicIds: finalTopics,
      createdBy: 'child',
      customAiQuestions: aiCustomQs,
    });
    onSaveExam(plan);
    setSelectedExamId(plan.id);
    setCreating(false);
    setTitle('');
    setSyllabus('');
    setSelectedTopics([]);
    setAiCustomQs([]);
    setAiStatus('');
  };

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
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setCreating((v) => !v)}
        >
          <Plus size={16} /> {creating ? 'הצג מבחנים קיימים' : 'מבחן חדש'}
        </button>
      </header>

      <main className="subpage-main">
        {/* Existing exams tabs */}
        {myExams.length > 0 && !creating && (
          <div className="exam-tabs-row">
            {myExams.map((ex) => {
              const left = daysUntil(ex.examDateIso);
              return (
                <button
                  key={ex.id}
                  type="button"
                  className={`exam-tab-pill ${activeExam?.id === ex.id ? 'active' : ''}`}
                  onClick={() => setSelectedExamId(ex.id)}
                >
                  <span>{ex.title}</span>
                  <small>{left > 0 ? `עוד ${left} ימים` : left === 0 ? 'היום!' : 'עבר'}</small>
                </button>
              );
            })}
          </div>
        )}

        {/* CREATE NEW EXAM PLAN */}
        {creating && (
          <form className="card-panel exam-form" onSubmit={handleCreateSubmit}>
            <h2>
              {g(
                child,
                `בוא נבנה תוכנית הכנה מנצחת למבחן, ${child.name}!`,
                `בואי נבנה תוכנית הכנה מנצחת למבחן, ${child.name}!`
              )}
            </h2>
            <p className="muted-note">
              כתבו מה החומר למבחן (או סמנו מהרשימה) ובחרו את תאריך המבחן — והאפליקציה תבנה לכם תוכנית יומית, דפי סיכום ומבחן דמה!
            </p>

            <div className="form-grid-2">
              <label className="field-label">
                שם המבחן
                <input
                  type="text"
                  className="text-input"
                  placeholder={subject === 'math' ? 'למשל: מבחן בשברים וזוויות' : 'למשל: מבחן Past Simple ואנסין'}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <label className="field-label">
                תאריך המבחן
                <input
                  type="date"
                  className="text-input"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  required
                />
              </label>
            </div>

            <label className="field-label">
              מה החומר למבחן? (אפשר לכתוב בחופשיות או להעתיק מדף המבחן של המורה)
              <textarea
                className="text-area"
                rows={3}
                placeholder={
                  subject === 'math'
                    ? 'למשל: חיבור וחיסור שברים, סדר פעולות חשבון, שטח והיקף של מלבן...'
                    : 'למשל: אוצר מילים כיתה ו, Past Simple, הבנת הנקרא...'
                }
                value={syllabus}
                onChange={(e) => setSyllabus(e.target.value)}
              />
            </label>

            <div className="syllabus-match-actions">
              <button type="button" className="btn btn-soft btn-sm" onClick={handleSmartMatch} disabled={!syllabus.trim()}>
                🔍 התאם נושאים אוטומטית מהטקסט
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

            <div className="topic-picker-section">
              <h3>סמנו את הנושאים שבמבחן ({selectedTopics.length} נבחרו):</h3>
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
        {!creating && activeExam && (
          <div className="exam-workspace">
            <section className="hero-card exam-hero">
              <div className="exam-hero-top">
                <div>
                  <div className="hero-badge">
                    <Calendar size={15} /> תאריך מבחן: {formatHebrewDate(activeExam.examDateIso)} ·{' '}
                    {daysUntil(activeExam.examDateIso) > 0
                      ? `עוד ${daysUntil(activeExam.examDateIso)} ימים`
                      : daysUntil(activeExam.examDateIso) === 0
                        ? 'המבחן היום — בהצלחה!'
                        : 'המבחן עבר'}
                    {activeExam.createdBy === 'parent' && ' · הוגדר על ידי ההורים'}
                  </div>
                  <h2>{activeExam.title}</h2>
                  {activeExam.syllabusText && <p className="exam-syllabus-quote">חומר המבחן: {activeExam.syllabusText}</p>}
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
                  onClick={() => onStartMockExam(activeExam, buildMockExamQuestions(activeExam, child.grade, 12))}
                >
                  <ClipboardCheck size={19} /> בצע מבחן דמה מלא (12 שאלות)
                </button>
                <button
                  type="button"
                  className="btn btn-outline-light"
                  onClick={() => onStartExamPractice(activeExam, activeExam.topicIds)}
                >
                  תרגול מרוכז על כל הנושאים
                </button>
              </div>
            </section>

            {/* Key Summary Sheets Row */}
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

            {/* Day-by-Day Study Schedule */}
            <section className="card-panel">
              <h3>🗓️ תוכנית האימון היומית עד למבחן</h3>
              <div className="study-days-list">
                {activeExam.studyDays.map((day) => (
                  <div key={day.dayIndex} className={`study-day-row ${day.completed ? 'completed' : ''}`}>
                    <div className="day-badge">יום {day.dayIndex}</div>
                    <div className="day-info">
                      <strong>
                        {day.title} ({formatHebrewDate(day.dateIso)})
                      </strong>
                      <div className="day-topics-list">
                        {day.topicIds
                          .map((id) => getTopicById(id)?.title)
                          .filter(Boolean)
                          .join(' · ')}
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
                          onClick={() =>
                            onStartMockExam(activeExam, buildMockExamQuestions(activeExam, child.grade, 12))
                          }
                        >
                          התחל מבחן דמה
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onStartExamPractice(activeExam, day.topicIds, day.dayIndex)}
                        >
                          התחל אימון היום
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Past Mock Exam Results + Targeted Mistake Retry */}
            {activeExam.mockResults.length > 0 && (
              <section className="card-panel">
                <h3>📊 תוצאות מבחני הדמה וחזרה על טעויות</h3>
                <div className="mock-results-list">
                  {[...activeExam.mockResults].reverse().map((res) => (
                    <div key={res.id} className="mock-result-row">
                      <div>
                        <strong>ציון: {res.scorePercent}%</strong> ({res.correctCount} מתוך {res.totalQuestions})
                        <div className="muted-note">
                          {new Date(res.takenAt).toLocaleDateString('he-IL', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                      {res.missedQuestions.length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => onRetryMissed(activeExam, res.missedQuestions)}
                        >
                          <RefreshCw size={15} /> חזרה על {res.missedQuestions.length} טעויות
                        </button>
                      ) : (
                        <span className="done-chip">🏆 מושלם 100%!</span>
                      )}
                    </div>
                  ))}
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
          onClose={() => setSummaryTopic(null)}
        />
      )}
    </div>
  );
};
