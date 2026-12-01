import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  Gamepad2,
  Languages,
  Lock,
  Play,
  Sparkles,
  Star,
  Target,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTopicById, getTopicsBySubject } from '../data/curriculum';
import { DIAGNOSTIC_TOTAL_QUESTIONS, getDefaultJourneyTopics } from '../engine/diagnostic';
import type { ChildProfile, CurriculumTopic, ExamPlan, GradeLevel, Subject, SyncStatus } from '../types';
import { daysUntil, g, getChildRank, gradeEstimateDescription, gradeLabel, subjectLabel } from '../utils/hebrew';
import { ChildAvatar } from './Avatars';
import { SummaryModal } from './SummaryModal';

interface ChildHubProps {
  child: ChildProfile;
  subject: Subject;
  exams: ExamPlan[];
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  syncStatus: SyncStatus;
  onChangeSubject: (s: Subject) => void;
  onSwitchChild: () => void;
  onToggleSound: () => void;
  onOpenParent: () => void;
  onOpenWorldShop: () => void;
  onStartDiagnostic: () => void;
  onStartJourneyTopic: (topicId: string) => void;
  onStartFreeTopic: (topicId: string) => void;
  onOpenExamPrep: () => void;
  onOpenQuickGames: () => void;
}

type HubSection = 'journey' | 'topics';

