import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Play,
  Save,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  getRelevantConceptsForTopic,
  lookupConceptInGlossary,
  type ConceptEntry,
} from '../data/conceptGlossary';
import { getTopicsBySubject } from '../data/curriculum';
import { generateQuestionForTopic } from '../engine/diagnostic';
import { getAlternativeExplanations, getLessonStoryIntro, sanitizeHintNoSpoiler } from '../engine/teacherExplainer';
import type { ChildProfile, CurriculumTopic, GradeLevel, Question, Subject } from '../types';
import { registerBackHandler } from '../utils/backNavigation';
import { g, gradeLabel, resolveGenderedHebrew, subjectEmoji, subjectLabel } from '../utils/hebrew';
import { playSound, speakEnglish, speakHebrew, stopSpeaking } from '../utils/sound';
import { AnimatedLessonClip, hasMatchingLessonClip } from './AnimatedLessonClip';
import { BidiMathText } from './BidiMathText';
import { MathDiagram } from './MathDiagram';
import { StopSpeechButton } from './StopSpeechControl';

interface GuidedLessonModalProps {
  child: ChildProfile;
  initialSubject: Subject;
  /** If provided, opens directly into the 4-step interactive lesson for this topic; otherwise opens the New-Material Catalog! */
  initialTopic?: CurriculumTopic | null;
  initialStep?: 'intro' | 'rules' | 'example' | 'warmup';
  initialRuleIdx?: number;
  englishAccent: 'en-US' | 'en-GB';
  soundEnabled: boolean;
  onClose: () => void;
  /** Saves exact lesson step so the child can pause and continue later! */
  onSaveAndExit?: (saved: {
    subject: Subject;
    topicId: string;
    step: 'intro' | 'rules' | 'example' | 'warmup';
    ruleIdx: number;
  }) => void;
  /** Launches focused practice immediately after the child finishes learning the topic! */
  onStartTopicPractice: (topic: CurriculumTopic) => void;
}

type LessonStep = 'intro' | 'rules' | 'example' | 'warmup';

