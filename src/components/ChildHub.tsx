import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  Gamepad2,
  Home,
  Languages,
  Lock,
  PenTool,
  Play,
  Sparkles,
  Star,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTopicById, getTopicsBySubject } from '../data/curriculum';
import { getDefaultJourneyTopics, getDiagnosticTotalForSubject } from '../engine/diagnostic';
import type { ChildProfile, CurriculumTopic, ExamPlan, GradeLevel, Subject, SyncStatus } from '../types';
import { daysUntil, g, getChildRank, gradeEstimateDescription, gradeLabel, subjectLabel } from '../utils/hebrew';
import { speakHebrew } from '../utils/sound';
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
  onOpenQuickGames: (initialTab?: 'writing' | 'match') => void;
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

  const isKindergarten = child.grade === 0 || child.id === 'tehila';
  const effectiveSubject: Subject = isKindergarten ? 'hebrew' : subject;
  const diag = child.diagnostics[effectiveSubject] || child.diagnostics.math;
  const diagTotal = getDiagnosticTotalForSubject(effectiveSubject);
  const rank = getChildRank(child);
  const goalPct = Math.min(100, Math.round((child.todayExercises / Math.max(1, child.dailyGoalCount)) * 100));

  const journeyTopicIds =
    diag.status === 'completed' && diag.recommendedTopicIds.length > 0
      ? diag.recommendedTopicIds
      : getDefaultJourneyTopics(effectiveSubject, child.grade);

  const subjectExams = exams.filter((e) => e.childId === child.id && e.subject === effectiveSubject);
  const upcomingExam = subjectExams
    .filter((e) => daysUntil(e.examDateIso) >= 0)
    .sort((a, b) => a.examDateIso.localeCompare(b.examDateIso))[0];

  const allSubjectTopics = getTopicsBySubject(effectiveSubject);
  const filteredTopics =
    gradeFilter === 'all' ? allSubjectTopics : allSubjectTopics.filter((t) => t.grade === gradeFilter);

  const availableGrades: GradeLevel[] = effectiveSubject === 'math' ? [2, 3, 4, 5, 6, 7] : [3, 4, 5, 6, 7];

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
            <Home size={17} /> החלף ילד
          </button>
          <ChildAvatar avatarId={child.avatarId} frameId={child.frameId} size={54} alt={child.name} />
          <div>
            <div className="hub-greeting">
              {isKindergarten ? 'שָׁלוֹם תְּהִילָּה!' : `שלום ${child.name}!`}{' '}
              <span className="rank-pill">{rank.title}</span>
            </div>
            <div className="hub-subline">
              {gradeLabel(child.grade)} · {syncStatus === 'synced' ? '☁️ שמור בענן' : '💾 שמור במכשיר'}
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
            <Award size={16} /> {isKindergarten ? 'הַגָּן שֶׁלִּי' : 'העולם והחנות שלי'}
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
        {/* KINDERGARTEN HUB FOR TEHILA — 100% Audio-Guided, Big Visual Cards, Zero Reading Required! */}
        {isKindergarten ? (
          <>
            {/* Audio Welcome + Daily Star Goal */}
            <section className="hero-card kinder-hero">
              <div className="kinder-hero-row">
                <div className="hero-content">
                  <div className="hero-badge">
                    <Sparkles size={16} /> מַסַּע הַקְּרִיאָה וְהַכְּתִיבָה שֶׁל תְּהִילָּה
                  </div>
                  <h2>
                    {diag.status === 'completed'
                      ? 'הַיּוֹם לוֹמְדִים לִקְרֹא וְלִכְתֹּב בְּכֵיף!'
                      : 'בּוֹאִי נְשַׂחֵק מִשְׂחַק הֶכֵּרוּת קָטָן!'}
                  </h2>
                  <p>
                    {diag.status === 'completed'
                      ? `יֹופִי תְּהִילָּה! כְּבָר כָּתַבְתְּ ${child.tracedLetters?.length || 0} אוֹתִיּוֹת וּמִלִּים — בַּחֲרִי מִשְׂחָק וְנַמְשִׁיךְ!`
                      : 'נְשַׂחֵק יַחַד 10 שְׁאֵלוֹת עִם קוֹל וּתְמוּנוֹת כְּדֵי לְהַכִּיר מָה אַתְּ כְּבָר יוֹדַעַת! תָּמִיד אֶפְשָׁר לִלְחֹץ "לֹא יוֹדַעַת".'}
                  </p>
                  <div className="hero-actions">
                    {diag.status !== 'completed' ? (
                      <button type="button" className="btn btn-light btn-lg" onClick={onStartDiagnostic}>
                        <Play size={20} /> {diag.status === 'in-progress' ? 'הַמְשִׁיכִי מִשְׂחַק הֶכֵּרוּת!' : 'הַתְחִילִי מִשְׂחַק הֶכֵּרוּת 🌟'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-light btn-lg"
                        onClick={() => onStartJourneyTopic(journeyTopicIds[0])}
                      >
                        <Play size={20} /> הַמְשִׁיכִי בַּמַּסָּע שֶׁלִּי! 🌟
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline-light btn-lg"
                      onClick={() =>
                        speakHebrew(
                          diag.status === 'completed'
                            ? 'שלום תהילה! איזה כיף שבאת! בחרי משחק: ציור וכתיבת אותיות, משחק תמונות ומילים, או המשיכי במסע הקריאה שלך!'
                            : 'שלום תהילה! בואי נשחק משחק היכרות קצר עם תמונות וקול, או נצייר ונכתוב אותיות בלוח הכתיבה!'
                        )
                      }
                    >
                      <Volume2 size={20} /> שִׁמְעִי הֶסְבֵּר 🔊
                    </button>
                  </div>
                </div>

                <div className="kinder-goal-bubble">
                  <div className="kinder-goal-num">⭐ {child.todayExercises}/{child.dailyGoalCount}</div>
                  <div>כּוֹכָבִים הַיּוֹם</div>
                  <div className="progress-track" style={{ width: '100%', marginTop: 8 }}>
                    <div className="progress-fill" style={{ width: `${goalPct}%` }} />
                  </div>
                </div>
              </div>
            </section>

            {/* Giant Intuitive Picture Action Cards for Tehila */}
            <section className="kinder-big-actions">
              <button
                type="button"
                className="kinder-action-card kinder-write"
                onClick={() => {
                  if (soundEnabled) speakHebrew('לוח כתיבת אותיות ומילים! בואי נכתוב יחד!');
                  onOpenQuickGames('writing');
                }}
              >
                <div className="kinder-big-emoji">✏️</div>
                <h3>לוּחַ כְּתִיבָה וְאוֹתִיּוֹת</h3>
                <p>לִכְתֹּב א׳–ת׳, תְּהִילָּה, אַבָּא וְאִמָּא בְּצִבְעֵי קֶשֶׁת!</p>
                <span className="kinder-tap-pill">
                  <PenTool size={16} /> כּוֹתְבִים עַכְשָׁו!
                </span>
              </button>

              <button
                type="button"
                className="kinder-action-card kinder-match"
                onClick={() => {
                  if (soundEnabled) speakHebrew('משחק תמונות ומילים! בואי נתאים מילים לתמונות!');
                  onOpenQuickGames('match');
                }}
              >
                <div className="kinder-big-emoji">🎵</div>
                <h3>מִשְׂחַק תְּמוּנוֹת וּמִלִּים</h3>
                <p>מַקְשִׁיבִים לַמִּלָּה וּמַתְאִימִים לַתְּמוּנָה הַשְּׂמֵחָה!</p>
                <span className="kinder-tap-pill">
                  <Gamepad2 size={16} /> מְשַׂחֲקִים עַכְשָׁו!
                </span>
              </button>

              <button
                type="button"
                className="kinder-action-card kinder-garden"
                onClick={() => {
                  if (soundEnabled) speakHebrew('הגן והחנות של תהילה! בואי נקשט את הגן שלך!');
                  onOpenWorldShop();
                }}
              >
                <div className="kinder-big-emoji">🌈</div>
                <h3>הַגָּן וְהַחֲנוּת שֶׁלִּי</h3>
                <p>קוֹנִים פְּרָחִים, פַּרְפָּרִים וּמַדְבֵּקוֹת בַּמַּטְבְּעוֹת!</p>
                <span className="kinder-tap-pill">
                  <Award size={16} /> 🪙 {child.coins} מַטְבְּעוֹת
                </span>
              </button>
            </section>

            {/* Tehila's Audio-Guided Reading & Writing Journey Map */}
            <section className="journey-section">
              <div className="section-intro-row">
                <div>
                  <h2>🗺️ הַמַּסָּע שֶׁל תְּהִילָּה — לוֹמְדִים לִקְרֹא וְלִכְתֹּב!</h2>
                  <p>לַחֲצִי עַל הָרַמְקוֹל 🔊 בְּכָל שָׁלָב כְּדֵי לִשְׁמֹעַ מָה עוֹשִׂים, וְאָז עַל "שַׂחֲקִי"!</p>
                </div>
                {diag.status === 'completed' && (
                  <button type="button" className="btn btn-soft btn-sm" onClick={onStartDiagnostic}>
                    משחק היכרות מחדש
                  </button>
                )}
              </div>

              <div className="journey-path-grid">
                {journeyTopicIds.map((tid, idx) => {
                  const topic = getTopicById(tid);
                  if (!topic) return null;
                  const m = child.mastery[tid];
                  const stars = m?.stars || 0;
                  const isCompleted = stars >= 2;
                  return (
                    <div
                      key={tid}
                      className={`journey-stage-card kinder-stage-card ${isCompleted ? 'completed' : ''} ${
                        idx === 0 && !isCompleted ? 'recommended' : ''
                      }`}
                    >
                      <div className="stage-num-badge">שָׁלָב {idx + 1}</div>
                      <div className="stage-top">
                        <span className="kinder-stage-emoji">{topic.icon}</span>
                        <button
                          type="button"
                          className="icon-pill"
                          onClick={() => speakHebrew(`${topic.title}. ${topic.shortDesc}`)}
                          title="שמעי מה עושים בשלב הזה"
                          aria-label={`הקרא ${topic.title}`}
                        >
                          <Volume2 size={18} />
                        </button>
                      </div>
                      <h3>{topic.title}</h3>
                      <p>{topic.shortDesc}</p>

                      <div className="stars-row">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            size={22}
                            fill={s <= stars ? 'var(--star-gold)' : 'none'}
                            color={s <= stars ? 'var(--star-gold)' : 'var(--border-soft)'}
                          />
                        ))}
                      </div>

                      <div className="stage-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-lg"
                          style={{ flex: 1 }}
                          onClick={() => onStartJourneyTopic(tid)}
                        >
                          <Play size={18} /> שַׂחֲקִי עַכְשָׁו!
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          /* STANDARD ELEMENTARY HUB FOR ELIAV (6th) & HODAYA (4th) */
          <>
            <section className="subject-header-row">
              <div className="subject-tabs" role="tablist" aria-label="בחירת מקצוע">
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveSubject === 'math'}
                  className={`subject-tab ${effectiveSubject === 'math' ? 'active' : ''}`}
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
                  aria-selected={effectiveSubject === 'english'}
                  className={`subject-tab ${effectiveSubject === 'english' ? 'active' : ''}`}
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
                  <span>
                    🎯 יעד יומי: {child.todayExercises} / {child.dailyGoalCount} תרגילים
                  </span>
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
                      ? `נמשיך את אבחון ההיכרות ב${subjectLabel(effectiveSubject)}!`
                      : g(
                          child,
                          `מוכן לגלות את הרמה האמיתית שלך ב${subjectLabel(effectiveSubject)}?`,
                          `מוכנה לגלות את הרמה האמיתית שלך ב${subjectLabel(effectiveSubject)}?`
                        )}
                  </h2>
                  <p>
                    {diag.status === 'in-progress'
                      ? `ענית כבר על ${diag.answers.length} מתוך ${diagTotal} שאלות — אפשר להמשיך בדיוק מאיפה שעצרנו.`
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
                    <Sparkles size={18} /> המסלול האישי שלך ב{subjectLabel(effectiveSubject)} מותאם!
                  </div>
                  <div className="diag-summary-detail">
                    רמה מאובחנת: <strong>{gradeEstimateDescription(diag.currentEstGrade, child.grade)}</strong>
                    {diag.strengths.length > 0 && <span> · חוזקות: {diag.strengths.slice(0, 2).join(', ')}</span>}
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

              <button type="button" className="mode-card games-mode-card" onClick={() => onOpenQuickGames()}>
                <div className="mode-icon">
                  <Gamepad2 size={26} />
                </div>
                <div className="mode-body">
                  <h3>
                    {effectiveSubject === 'math' ? 'משחקוני חיזוק — לוח הכפל' : 'כרטיסיות מילים וסטודיו דיבור 🎙️'}
                  </h3>
                  <p>
                    {effectiveSubject === 'math'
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
    </div>
  );
};
