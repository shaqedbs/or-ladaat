import { CURRICULUM_TOPICS, getTopicById, getTopicsBySubject } from '../data/curriculum';
import { generateExpandedTopicQuestion } from '../data/curriculumExpansion';
import { generateEnglishByGradeStrand, generateEnglishQuestion } from '../data/englishBank';
import { generateHebrewByLevelStrand, generateHebrewQuestion } from '../data/hebrewBank';
import { generateMathByGradeStrand, generateMathQuestion } from '../data/mathGenerator';
import type { ChildProfile, DiagnosticAnswerRecord, DiagnosticState, GradeLevel, Question, Subject } from '../types';
import { generateUniqueWithHistory } from '../utils/antiRepeat';
import { getLocalDayNumber } from '../utils/hebrew';

/** Version 2 = Comprehensive Multi-Topic Diagnostic Assessment (v2.3.0+) */
export const DIAGNOSTIC_VERSION = 2;

export const DIAGNOSTIC_MATH_TOTAL = 20;
export const DIAGNOSTIC_GEOMETRY_TOTAL = 12;
export const DIAGNOSTIC_ENGLISH_TOTAL = 18;
export const DIAGNOSTIC_HEBREW_TOTAL = 14;
export const DIAGNOSTIC_KINDER_MATH_TOTAL = 12;

// Backward-compatible named exports
export const DIAGNOSTIC_TOTAL_QUESTIONS = DIAGNOSTIC_MATH_TOTAL;
export const KINDERGARTEN_DIAGNOSTIC_TOTAL = DIAGNOSTIC_HEBREW_TOTAL;

export function getDiagnosticTotalForSubject(subject: Subject, childGrade?: GradeLevel): number {
  if (subject === 'hebrew') return DIAGNOSTIC_HEBREW_TOTAL;
  if (subject === 'geometry') return DIAGNOSTIC_GEOMETRY_TOTAL;
  if (subject === 'math' && childGrade !== undefined && childGrade <= 1) return DIAGNOSTIC_KINDER_MATH_TOTAL;
  return subject === 'english' ? DIAGNOSTIC_ENGLISH_TOTAL : DIAGNOSTIC_MATH_TOTAL;
}

const STRANDS: Record<Subject, { key: string; label: string }[]> = {
  math: [
    { key: 'numbers', label: 'מספרים ופעולות חשבון' },
    { key: 'fractions', label: 'שברים, עשרוניים ואחוזים' },
    { key: 'reasoning', label: 'בעיות מילוליות, נתונים והעשרה' },
  ],
  geometry: [
    { key: 'geometry', label: 'צורות, זוויות, שטחים, היקפים, מידות ונפח' },
  ],
  english: [
    { key: 'vocabulary', label: 'קריאה ואוצר מילים' },
    { key: 'grammar', label: 'דקדוק ותחביר' },
    { key: 'reading', label: 'הבנת הנקרא' },
    { key: 'skills', label: 'שמיעה, איות והרכבת משפטים' },
  ],
  hebrew: [
    { key: 'letters', label: 'הכרת אותיות וצלילים' },
    { key: 'phonemic', label: 'צליל פותח ומודעות פונולוגית' },
    { key: 'nikud', label: 'קריאה עם ניקוד והברות' },
    { key: 'reading', label: 'בניית מילים וקריאה ראשונה' },
  ],
};

const KINDER_MATH_STRANDS: { key: string; label: string }[] = [
  { key: 'numbers', label: 'ספירה, השוואה, חיבור וחיסור' },
  { key: 'geometry', label: 'צורות הנדסיות לגן' },
];

function getStrandsForChild(subject: Subject, childGrade: GradeLevel): { key: string; label: string }[] {
  if (subject === 'math' && childGrade <= 1) return KINDER_MATH_STRANDS;
  if (subject === 'math' && childGrade >= 6) {
    return [...STRANDS.math, { key: 'algebra', label: 'אלגברה, משוואות ומספרים מכוונים' }];
  }
  return STRANDS[subject];
}