export const ChildHub: React.FC<ChildHubProps> = ({
  child,
  subject,
  exams,
  soundEnabled,
  englishAccent,
  syncStatus,
  onChangeSubject,
  onSwitchChild,
  onToggleSound,
  onOpenParent,
  onOpenWorldShop,
  onStartDiagnostic,
  onStartJourneyTopic,
  onStartFreeTopic,
  onOpenExamPrep,
  onOpenQuickGames,
}) => {
  const [section, setSection] = useState<HubSection>('journey');
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [summaryTopic, setSummaryTopic] = useState<CurriculumTopic | null>(null);

  const diag = child.diagnostics[subject];
  const rank = getChildRank(child);
  const goalPct = Math.min(100, Math.round((child.todayExercises / Math.max(1, child.dailyGoalCount)) * 100));

  const journeyTopicIds =
    diag.status === 'completed' && diag.recommendedTopicIds.length > 0
      ? diag.recommendedTopicIds
      : getDefaultJourneyTopics(subject, child.grade);

  const subjectExams = exams.filter((e) => e.childId === child.id && e.subject === subject);
  const upcomingExam = subjectExams
    .filter((e) => daysUntil(e.examDateIso) >= 0)
    .sort((a, b) => a.examDateIso.localeCompare(b.examDateIso))[0];

  const allSubjectTopics = getTopicsBySubject(subject);
  const filteredTopics =
    gradeFilter === 'all' ? allSubjectTopics : allSubjectTopics.filter((t) => t.grade === gradeFilter);

  const availableGrades: GradeLevel[] = subject === 'math' ? [2, 3, 4, 5, 6, 7] : [3, 4, 5, 6, 7];

  return (
    <div className="hub-page">
      {/* Top Navigation */}
      <header className="hub-topbar">
        <div className="hub-user-badge">
          <ChildAvatar avatarId={child.avatarId} frameId={child.frameId} size={54} alt={child.name} />
          <div>
            <div className="hub-greeting">
              שלום {child.name}! <span className="rank-pill">{rank.title}</span>
            </div>
            <div className="hub-subline">
              {gradeLabel(child.grade)} · {syncStatus === 'synced' ? '☁️ שמור בענן' : '💾 שמור במכשיר'}
            </div>
          </div>
        </div>

        <div className="hub-stats-nav">
          <button type="button" className="stat-chip coin-chip" onClick={onOpenWorldShop} title="חנות הפרסים והעולם שלי">
            🪙 <strong>{child.coins}</strong>
          </button>
          <span className="stat-chip">
            🔥 <strong>{child.streakDays}</strong>
          </span>
          <button type="button" className="btn btn-soft btn-sm" onClick={onOpenWorldShop}>
            <Award size={16} /> העולם והחנות שלי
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
          <button type="button" className="icon-pill" onClick={onSwitchChild} title="החלף ילד" aria-label="החלף ילד">
            <Users size={18} />
          </button>
          <button type="button" className="icon-pill" onClick={onOpenParent} title="אזור הורים" aria-label="אזור הורים">
            <Lock size={17} />
          </button>
        </div>
      </header>

      <main className="hub-main">
        {/* Subject Switcher + Daily Goal */}
        <section className="subject-header-row">
          <div className="subject-tabs" role="tablist" aria-label="בחירת מקצוע">
            <button
              type="button"
              role="tab"
              aria-selected={subject === 'math'}
              className={`subject-tab ${subject === 'math' ? 'active' : ''}`}
              onClick={() => {
                onChangeSubject('math');
                setGradeFilter('all');
              }}
            >
              <Calculator size={20} />
              <span>חשבון וגאומטריה</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subject === 'english'}
              className={`subject-tab ${subject === 'english' ? 'active' : ''}`}
              onClick={() => {
                onChangeSubject('english');
                setGradeFilter('all');
              }}
            >
              <Languages size={20} />
              <span>אנגלית (English)</span>
            </button>
          </div>

          <div className="daily-goal-card">
            <div className="daily-goal-top">
              <span>🎯 יעד יומי: {child.todayExercises} / {child.dailyGoalCount} תרגילים</span>
              <strong>{goalPct}%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${goalPct}%` }} />
            </div>
          </div>
        </section>

        {/* Adaptive Diagnostic Hero Card */}
        {diag.status !== 'completed' ? (
          <section className="hero-card diagnostic-cta">
            <div className="hero-content">
              <div className="hero-badge">
                <Compass size={16} /> אבחון היכרות קצר וחכם
              </div>
              <h2>
                {diag.status === 'in-progress'
                  ? g(
                      child,
                      `נמשיך את אבחון ההיכרות ב${subjectLabel(subject)}!`,
                      `נמשיך את אבחון ההיכרות ב${subjectLabel(subject)}!`
                    )
                  : g(
                      child,
                      `מוכן לגלות את הרמה האמיתית שלך ב${subjectLabel(subject)}?`,
                      `מוכנה לגלות את הרמה האמיתית שלך ב${subjectLabel(subject)}?`
                    )}
              </h2>
              <p>
                {diag.status === 'in-progress'
                  ? `ענית כבר על ${diag.answers.length} מתוך ${DIAGNOSTIC_TOTAL_QUESTIONS} שאלות — אפשר להמשיך בדיוק מאיפה שעצרנו.`
                  : 'מבחן קצר וידידותי (~8 דקות) שמתחיל מהרמה שלך ובודק גם ידע קודם וגם אתגרים מתקדמים. תמיד אפשר ללחוץ "לא יודע/ת" בלי לחץ!'}
              </p>
              <div className="hero-actions">
                <button type="button" className="btn btn-light btn-lg" onClick={onStartDiagnostic}>
                  <Play size={18} />
                  {diag.status === 'in-progress' ? 'המשך אבחון היכרות' : 'התחל אבחון היכרות (8 דק׳)'}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="diag-summary-strip">
            <div className="diag-summary-info">
              <div className="diag-summary-title">
                <Sparkles size={18} /> המסלול האישי שלך ב{subjectLabel(subject)} מותאם!
              </div>
              <div className="diag-summary-detail">
                רמה מאובחנת: <strong>{gradeEstimateDescription(diag.currentEstGrade, child.grade)}</strong>
                {diag.strengths.length > 0 && (
                  <span> · חוזקות: {diag.strengths.slice(0, 2).join(', ')}</span>
                )}
              </div>
            </div>
            <button type="button" className="btn btn-soft btn-sm" onClick={onStartDiagnostic}>
              אבחון מחדש
            </button>
          </section>
        )}

        {/* Quick Mode Action Cards */}
        <section className="mode-cards-row">
          <button type="button" className="mode-card exam-mode-card" onClick={onOpenExamPrep}>
            <div className="mode-icon">
              <Target size={26} />
            </div>
            <div className="mode-body">
              <h3>מתכוננים למבחן</h3>
              <p>
                {upcomingExam
                  ? `קרוב: ${upcomingExam.title} (בעוד ${daysUntil(upcomingExam.examDateIso)} ימים)`
                  : 'ספרו מה חומר המבחן — ונבנה תוכנית אימון, דפי סיכום ומבחן דמה!'}
              </p>
            </div>
            {upcomingExam && <span className="pill-accent">פעיל!</span>}
          </button>

          <button type="button" className="mode-card games-mode-card" onClick={onOpenQuickGames}>
            <div className="mode-icon">
              <Gamepad2 size={26} />
            </div>
            <div className="mode-body">
              <h3>{subject === 'math' ? 'משחקוני חיזוק — לוח הכפל' : 'כרטיסיות מילים וסטודיו דיבור 🎙️'}</h3>
              <p>
                {subject === 'math'
                  ? 'תרגול מהנה וממוקד של לוח הכפל בלי לחץ זמן + מעקב התקדמות'
                  : 'התאמת מילים עם הקראה קולית ותרגול הגייה במיקרופון'}
              </p>
            </div>
          </button>
        </section>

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

        {/* SECTION A: Personal Journey Map */}
        {section === 'journey' && (
          <section className="journey-section">
            <div className="section-intro">
              <h2>
                {diag.status === 'completed'
                  ? 'מפת המסע האישית שנבנתה במיוחד עבורך'
                  : `מפת המסע המומלצת ל${gradeLabel(child.grade)}`}
              </h2>
              <p>התקדמו שלב אחר שלב בקצב רגוע, אספו כוכבים וגלו אתגרים חדשים!</p>
            </div>

            <div className="journey-path-grid">
              {journeyTopicIds.slice(0, 10).map((tid, idx) => {
                const topic = getTopicById(tid);
                if (!topic) return null;
                const m = child.mastery[tid];
                const stars = m?.stars || 0;
                const isNext = idx === 0 || (child.mastery[journeyTopicIds[idx - 1]]?.stars || 0) >= 1;
                const isCompleted = stars >= 2;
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
                      <span className="grade-pill">{gradeLabel(topic.grade)}</span>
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
                            <CheckCircle2 size={15} /> תרגל שוב
                          </>
                        ) : (
                          <>
                            <Play size={15} /> {g(child, 'התחל שלב', 'התחילי שלב')}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => setSummaryTopic(topic)}
                      >
                        <BookOpen size={15} /> דף סיכום
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SECTION B: Free Topic Explorer */}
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
                return (
                  <div key={topic.id} className="topic-card">
                    <div className="topic-card-top">
                      <span className="stage-emoji">{topic.icon}</span>
                      <div className="topic-badges">
                        <span className="grade-pill">{gradeLabel(topic.grade)}</span>
                        <span className="strand-pill">{topic.strandLabel}</span>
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
                      {m && <span className="mastery-pct">{m.attempts} תרגילים · {m.score}%</span>}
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
                        className="btn btn-soft btn-sm"
                        onClick={() => setSummaryTopic(topic)}
                      >
                        <BookOpen size={15} /> דף סיכום
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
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
    </div>
  );
};