export const GuidedLessonModal: React.FC<GuidedLessonModalProps> = ({
  child,
  initialSubject,
  initialTopic = null,
  initialStep = 'intro',
  initialRuleIdx = 0,
  englishAccent,
  soundEnabled,
  onClose,
  onSaveAndExit,
  onStartTopicPractice,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<Subject>(initialTopic?.subject || initialSubject);
  const [catalogGradeFilter, setCatalogGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [activeTopic, setActiveTopic] = useState<CurriculumTopic | null>(initialTopic);
  const [step, setStep] = useState<LessonStep>(initialTopic ? initialStep : 'intro');
  const [ruleIdx, setRuleIdx] = useState(initialTopic ? initialRuleIdx : 0);
  const [showSimplerRule, setShowSimplerRule] = useState(false);

  // Interactive "Didn't understand a concept / Ask the teacher" helper inside every lesson!
  const [conceptQuery, setConceptQuery] = useState('');
  const [conceptAnswer, setConceptAnswer] = useState<{
    found: boolean;
    entry?: ConceptEntry;
    fallbackText?: string;
  } | null>(null);

  const generateLessonQuestion = (topicId: string, seen?: Set<string>, forWarmup = false): Question => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const q = generateQuestionForTopic(topicId, child.grade, undefined, seen);
      if (!forWarmup || (q.kind !== 'letter-trace' && q.kind !== 'speaking')) return q;
    }
    return generateQuestionForTopic(topicId, child.grade, undefined, seen);
  };

  // Live worked example + warm-up question generated fresh for activeTopic
  const [workedExample, setWorkedExample] = useState<Question | null>(() =>
    initialTopic ? generateLessonQuestion(initialTopic.id) : null
  );
  const [revealedSteps, setRevealedSteps] = useState(1);

  const [warmupQ, setWarmupQ] = useState<Question | null>(() =>
    initialTopic ? generateLessonQuestion(initialTopic.id, undefined, true) : null
  );
  const [warmupInput, setWarmupInput] = useState('');
  const [warmupSelectedTiles, setWarmupSelectedTiles] = useState<number[]>([]);
  const [warmupStatus, setWarmupStatus] = useState<'idle' | 'correct' | 'try-again' | 'revealed'>('idle');
  const [warmupAltIdx, setWarmupAltIdx] = useState(0);

  const availableSubjects: Subject[] = useMemo(() => {
    if (child.grade === 0) return ['hebrew', 'math'];
    return ['math', 'geometry', 'english'];
  }, [child.grade]);

  const catalogTopics = useMemo(() => {
    return getTopicsBySubject(selectedSubject)
      .filter((t) => !(selectedSubject === 'math' && child.grade > 1 && t.grade <= 1))
      .filter((t) => (catalogGradeFilter === 'all' ? true : t.grade === catalogGradeFilter))
      .sort((a, b) => a.grade - b.grade);
  }, [selectedSubject, child.grade, catalogGradeFilter]);

  const relevantConcepts = useMemo(
    () =>
      activeTopic
        ? getRelevantConceptsForTopic(activeTopic.id, activeTopic.subject, activeTopic.keywords, child.grade)
        : [],
    [activeTopic, child.grade]
  );

  const handleAskConcept = (rawTerm: string) => {
    const clean = rawTerm.trim();
    if (!clean) return;
    const hit = lookupConceptInGlossary(clean);
    if (hit) {
      setConceptAnswer({ found: true, entry: hit });
      if (soundEnabled) {
        speakHebrew(`${hit.term}: ${hit.simpleExplain}`, false);
      }
    } else if (activeTopic) {
      setConceptAnswer({
        found: false,
        fallbackText: `המושג "${clean}" קשור לנושא "${activeTopic.title}": ${activeTopic.summary.rules[0]?.body || activeTopic.shortDesc} ${g(child, 'נסה', 'נסי')} גם ללחוץ על אחד המושגים למעלה או על כפתור "לא הבנתי את השלב הזה"!`,
      });
    }
  };

  const openTopicLesson = (topic: CurriculumTopic) => {
    stopSpeaking();
    const seen = new Set<string>();
    const ex = generateLessonQuestion(topic.id, seen, false);
    const wu = generateLessonQuestion(topic.id, seen, true);
    setActiveTopic(topic);
    setStep('intro');
    setRuleIdx(0);
    setShowSimplerRule(false);
    setConceptQuery('');
    setConceptAnswer(null);
    setWorkedExample(ex);
    setRevealedSteps(1);
    setWarmupQ(wu);
    setWarmupInput('');
    setWarmupSelectedTiles([]);
    setWarmupStatus('idle');
    setWarmupAltIdx(0);
  };

  const handleClose = () => {
    stopSpeaking();
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    return registerBackHandler(() => {
      if (!initialTopic && activeTopic) {
        stopSpeaking();
        setActiveTopic(null);
        return true;
      }
      stopSpeaking();
      onClose();
      return true;
    });
  }, [initialTopic, activeTopic, onClose]);

  const checkWarmupAnswer = (rawAns: string) => {
    if (!warmupQ) return;
    const stripNikud = (s: string) => s.replace(/[\u0591-\u05C7]/g, '');
    const norm = (s: string) =>
      stripNikud(s)
        .trim()
        .toLowerCase()
        .replace(/,/g, '')
        .replace(/[.!?״"°]+$/g, '')
        .replace(/\s+/g, ' ');
    const userN = norm(rawAns);
    const accepted = [warmupQ.correctAnswer, ...(warmupQ.acceptedAnswers || [])].map(norm);
    let ok = accepted.includes(userN);
    if (!ok) {
      const userNum = Number(userN);
      if (Number.isFinite(userNum) && userN !== '') {
        ok = accepted.some((acc) => {
          const accNum = Number(acc);
          return Number.isFinite(accNum) && acc !== '' && Math.abs(userNum - accNum) < 0.001;
        });
      }
    }
    if (ok) {
      playSound('correct', soundEnabled);
      setWarmupStatus('correct');
    } else {
      playSound('gentle-try', soundEnabled);
      setWarmupStatus('try-again');
    }
  };

  const lessonIntroText = useMemo(
    () => (activeTopic ? getLessonStoryIntro(activeTopic, child) : ''),
    [activeTopic, child]
  );

  const warmupAlternatives = useMemo(
    () => (warmupQ && activeTopic ? getAlternativeExplanations(warmupQ, activeTopic, child) : []),
    [warmupQ, activeTopic, child]
  );

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div
        className="modal-card guided-lesson-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* HEADER */}
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="topic-emoji-lg">{activeTopic ? activeTopic.icon : '🎓'}</span>
            <div>
              <div className="eyebrow-tag">
                <GraduationCap size={15} />{' '}
                {activeTopic ? `שיעור למידה מודרך · ${subjectLabel(activeTopic.subject)}` : 'מצב למידה חדשה — שיעור פרטי עם המורה'}
              </div>
              <h2>
                {activeTopic
                  ? activeTopic.title
                  : g(
                      child,
                      `מה תרצה ללמוד היום, ${child.name}?`,
                      `מה תרצי ללמוד היום, ${child.name}?`
                    )}
              </h2>
            </div>
          </div>
          <div className="topbar-nav-group">
            <StopSpeechButton size="xs" label="עצור" alwaysShow={false} />
            {activeTopic && onSaveAndExit && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  stopSpeaking();
                  onSaveAndExit({
                    subject: activeTopic.subject,
                    topicId: activeTopic.id,
                    step,
                    ruleIdx,
                  });
                }}
              >
                <Save size={15} /> שמור וצא
              </button>
            )}
            {activeTopic && !initialTopic && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => {
                  stopSpeaking();
                  setActiveTopic(null);
                }}
              >
                ← לכל הנושאים
              </button>
            )}
            <button type="button" className="icon-pill" onClick={handleClose} aria-label="סגור">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* VIEW A: NEW-MATERIAL TOPIC CATALOG (Official MoE Grades 3-7!)    */}
        {/* ================================================================ */}
        {!activeTopic && (
          <div className="lesson-catalog-body">
            <p className="muted-note" style={{ marginTop: 0 }}>
              {g(
                child,
                'כל תוכנית משרד החינוך לממ״ד מכיתה ג׳ עד כיתה ז׳! פספסת שיעור או רוצה להקדים? בחר נושא לשיעור מונפש, ברור ומלא + תרגול מיידי!',
                'כל תוכנית משרד החינוך לממ״ד מכיתה ג׳ עד כיתה ז׳! פספסת שיעור או רוצה להקדים? בחרי נושא לשיעור מונפש, ברור ומלא + תרגול מיידי!'
              )}
            </p>

            <div className="section-switch-bar" style={{ marginBottom: 10 }}>
              {availableSubjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`seg-btn ${selectedSubject === sub ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedSubject(sub);
                    setCatalogGradeFilter('all');
                  }}
                >
                  {subjectEmoji(sub)} {subjectLabel(sub)}
                </button>
              ))}
            </div>

            {child.grade > 0 && (
              <div className="filter-pills-row" style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  className={`filter-pill ${catalogGradeFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setCatalogGradeFilter('all')}
                >
                  כל הכיתות (ג׳–ז׳)
                </button>
                {([3, 4, 5, 6, 7] as GradeLevel[]).map((gr) => (
                  <button
                    key={gr}
                    type="button"
                    className={`filter-pill ${catalogGradeFilter === gr ? 'active' : ''}`}
                    onClick={() => setCatalogGradeFilter(gr)}
                  >
                    {gradeLabel(gr)}
                  </button>
                ))}
              </div>
            )}

            <div className="lesson-catalog-grid">
              {catalogTopics.map((topic) => {
                const m = child.mastery[topic.id];
                const relTag =
                  topic.grade < child.grade
                    ? { text: '🌱 חיזוק בסיס', cls: 'tag-base' }
                    : topic.grade === child.grade
                      ? { text: '⭐ הכיתה שלי', cls: 'tag-current' }
                      : { text: '🚀 חומר מתקדם קדימה', cls: 'tag-ahead' };
                return (
                  <button
                    key={topic.id}
                    type="button"
                    className="lesson-catalog-card"
                    onClick={() => openTopicLesson(topic)}
                  >
                    <div className="lesson-cat-top">
                      <span className="lesson-cat-icon">{topic.icon}</span>
                      <span className={`lesson-rel-pill ${relTag.cls}`}>{relTag.text}</span>
                    </div>
                    <strong>{topic.title}</strong>
                    <p>{topic.shortDesc}</p>
                    <div className="lesson-cat-foot">
                      <span className="grade-pill">{gradeLabel(topic.grade)}</span>
                      <span className="lesson-go-cta">
                        {m && m.attempts > 0 ? `שליטה ${m.score}% · למד שוב ←` : 'התחל שיעור ←'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW B: 4-STEP INTERACTIVE PRIVATE TUTOR LESSON + ANIMATED CLIP  */}
        {/* ================================================================ */}
        {activeTopic && (
          <div className="lesson-stage-wrap">
            {/* Step Progress Stepper */}
            <div className="lesson-stepper">
              {(
                [
                  { id: 'intro', num: '1', label: 'הדגמה והיכרות' },
                  { id: 'rules', num: '2', label: 'כללי המפתח' },
                  { id: 'example', num: '3', label: 'דוגמה פתורה' },
                  { id: 'warmup', num: '4', label: 'בדיקה ותרגול!' },
                ] as { id: LessonStep; num: string; label: string }[]
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`lesson-step-pill ${step === st.id ? 'active' : ''}`}
                  onClick={() => {
                    stopSpeaking();
                    setStep(st.id);
                  }}
                >
                  <span className="step-num">{st.num}</span>
                  <span>{st.label}</span>
                </button>
              ))}
            </div>

            {/* STEP 1: ANIMATED VISUAL CLIP + WARM REAL-LIFE INTRO */}
            {step === 'intro' && (
              <div className="lesson-card-stage">
                {hasMatchingLessonClip(activeTopic) && (
                  <AnimatedLessonClip topic={activeTopic} soundEnabled={soundEnabled} />
                )}

                <div className="lesson-intro-hero">
                  <div className="lesson-intro-head">
                    <h3>✨ {activeTopic.summary.title}</h3>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() =>
                        speakHebrew(`${activeTopic.summary.title}. ${lessonIntroText} טיפ זהב: ${activeTopic.summary.tip}`)
                      }
                    >
                      <Volume2 size={16} /> הקרא לי בקול
                    </button>
                  </div>
                  <p className="lesson-story-text">
                    <BidiMathText text={lessonIntroText} separateEquations={false} />
                  </p>
                  <div className="summary-tip-box" style={{ marginTop: 12 }}>
                    <Lightbulb size={20} />
                    <span>
                      <strong>סוד המורה לנושא הזה: </strong>
                      <BidiMathText text={resolveGenderedHebrew(activeTopic.summary.tip, child)} />
                    </span>
                  </div>
                </div>

                <div className="lesson-nav-footer">
                  <span className="muted-note">
                    {activeTopic.summary.rules.length} כללים קצרים + דוגמה פתורה + שאלת חימום
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => {
                      stopSpeaking();
                      setRuleIdx(0);
                      setShowSimplerRule(false);
                      setStep('rules');
                    }}
                  >
                    יאללה, נלמד את הכללים! <ChevronLeft size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: INTERACTIVE RULES CARD-BY-CARD */}
            {step === 'rules' && (
              <div className="lesson-card-stage">
                {(() => {
                  const rules = activeTopic.summary.rules;
                  const rule = rules[ruleIdx] || rules[0];
                  const isMathLike = activeTopic.subject === 'math' || activeTopic.subject === 'geometry';
                  return (
                    <>
                      <div className="lesson-rule-counter">
                        כלל {ruleIdx + 1} מתוך {rules.length}
                      </div>
                      <div className="summary-rule-card lesson-focus-rule">
                        <div className="lesson-intro-head">
                          <h3>
                            <BookOpen size={18} /> {rule.heading}
                          </h3>
                          <button
                            type="button"
                            className="btn btn-soft btn-xs"
                            onClick={() => speakHebrew(`${rule.heading}. ${rule.body}`)}
                          >
                            <Volume2 size={14} /> הקרא
                          </button>
                        </div>
                        <p className="lesson-rule-body">
                          <BidiMathText text={resolveGenderedHebrew(rule.body, child)} />
                        </p>
                        {rule.example && (
                          <div
                            className="summary-example lesson-big-example"
                            dir={rule.exampleDir || (isMathLike ? 'ltr' : 'rtl')}
                          >
                            <span>
                              {isMathLike && rule.exampleDir !== 'ltr' ? (
                                <BidiMathText text={rule.example} />
                              ) : (
                                rule.example
                              )}
                            </span>
                            {activeTopic.subject === 'english' && (
                              <button
                                type="button"
                                className="audio-mini-btn"
                                onClick={() => speakEnglish(rule.example!.replace(/\|/g, '. '), englishAccent, false)}
                                title="השמע דוגמה באנגלית"
                              >
                                <Volume2 size={16} />
                              </button>
                            )}
                          </div>
                        )}

                        {/* "Still don't understand this rule?" extra plain-language helper */}
                        <div style={{ marginTop: 12 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setShowSimplerRule((v) => !v)}
                          >
                            <HelpCircle size={15} />{' '}
                            {showSimplerRule ? 'הסתר הסבר נוסף' : '🤔 לא הבנתי את השלב הזה — הסבר פשוט יותר!'}
                          </button>
                          {showSimplerRule && (
                            <div className="lesson-simpler-box">
                              <strong>💡 במילים הכי פשוטות שיש:</strong>
                              <p>
                                {workedExample
                                  ? getAlternativeExplanations(workedExample, activeTopic, child)[0]?.body
                                  : resolveGenderedHebrew(activeTopic.summary.tip, child)}
                              </p>
                              <p className="muted-note" style={{ marginTop: 4 }}>
                                טיפ: בשלב הבא (דוגמה פתורה) נראה בדיוק איך מיישמים את זה בתרגיל אמיתי!
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="lesson-nav-footer">
                        <button
                          type="button"
                          className="btn btn-soft"
                          onClick={() => {
                            stopSpeaking();
                            setShowSimplerRule(false);
                            if (ruleIdx > 0) setRuleIdx((i) => i - 1);
                            else setStep('intro');
                          }}
                        >
                          <ChevronRight size={16} /> הקודם
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => {
                            stopSpeaking();
                            setShowSimplerRule(false);
                            if (ruleIdx + 1 < rules.length) {
                              setRuleIdx((i) => i + 1);
                            } else {
                              setRevealedSteps(1);
                              setStep('example');
                            }
                          }}
                        >
                          {ruleIdx + 1 < rules.length ? 'לכלל הבא' : 'לדוגמה פתורה עם המורה!'}{' '}
                          <ChevronLeft size={16} />
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {/* STEP 3: INTERACTIVE WORKED EXAMPLE STEP-BY-STEP */}
            {step === 'example' && workedExample && (
              <div className="lesson-card-stage">
                <div className="lesson-example-card">
                  <div className="lesson-intro-head">
                    <span className="eyebrow-tag">
                      <Sparkles size={14} /> דוגמה פתורה שלב-אחר-שלב
                    </span>
                    <button
                      type="button"
                      className="btn btn-soft btn-xs"
                      onClick={() => {
                        const fresh = generateQuestionForTopic(activeTopic.id, child.grade);
                        setWorkedExample(fresh);
                        setRevealedSteps(1);
                      }}
                    >
                      🔄 דוגמה נוספת
                    </button>
                  </div>

                  <div className="lesson-example-prompt">
                    <BidiMathText text={resolveGenderedHebrew(workedExample.promptHe, child)} />
                  </div>

                  {workedExample.passage && (
                    <div className="reading-passage" dir="ltr" style={{ margin: '10px 0' }}>
                      <div className="passage-title">{workedExample.passage.title}</div>
                      {workedExample.passage.paragraphs.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>
                  )}

                  {(workedExample.audioText || workedExample.audioHe) && (
                    <div className="audio-controls-row" style={{ margin: '8px 0' }}>
                      {workedExample.audioText && (
                        <>
                          <button
                            type="button"
                            className="btn btn-soft btn-xs"
                            onClick={() => speakEnglish(workedExample.audioText!, englishAccent, false)}
                          >
                            <Volume2 size={15} /> האזן באנגלית
                          </button>
                          <button
                            type="button"
                            className="btn btn-soft btn-xs"
                            onClick={() => speakEnglish(workedExample.audioText!, englishAccent, true)}
                          >
                            🐢 לאט וברור
                          </button>
                        </>
                      )}
                      {workedExample.audioHe && (
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          onClick={() => speakHebrew(workedExample.audioHe!, false)}
                        >
                          <Volume2 size={15} /> הקרא בקול
                        </button>
                      )}
                    </div>
                  )}

                  {workedExample.stimulus && (
                    <div
                      className="question-stimulus"
                      dir={workedExample.stimulusDir || 'ltr'}
                      style={{ margin: '10px 0' }}
                    >
                      {workedExample.subject === 'math' || workedExample.subject === 'geometry' ? (
                        <BidiMathText text={workedExample.stimulus} separateEquations={false} />
                      ) : (
                        workedExample.stimulus
                      )}
                    </div>
                  )}

                  {workedExample.diagram && (
                    <div style={{ margin: '8px 0' }}>
                      <MathDiagram diagram={workedExample.diagram} />
                    </div>
                  )}

                  <div className="lesson-worked-steps">
                    <strong>🧭 כך המורה פותר את התרגיל צעד אחרי צעד:</strong>
                    <ol>
                      {workedExample.explanationSteps.slice(0, revealedSteps).map((st, idx) => (
                        <li key={idx}>
                          <BidiMathText text={resolveGenderedHebrew(st, child)} />
                        </li>
                      ))}
                    </ol>
                    {revealedSteps < workedExample.explanationSteps.length ? (
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        style={{ marginTop: 8 }}
                        onClick={() => setRevealedSteps((n) => n + 1)}
                      >
                        👈 הצג את השלב הבא ({revealedSteps}/{workedExample.explanationSteps.length})
                      </button>
                    ) : (
                      <div className="lesson-final-ans-pill">
                        ✅ תשובה סופית:{' '}
                        <strong dir={workedExample.stimulusDir || 'ltr'}>{workedExample.correctAnswer}</strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lesson-nav-footer">
                  <button type="button" className="btn btn-soft" onClick={() => setStep('rules')}>
                    <ChevronRight size={16} /> חזרה לכללים
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => {
                      stopSpeaking();
                      setStep('warmup');
                    }}
                  >
                    עכשיו תורך לנסות שאלת חימום! <ChevronLeft size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: GENTLE WARM-UP CHECK + LAUNCH FULL PRACTICE! */}
            {step === 'warmup' && warmupQ && (
              <div className="lesson-card-stage">
                <div className="lesson-example-card">
                  <div className="eyebrow-tag">🎯 שאלת חימום בלי לחץ (לבדוק שהבנו!)</div>
                  <div className="lesson-example-prompt" style={{ marginTop: 8 }}>
                    <BidiMathText text={resolveGenderedHebrew(warmupQ.promptHe, child)} />
                  </div>
                  {warmupQ.passage && (
                    <div className="reading-passage" dir="ltr" style={{ margin: '10px 0' }}>
                      <div className="passage-title">{warmupQ.passage.title}</div>
                      {warmupQ.passage.paragraphs.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>
                  )}
                  {(warmupQ.audioText || warmupQ.audioHe) && (
                    <div className="audio-controls-row" style={{ margin: '8px 0' }}>
                      {warmupQ.audioText && (
                        <>
                          <button
                            type="button"
                            className="btn btn-soft btn-xs"
                            onClick={() => speakEnglish(warmupQ.audioText!, englishAccent, false)}
                          >
                            <Volume2 size={15} /> האזן באנגלית
                          </button>
                          <button
                            type="button"
                            className="btn btn-soft btn-xs"
                            onClick={() => speakEnglish(warmupQ.audioText!, englishAccent, true)}
                          >
                            🐢 לאט וברור
                          </button>
                        </>
                      )}
                      {warmupQ.audioHe && (
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          onClick={() => speakHebrew(warmupQ.audioHe!, false)}
                        >
                          <Volume2 size={15} /> הקרא בקול
                        </button>
                      )}
                    </div>
                  )}
                  {warmupQ.stimulus && (
                    <div className="question-stimulus" dir={warmupQ.stimulusDir || 'ltr'} style={{ margin: '10px 0' }}>
                      {warmupQ.subject === 'math' || warmupQ.subject === 'geometry' ? (
                        <BidiMathText text={warmupQ.stimulus} separateEquations={false} />
                      ) : (
                        warmupQ.stimulus
                      )}
                    </div>
                  )}
                  {warmupQ.diagram && <MathDiagram diagram={warmupQ.diagram} />}

                  {warmupStatus !== 'correct' && warmupStatus !== 'revealed' && (
                    <div style={{ marginTop: 12 }}>
                      {warmupQ.options && warmupQ.options.length > 0 ? (
                        <div className="options-grid">
                          {warmupQ.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              className="option-btn"
                              onClick={() => checkWarmupAnswer(opt)}
                            >
                              {warmupQ.subject === 'math' || warmupQ.subject === 'geometry' ? (
                                <BidiMathText text={opt} separateEquations={false} />
                              ) : (
                                <span dir={warmupQ.stimulusDir || 'auto'}>{opt}</span>
                              )}
                            </button>
                          ))}
                        </div>
                      ) : warmupQ.kind === 'word-tiles' && warmupQ.tiles && warmupQ.tiles.length > 0 ? (
                        <div className="tiles-area">
                          <div className="tiles-dropzone" dir={warmupQ.tileJoin === '' ? 'rtl' : 'ltr'}>
                            {warmupSelectedTiles.length === 0 ? (
                              <span className="muted-note">לחצו על המילים/הברות לפי הסדר:</span>
                            ) : (
                              warmupSelectedTiles.map((tIdx, pos) => (
                                <button
                                  key={`${tIdx}-${pos}`}
                                  type="button"
                                  className="word-tile chosen"
                                  onClick={() =>
                                    setWarmupSelectedTiles((prev) => prev.filter((_, p) => p !== pos))
                                  }
                                >
                                  {warmupQ.tiles![tIdx]}
                                </button>
                              ))
                            )}
                          </div>
                          <div className="tiles-bank" dir={warmupQ.tileJoin === '' ? 'rtl' : 'ltr'}>
                            {warmupQ.tiles.map((word, idx) => {
                              const used = warmupSelectedTiles.includes(idx);
                              return (
                                <button
                                  key={`${word}-${idx}`}
                                  type="button"
                                  disabled={used}
                                  className={`word-tile ${used ? 'used' : ''}`}
                                  onClick={() => setWarmupSelectedTiles((prev) => [...prev, idx])}
                                >
                                  {word}
                                </button>
                              );
                            })}
                          </div>
                          <div className="chip-row" style={{ marginTop: 10 }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={warmupSelectedTiles.length === 0}
                              onClick={() => {
                                const sep = warmupQ.tileJoin ?? ' ';
                                const assembled = warmupSelectedTiles.map((i) => warmupQ.tiles![i]).join(sep);
                                checkWarmupAnswer(assembled);
                              }}
                            >
                              בדוק תשובה ✓
                            </button>
                            {warmupSelectedTiles.length > 0 && (
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => setWarmupSelectedTiles([])}
                              >
                                נקה
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="lesson-warmup-input-row">
                          <input
                            type="text"
                            dir={warmupQ.subject === 'hebrew' ? 'rtl' : 'ltr'}
                            className="big-answer-input"
                            placeholder={warmupQ.kind === 'numeric-input' ? 'הקלידו מספר...' : 'הקלידו תשובה...'}
                            value={warmupInput}
                            onChange={(e) => setWarmupInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && warmupInput.trim() && checkWarmupAnswer(warmupInput)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={!warmupInput.trim()}
                            onClick={() => checkWarmupAnswer(warmupInput)}
                          >
                            בדוק תשובה ✓
                          </button>
                        </div>
                      )}
                      <div className="chip-row" style={{ marginTop: 10 }}>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => setWarmupStatus('revealed')}
                        >
                          🤔 {g(child, 'לא בטוח — הראה לי את ההסבר!', 'לא בטוחה — הראה לי את ההסבר!')}
                        </button>
                      </div>
                    </div>
                  )}

                  {warmupStatus === 'try-again' && (
                    <div className="lesson-simpler-box" style={{ marginTop: 10 }}>
                      <strong>
                        💛 כמעט! אל דאגה, {g(child, 'בוא נבדוק', 'בואי נבדוק')} רמז קטן וננסה שוב:
                      </strong>
                      <p>
                        <BidiMathText text={sanitizeHintNoSpoiler(warmupQ.hints[0], warmupQ.correctAnswer, child)} />
                      </p>
                    </div>
                  )}

                  {(warmupStatus === 'correct' || warmupStatus === 'revealed') && (
                    <div className={`feedback-panel ${warmupStatus === 'correct' ? 'is-ok' : 'is-learn'}`} style={{ marginTop: 12 }}>
                      <strong>
                        {warmupStatus === 'correct'
                          ? g(child, `🌟 אלוף ${child.name}! קלטת את החומר החדש בול!`, `🌟 אלופה ${child.name}! קלטת את החומר החדש בול!`)
                          : (
                            <>
                              💡 מעולה ששאלת! התשובה היא{' '}
                              <BidiMathText text={warmupQ.correctAnswer} separateEquations={false} /> — הנה הדרך הפשוטה:
                            </>
                          )}
                      </strong>
                      <ol style={{ marginTop: 8 }}>
                        {warmupQ.explanationSteps.map((st, idx) => (
                          <li key={idx}>
                            <BidiMathText text={resolveGenderedHebrew(st, child)} />
                          </li>
                        ))}
                      </ol>
                      {warmupStatus === 'revealed' && warmupAlternatives.length > 0 && (
                        <div style={{ marginTop: 10 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setWarmupAltIdx((i) => i + 1)}
                          >
                            🤔 עדיין לא הבנתי — הסבר לי בדרך אחרת!
                          </button>
                          {warmupAltIdx > 0 && (
                            <div className="lesson-simpler-box" style={{ marginTop: 8 }}>
                              <strong>{warmupAlternatives[(warmupAltIdx - 1) % warmupAlternatives.length].title}</strong>
                              <p>
                                <BidiMathText
                                  text={warmupAlternatives[(warmupAltIdx - 1) % warmupAlternatives.length].body}
                                />
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="lesson-nav-footer">
                  <button type="button" className="btn btn-soft" onClick={() => setStep('example')}>
                    <ChevronRight size={16} /> חזרה לדוגמה
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => {
                      stopSpeaking();
                      onStartTopicPractice(activeTopic);
                    }}
                  >
                    <Play size={18} />{' '}
                    {g(
                      child,
                      'מעולה! בוא נתרגל עכשיו את מה שלמדתי (6 תרגילים) ←',
                      'מעולה! בואי נתרגל עכשיו את מה שלמדתי (6 תרגילים) ←'
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* INTERACTIVE CONCEPT TUTOR: "Didn't understand a word/term? Type or click!" */}
            <div className="lesson-concept-tutor">
              <div className="concept-tutor-head">
                <strong>
                  💬 {g(child, 'יש מושג או מילה שלא הבנת? שאל אותי מיד!', 'יש מושג או מילה שלא הבנת? שאלי אותי מיד!')}
                </strong>
              </div>
              {relevantConcepts.length > 0 && (
                <div className="concept-chips-row">
                  {relevantConcepts.map((c) => (
                    <button
                      key={c.term}
                      type="button"
                      className={`concept-chip-btn ${conceptAnswer?.entry?.term === c.term ? 'active' : ''}`}
                      onClick={() => {
                        setConceptQuery(c.term);
                        handleAskConcept(c.term);
                      }}
                    >
                      {c.emoji} מה זה {c.term}?
                    </button>
                  ))}
                </div>
              )}
              <form
                className="concept-ask-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskConcept(conceptQuery);
                }}
              >
                <input
                  type="text"
                  className="text-input"
                  placeholder="הקלידו כל מושג שלא ברור (למשל: מונה, מכנה, היקף, שטח, משוואה, Past Simple)..."
                  value={conceptQuery}
                  onChange={(e) => setConceptQuery(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={!conceptQuery.trim()}>
                  <Send size={15} /> הסבר לי
                </button>
              </form>
              {conceptAnswer && (
                <div className="concept-answer-box">
                  {conceptAnswer.found && conceptAnswer.entry ? (
                    <>
                      <div className="concept-answer-top">
                        <strong>
                          {conceptAnswer.entry.emoji} {conceptAnswer.entry.term}:
                        </strong>
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          onClick={() =>
                            speakHebrew(
                              `${conceptAnswer.entry!.term}: ${conceptAnswer.entry!.simpleExplain} לדוגמה: ${conceptAnswer.entry!.example}`
                            )
                          }
                        >
                          <Volume2 size={14} /> הקרא
                        </button>
                      </div>
                      <p>
                        <BidiMathText text={conceptAnswer.entry.simpleExplain} separateEquations={false} />
                      </p>
                      <div className="concept-answer-example">
                        <strong>דוגמה: </strong>
                        <BidiMathText text={conceptAnswer.entry.example} separateEquations={false} />
                      </div>
                    </>
                  ) : (
                    <p>
                      <BidiMathText text={conceptAnswer.fallbackText || ''} separateEquations={false} />
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