function clampGrade(n: number, subject: Subject, childGrade: GradeLevel): GradeLevel {
  if (subject === 'hebrew') {
    return (n >= 0.75 ? 1 : 0) as GradeLevel;
  }
  if (subject === 'geometry') {
    return Math.max(3, Math.min(7, Math.round(n))) as GradeLevel;
  }
  const min = subject === 'math' ? (childGrade <= 1 ? 0 : 2) : 3;
  const max = subject === 'math' && childGrade <= 1 ? 2 : 7;
  const clamped = Math.max(min, Math.min(max, Math.round(n)));
  return clamped as GradeLevel;
}

/**
 * Selects the next adaptive diagnostic question while maximizing coverage across
 * as many distinct curriculum topics as possible around the child's current estimated level!
 */
export function getNextDiagnosticQuestion(
  diag: DiagnosticState,
  child: ChildProfile,
  sessionSeen?: Set<string>
): Question {
  const strands = getStrandsForChild(diag.subject, child.grade);
  const answers = Array.isArray(diag.answers) ? diag.answers : [];
  const idx = answers.length;
  const strandObj = strands[idx % strands.length];
  const strandEst = diag.strandEstimates?.[strandObj.key] ?? diag.currentEstGrade ?? child.grade;
  const askedTopicIds = new Set(answers.map((a) => a.topicId));

  // Kindergarten Hebrew — systematically sweep across all early literacy topics (excluding tracing for clean auto-assessment)
  if (diag.subject === 'hebrew') {
    const hebTopics = getTopicsBySubject('hebrew').filter((t) => t.id !== 'heb-writing-0');
    const strandTopics = hebTopics.filter((t) => t.strand === strandObj.key);
    const unseenInStrand = strandTopics.filter((t) => !askedTopicIds.has(t.id));
    if (unseenInStrand.length > 0) {
      return generateQuestionForTopic(unseenInStrand[0].id, child.grade, undefined, sessionSeen);
    }
    const anyUnseen = hebTopics.filter((t) => !askedTopicIds.has(t.id));
    if (anyUnseen.length > 0) {
      return generateQuestionForTopic(anyUnseen[0].id, child.grade, undefined, sessionSeen);
    }
    return generateUniqueWithHistory(
      `diag-hebrew-${strandObj.key}`,
      () => generateHebrewByLevelStrand(strandEst, strandObj.key),
      sessionSeen
    );
  }

  // Kindergarten Math — cover counting, shapes, comparisons, addition, subtraction & Grade 1–2 stretch!
  if (diag.subject === 'math' && child.grade <= 1) {
    const kinderMathIds = ['math-count-0', 'math-shapes-0', 'math-compare-0', 'math-add-0', 'math-sub-0', 'math-add-sub-2'];
    const unseen = kinderMathIds.filter((id) => !askedTopicIds.has(id));
    if (unseen.length > 0) {
      return generateQuestionForTopic(unseen[0], child.grade, undefined, sessionSeen);
    }
    const targetGrade = clampGrade(strandEst, 'math', child.grade);
    const fallbackTid = kinderMathIds[idx % kinderMathIds.length];
    return generateQuestionForTopic(targetGrade >= 2 ? 'math-add-sub-2' : fallbackTid, targetGrade, undefined, sessionSeen);
  }

  // Dedicated Geometry Diagnostic (Grades 3–7) — sweeps all geometry topics adaptively!
  if (diag.subject === 'geometry') {
    const targetGrade = clampGrade(strandEst, 'geometry', child.grade);
    const geoTopics = getTopicsBySubject('geometry');
    const unseenGeo = geoTopics
      .filter((t) => !askedTopicIds.has(t.id))
      .sort((a, b) => Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade));
    if (unseenGeo.length > 0) {
      return generateQuestionForTopic(unseenGeo[0].id, targetGrade, undefined, sessionSeen);
    }
    const nearGeo = [...geoTopics].sort((a, b) => Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade));
    const chosen = nearGeo[idx % Math.min(3, nearGeo.length)] || nearGeo[0];
    return generateQuestionForTopic(chosen.id, targetGrade, undefined, sessionSeen);
  }

  // Grades 2–7 Math & English: pick an UNSEEN curriculum topic in the target strand closest to current adaptive estimate!
  const targetGrade = clampGrade(strandEst, diag.subject, child.grade);
  const subjectTopics = getTopicsBySubject(diag.subject).filter((t) => {
    if (diag.subject === 'math' && t.grade <= 1) return false;
    if (t.id === 'eng-speaking-4') return false;
    return true;
  });

  const unseenInStrand = subjectTopics
    .filter((t) => t.strand === strandObj.key && !askedTopicIds.has(t.id))
    .sort((a, b) => Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade));

  if (unseenInStrand.length > 0 && Math.abs(unseenInStrand[0].grade - targetGrade) <= 2) {
    return generateQuestionForTopic(unseenInStrand[0].id, targetGrade, undefined, sessionSeen);
  }

  const unseenAny = subjectTopics
    .filter((t) => !askedTopicIds.has(t.id))
    .sort((a, b) => Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade));

  if (unseenAny.length > 0 && Math.abs(unseenAny[0].grade - targetGrade) <= 1) {
    return generateQuestionForTopic(unseenAny[0].id, targetGrade, undefined, sessionSeen);
  }

  if (diag.subject === 'math') {
    const mathStrand = strandObj.key === 'algebra' ? 'reasoning' : strandObj.key;
    return generateUniqueWithHistory(
      `diag-math-${targetGrade}-${mathStrand}`,
      () => generateMathByGradeStrand(targetGrade, mathStrand),
      sessionSeen
    );
  }
  return generateUniqueWithHistory(
    `diag-eng-${targetGrade}-${strandObj.key}`,
    () => generateEnglishByGradeStrand(targetGrade, strandObj.key),
    sessionSeen
  );
}

