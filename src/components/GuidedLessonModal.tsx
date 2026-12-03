import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Play,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { getTopicsBySubject } from '../data/curriculum';
import { generateQuestionForTopic } from '../engine/diagnostic';
import { getAlternativeExplanations, getLessonStoryIntro } from '../engine/teacherExplainer';
import type { ChildProfile, CurriculumTopic, Question, Subject } from '../types';
import { registerBackHandler } from '../utils/backNavigation';
import { g, gradeLabel, resolveGenderedHebrew, subjectEmoji, subjectLabel } from '../utils/hebrew';
import { playSound, speakEnglish, speakHebrew, stopSpeaking } from '../utils/sound';
import { BidiMathText } from './BidiMathText';
import { MathDiagram } from './MathDiagram';
import { StopSpeechButton } from './StopSpeechControl';

interface GuidedLessonModalProps {
  child: ChildProfile;
  initialSubject: Subject;
  /** If provided, opens directly into the 4-step interactive lesson for this topic; otherwise opens the New-Material Catalog! */
  initialTopic?: CurriculumTopic | null;
  englishAccent: 'en-US' | 'en-GB';
  soundEnabled: boolean;
  onClose: () => void;
  /** Launches focused practice immediately after the child finishes learning the topic! */
  onStartTopicPractice: (topic: CurriculumTopic) => void;
}

type LessonStep = 'intro' | 'rules' | 'example' | 'warmup';

export const GuidedLessonModal: React.FC<GuidedLessonModalProps> = ({
  child,
  initialSubject,
  initialTopic = null,
  englishAccent,
  soundEnabled,
  onClose,
  onStartTopicPractice,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<Subject>(initialTopic?.subject || initialSubject);
  const [activeTopic, setActiveTopic] = useState<CurriculumTopic | null>(initialTopic);
  const [step, setStep] = useState<LessonStep>('intro');
  const [ruleIdx, setRuleIdx] = useState(0);
  const [showSimplerRule, setShowSimplerRule] = useState(false);

  // Live worked example + warm-up question generated fresh for activeTopic
  const [workedExample, setWorkedExample] = useState<Question | null>(() =>
    initialTopic ? generateQuestionForTopic(initialTopic.id, child.grade) : null
  );
  const [revealedSteps, setRevealedSteps] = useState(1);

  const [warmupQ, setWarmupQ] = useState<Question | null>(() =>
    initialTopic ? generateQuestionForTopic(initialTopic.id, child.grade) : null
  );
  const [warmupInput, setWarmupInput] = useState('');
  const [warmupStatus, setWarmupStatus] = useState<'idle' | 'correct' | 'try-again' | 'revealed'>('idle');
  const [warmupAltIdx, setWarmupAltIdx] = useState(0);

  const availableSubjects: Subject[] = useMemo(() => {
    if (child.grade === 0) return ['hebrew', 'math'];
    return ['math', 'geometry', 'english'];
  }, [child.grade]);

  const catalogTopics = useMemo(() => {
    return getTopicsBySubject(selectedSubject)
      .filter((t) => !(selectedSubject === 'math' && child.grade > 1 && t.grade <= 1))
      .sort((a, b) => a.grade - b.grade);
  }, [selectedSubject, child.grade]);

  const openTopicLesson = (topic: CurriculumTopic) => {
    stopSpeaking();
    const seen = new Set<string>();
    const ex = generateQuestionForTopic(topic.id, child.grade, undefined, seen);
    const wu = generateQuestionForTopic(topic.id, child.grade, undefined, seen);
    setActiveTopic(topic);
    setStep('intro');
    setRuleIdx(0);
    setShowSimplerRule(false);
    setWorkedExample(ex);
    setRevealedSteps(1);
    setWarmupQ(wu);
    setWarmupInput('');
    setWarmupStatus('idle');
    setWarmupAltIdx(0);
  };

  const handleClose = () => {
    stopSpeaking();
    onClose();
  };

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
    const norm = (s: string) =>
      s
        .trim()
        .toLowerCase()
        .replace(/,/g, '')
        .replace(/\s+/g, ' ');
    const userN = norm(rawAns);
    const accepted = [warmupQ.correctAnswer, ...(warmupQ.acceptedAnswers || [])].map(norm);
    const ok = accepted.includes(userN);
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
        {/* VIEW A: NEW-MATERIAL TOPIC CATALOG (missed class / learn ahead!) */}
        {/* ================================================================ */}
        {!activeTopic && (
          <div className="lesson-catalog-body">
            <p className="muted-note" style={{ marginTop: 0 }}>
              {g(
                child,
                'פספסת שיעור בכיתה, עוד לא למדתם נושא, או שבא לך להתקדם לחומר של הכיתה הבאה? בחר כל נושא — נסביר אותו מהתחלה בצורה ברורה ונתרגל יחד!',
                'פספסת שיעור בכיתה, עוד לא למדתם נושא, או שבא לך להתקדם לחומר של הכיתה הבאה? בחרי כל נושא — נסביר אותו מהתחלה בצורה ברורה ונתרגל יחד!'
              )}
            </p>

            <div className="section-switch-bar" style={{ marginBottom: 14 }}>
              {availableSubjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`seg-btn ${selectedSubject === sub ? 'active' : ''}`}
                  onClick={() => setSelectedSubject(sub)}
                >
                  {subjectEmoji(sub)} {subjectLabel(sub)}
                </button>
              ))}
            </div>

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
        {/* VIEW B: 4-STEP INTERACTIVE PRIVATE TUTOR LESSON                  */}
        {/* ================================================================ */}
        {activeTopic && (
          <div className="lesson-stage-wrap">
            {/* Step Progress Stepper */}
            <div className="lesson-stepper">
              {(
                [
                  { id: 'intro', num: '1', label: 'מה לומדים?' },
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

            {/* STEP 1: WARM REAL-LIFE INTRO */}
            {step === 'intro' && (
              <div className="lesson-card-stage">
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
                  <p className="lesson-story-text">{lessonIntroText}</p>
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

                  {workedExample.stimulus && (
                    <div
                      className="question-stimulus"
                      dir={workedExample.stimulusDir || 'ltr'}
                      style={{ margin: '10px 0' }}
                    >
                      {workedExample.stimulus}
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
                  {warmupQ.stimulus && (
                    <div className="question-stimulus" dir={warmupQ.stimulusDir || 'ltr'} style={{ margin: '10px 0' }}>
                      {warmupQ.stimulus}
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
                              <span dir={warmupQ.stimulusDir || 'auto'}>{opt}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="lesson-warmup-input-row">
                          <input
                            type="text"
                            dir="ltr"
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
                        <BidiMathText text={resolveGenderedHebrew(warmupQ.hints[0], child)} />
                      </p>
                    </div>
                  )}

                  {(warmupStatus === 'correct' || warmupStatus === 'revealed') && (
                    <div className={`feedback-panel ${warmupStatus === 'correct' ? 'is-ok' : 'is-learn'}`} style={{ marginTop: 12 }}>
                      <strong>
                        {warmupStatus === 'correct'
                          ? g(child, `🌟 אלוף ${child.name}! קלטת את החומר החדש בול!`, `🌟 אלופה ${child.name}! קלטת את החומר החדש בול!`)
                          : `💡 מעולה ששאלת! התשובה היא ${warmupQ.correctAnswer} — הנה הדרך הפשוטה:`}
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
          </div>
        )}
      </div>
    </div>
  );
};