export function recordDiagnosticAnswer(
  diag: DiagnosticState,
  child: ChildProfile,
  question: Question,
  outcome: 'correct' | 'wrong' | 'dont-know'
): DiagnosticState {
  const strands = getStrandsForChild(diag.subject, child.grade);
  const isHeb = diag.subject === 'hebrew';
  const isKinderMath = diag.subject === 'math' && child.grade <= 1;
  const minGrade = isHeb || isKinderMath ? 0 : diag.subject === 'math' ? 2 : 3;
  const maxGrade = isHeb ? 1.2 : isKinderMath ? 2 : 7;
  const prevStrandEst = diag.strandEstimates?.[question.strand] ?? diag.currentEstGrade ?? child.grade;
  const prevOverall = diag.currentEstGrade ?? child.grade;

  const stepScale = isHeb || isKinderMath ? 0.3 : 0.85;
  const delta = (outcome === 'correct' ? 0.58 : outcome === 'wrong' ? -0.5 : -0.72) * stepScale;
  const nextStrandEst = Math.max(minGrade, Math.min(maxGrade, Number((prevStrandEst + delta).toFixed(2))));
  const nextOverall = Math.max(minGrade, Math.min(maxGrade, Number((prevOverall + delta * 0.45).toFixed(2))));

  const rec: DiagnosticAnswerRecord = {
    questionId: question.id,
    topicId: question.topicId,
    strand: question.strand,
    grade: question.grade,
    outcome,
  };

  const answers = [...(Array.isArray(diag.answers) ? diag.answers : []), rec];
  const strandEstimates = {
    ...(diag.strandEstimates || {}),
    [question.strand]: nextStrandEst,
  };

  const totalNeeded = getDiagnosticTotalForSubject(diag.subject, child.grade);
  const isCompleted = answers.length >= totalNeeded;
  if (!isCompleted) {
    return {
      ...diag,
      status: 'in-progress',
      diagnosticVersion: DIAGNOSTIC_VERSION,
      currentEstGrade: nextOverall,
      strandEstimates,
      answers,
      updatedAt: Date.now(),
    };
  }

  // Compute detailed per-topic breakdown for rich child & parent reports!
  const topicBreakdown: Record<string, { title: string; correct: number; total: number }> = {};
  for (const a of answers) {
    const t = getTopicById(a.topicId);
    const title = t?.title || a.topicId;
    const prev = topicBreakdown[a.topicId] || { title, correct: 0, total: 0 };
    topicBreakdown[a.topicId] = {
      title,
      correct: prev.correct + (a.outcome === 'correct' ? 1 : 0),
      total: prev.total + 1,
    };
  }

  const strandScores = strands
    .map((s) => {
      const est = strandEstimates[s.key] ?? nextOverall;
      const strandAnswers = answers.filter((a) => a.strand === s.key);
      const correctRate = strandAnswers.length
        ? strandAnswers.filter((a) => a.outcome === 'correct').length / strandAnswers.length
        : 0.5;
      return { ...s, est, correctRate, count: strandAnswers.length };
    });

  const activeStrands = strandScores.filter((s) => s.count > 0);
  const avgEst =
    activeStrands.length > 0
      ? activeStrands.reduce((acc, s) => acc + s.est, 0) / activeStrands.length
      : nextOverall;

  let strengths: string[];
  let areasToGrow: string[];
  if (diag.subject === 'geometry') {
    strengths = Object.values(topicBreakdown)
      .filter((tb) => tb.total > 0 && tb.correct === tb.total)
      .map((tb) => tb.title)
      .slice(0, 4);
    areasToGrow = Object.values(topicBreakdown)
      .filter((tb) => tb.total > 0 && tb.correct < tb.total)
      .map((tb) => tb.title)
      .slice(0, 4);
  } else {
    strengths = activeStrands
      .filter((s) => (isHeb || isKinderMath ? s.correctRate >= 0.65 : s.est >= child.grade - 0.1 || s.correctRate >= 0.72))
      .map((s) => s.label);
    areasToGrow = activeStrands
      .filter((s) => (isHeb || isKinderMath ? s.correctRate < 0.55 : s.est < child.grade - 0.25 || s.correctRate < 0.5))
      .map((s) => s.label);
  }

  let recommendedTopicIds: string[];
  if (isHeb) {
    const lettersWeak = (strandScores.find((s) => s.key === 'letters')?.correctRate ?? 1) < 0.7;
    const phonemicWeak = (strandScores.find((s) => s.key === 'phonemic')?.correctRate ?? 1) < 0.7;
    const nikudWeak = (strandScores.find((s) => s.key === 'nikud')?.correctRate ?? 0) < 0.7;
    const ordered: string[] = [];
    if (lettersWeak) ordered.push('heb-letters-0');
    if (phonemicWeak) ordered.push('heb-phonemic-0');
    ordered.push('heb-nikud-a-0', 'heb-writing-0', 'heb-nikud-i-e-0', 'heb-syllables-0', 'heb-nikud-o-u-0', 'heb-words-0');
    if (!nikudWeak) ordered.push('heb-sentences-1');
    for (const t of getTopicsBySubject('hebrew')) {
      if (!ordered.includes(t.id)) ordered.push(t.id);
    }
    recommendedTopicIds = ordered;
  } else if (isKinderMath) {
    recommendedTopicIds = ['math-count-0', 'math-shapes-0', 'math-compare-0', 'math-add-0', 'math-sub-0', 'math-add-sub-2'];
  } else {
    const subjectTopics = getTopicsBySubject(diag.subject).filter((t) => !(diag.subject === 'math' && t.grade <= 1));
    const scoredTopics = subjectTopics.map((topic) => {
      const sEst = strandEstimates[topic.strand] ?? avgEst;
      const tb = topicBreakdown[topic.id];
      const missedDirectly = tb && tb.correct < tb.total;
      const masteredDirectly = tb && tb.total > 0 && tb.correct === tb.total;
      const diff = topic.grade - sEst;
      let priority = 0;
      if (missedDirectly && topic.grade <= child.grade + 1) {
        priority = 2 + Math.max(0, topic.grade - sEst);
      } else if (masteredDirectly && topic.grade < child.grade) {
        priority = 115 + Math.abs(diff);
      } else if (diff < -1.6) {
        priority = 100 + Math.abs(diff);
      } else if (diff < 0) {
        priority = 12 + Math.abs(diff) * 4;
      } else if (diff <= 1.1) {
        priority = 25 + diff * 10;
      } else {
        priority = 60 + diff * 10;
      }
      return { id: topic.id, priority, grade: topic.grade };
    });
    scoredTopics.sort((a, b) => a.priority - b.priority || a.grade - b.grade);
    recommendedTopicIds = scoredTopics.map((t) => t.id);
  }

  return {
    ...diag,
    status: 'completed',
    diagnosticVersion: DIAGNOSTIC_VERSION,
    currentEstGrade: Number(avgEst.toFixed(2)),
    strandEstimates,
    answers,
    recommendedTopicIds,
    strengths: strengths.length ? strengths : ['נכונות ללמוד ולהתנסות באתגרים חדשים!'],
    areasToGrow,
    topicBreakdown,
    completedAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/** Generate a single fresh, non-repeating practice question for any topicId */
export function generateQuestionForTopic(
  topicId: string,
  childGrade: GradeLevel,
  subSkill?: string,
  sessionSeen?: Set<string>
): Question {
  const topic = CURRICULUM_TOPICS.find((t) => t.id === topicId);
  const bucket = subSkill ? `q:${topicId}:${subSkill}` : `q:${topicId}`;
  return generateUniqueWithHistory(
    bucket,
    () => {
      const expanded = generateExpandedTopicQuestion(topicId, childGrade);
      if (expanded) return expanded;
      if (topic?.subject === 'hebrew' || topicId.startsWith('heb-')) {
        return generateHebrewQuestion(topicId, subSkill);
      }
      if (topic?.subject === 'english' || topicId.startsWith('eng-') || topicId === 'custom-exam-vocab') {
        return generateEnglishQuestion(topicId === 'custom-exam-vocab' ? `eng-vocab-${Math.max(4, Math.min(7, childGrade))}` : topicId, childGrade);
      }
      return generateMathQuestion(topicId, subSkill);
    },
    sessionSeen
  );
}

/** Default journey order before diagnostic is completed */
export function getDefaultJourneyTopics(subject: Subject, grade: GradeLevel): string[] {
  if (subject === 'hebrew') {
    return [
      'heb-letters-0',
      'heb-phonemic-0',
      'heb-nikud-a-0',
      'heb-writing-0',
      'heb-nikud-i-e-0',
      'heb-syllables-0',
      'heb-nikud-o-u-0',
      'heb-words-0',
      'heb-sentences-1',
    ];
  }
  if (subject === 'math' && grade <= 1) {
    return ['math-count-0', 'math-shapes-0', 'math-compare-0', 'math-add-0', 'math-sub-0', 'math-add-sub-2'];
  }
  const topics = getTopicsBySubject(subject).filter((t) => !(subject === 'math' && t.grade <= 1));
  const near = topics
    .filter((t) => t.grade >= Math.max(2, grade - 1) && t.grade <= Math.min(7, grade + 1))
    .sort((a, b) => a.grade - b.grade);
  const rest = topics.filter((t) => !near.some((n) => n.id === t.id)).sort((a, b) => a.grade - b.grade);
  return [...near, ...rest].map((t) => t.id);
}

/** Spaced Repetition: topics needing a refresh (>10 days untouched or <80% mastery) */
export function getReviewTopicsForChild(child: ChildProfile, subject: Subject): string[] {
  const now = Date.now();
  const tenDaysMs = 10 * 24 * 60 * 60 * 1000;
  const topics = getTopicsBySubject(subject).filter((t) =>
    subject === 'math' && child.grade > 1 ? t.grade >= 2 : true
  );
  return topics
    .filter((t) => {
      const m = child.mastery[t.id];
      if (!m || m.attempts === 0) return false;
      return m.score < 80 || now - (m.updatedAt || 0) > tenDaysMs;
    })
    .sort((a, b) => (child.mastery[a.id]?.score || 0) - (child.mastery[b.id]?.score || 0))
    .slice(0, 4)
    .map((t) => t.id);
}

/** Build a fresh, non-repeating Daily Bonus Challenge (5 questions, 2x coins!) — endless year-long variety */
export function buildDailyChallengeQuestions(child: ChildProfile, subject: Subject, count = 5): Question[] {
  const journey =
    child.diagnostics[subject]?.recommendedTopicIds?.length
      ? child.diagnostics[subject].recommendedTopicIds
      : getDefaultJourneyTopics(subject, child.grade);
  const review = getReviewTopicsForChild(child, subject);
  const enrichment = getTopicsBySubject(subject)
    .filter((t) => t.grade === Math.min(7, child.grade + 1))
    .map((t) => t.id);
  const daySeed = getLocalDayNumber();
  const pool = Array.from(new Set([...review, ...journey.slice(0, 6), ...enrichment]));
  const safePool = pool.length ? pool : journey;
  const sessionSeen = new Set<string>();
  const qs: Question[] = [];
  for (let i = 0; i < count; i++) {
    const tid = safePool[(daySeed + i) % safePool.length];
    qs.push(generateQuestionForTopic(tid, child.grade, undefined, sessionSeen));
  }
  return qs;
}
