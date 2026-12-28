import { CURRICULUM_TOPICS, getTopicById, getTopicsBySubject } from '../data/curriculum';
import { generateExpandedTopicQuestion } from '../data/curriculumExpansion';
import { generateEnglishByGradeStrand, generateEnglishQuestion } from '../data/englishBank';
import { generateHebrewByLevelStrand, generateHebrewQuestion } from '../data/hebrewBank';
import { generateMathByGradeStrand, generateMathQuestion } from '../data/mathGenerator';
import type {
  ChildProfile,
  DiagnosticAnswerRecord,
  DiagnosticState,
  GradeLevel,
  Question,
  QuestionDifficulty,
  Subject,
} from '../types';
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

const KINDER_GRADE0_MATH_IDS = ['math-count-0', 'math-shapes-0', 'math-compare-0', 'math-add-0'];
const KINDER_GRADE1_MATH_IDS = ['math-sub-0'];
const KINDER_CORE_MATH_IDS = [...KINDER_GRADE0_MATH_IDS, ...KINDER_GRADE1_MATH_IDS];

const HEBREW_GRADE0_ORDER = [
  'heb-letters-0',
  'heb-phonemic-0',
  'heb-nikud-a-0',
  'heb-writing-0',
  'heb-nikud-i-e-0',
  'heb-syllables-0',
  'heb-nikud-o-u-0',
  'heb-words-0',
];
const HEBREW_GRADE1_ORDER = ['heb-sentences-1'];

/** Known sub-skills per topic so in-range revisits, 3-star mastery, and mock exams test distinct skills */
export const TOPIC_DIAGNOSTIC_SUBSKILLS: Record<string, string[]> = {
  'math-compare-0': ['visual-compare', 'bigger', 'after', 'before'],
  'math-add-sub-2': ['add', 'sub'],
  'math-place-value-3': ['digit-val', 'expanded', 'round'],
  'math-mul-div-3': ['mul', 'div', 'mul10'],
  'math-place-value-4': ['digit-val', 'round', 'millions-zero'],
  'math-vertical-ops-4': ['mul2', 'long-div-exact', 'div-rem'],
  'math-order-ops-4': ['no-paren', 'with-paren', 'left-to-right', 'div-ops'],
  'math-divisibility-5': ['div3', 'prime'],
  'math-powers-6': ['pow', 'sqrt', 'pow-ops'],
  'math-frac-intro-4': ['visual-pie', 'compare', 'equiv', 'simplify', 'mixed-improper'],
  'math-frac-addsub-5': ['same-den', 'diff-den', 'sub-diff-den', 'mixed-addsub'],
  'math-decimals-5': ['compare', 'add', 'sub', 'numberline'],
  'math-frac-muldiv-6': ['mul', 'div', 'mixed-mul'],
  'math-dec-muldiv-6': ['mul10', 'mul-dec', 'div-dec', 'frac2dec'],
  'math-percent-6': ['of-amount', 'discount', 'increase', 'find-pct', 'find-whole'],
  'math-ratio-6': ['share', 'proportion', 'scale'],
  'math-word-4': ['trip', 'library', 'mishloach', 'two-step-compare', 'two-step-div'],
  'math-stats-5': ['average', 'read-chart', 'missing-val'],
  'math-word-6': ['speed', 'discount', 'frac-of', 'find-time', 'find-speed'],
  'math-enrich-7': ['equation', 'negatives'],
  'math-integers-7': ['add', 'sub-neg', 'mul'],
  'math-algebra-expr-7': ['substitute', 'combine-like', 'distribute'],
  'math-equations-7': ['two-step', 'with-paren'],
  'geo-shapes-3': ['polygon', 'lines', 'symmetry'],
  'geo-perimeter-3': ['triangle-perim', 'rect-perim', 'square-perim'],
  'geo-angles-4': ['classify', 'measure', 'right-split', 'supplement'],
  'geo-rect-area-4': ['area', 'perimeter', 'missing-side', 'square-area-perim', 'missing-side-perim'],
  'geo-triangles-5': ['classify-sides-angles', 'angles', 'area', 'isosceles-perim'],
  'geo-quads-5': ['properties', 'quad-angle', 'parallelogram-area', 'rhombus-perim', 'kite-perim'],
  'geo-units-5': ['m-to-cm', 'kg-to-g', 'hours-to-min', 'km-to-m', 'ml-to-l'],
  'geo-circle-6': ['diameter', 'circumference', 'area', 'area-from-diameter', 'radius-from-circumference'],
  'geo-solids-6': ['volume', 'cube-volume', 'surface-area', 'missing-height'],
  'geo-angles-parallel-7': ['adjacent', 'vertical', 'parallel', 'co-interior'],
  'geo-polygons-area-7': ['trapezoid-area', 'isosceles-angle'],
  // English (Grades 3–7 — all 22 eng-* topics)
  'eng-phonics-3': ['digraph-sh', 'digraph-ch', 'magic-e', 'digraph-ph', 'rhyming-ight', 'digraph-th'],
  'eng-basics-3': ['grammar', 'vocab'],
  'eng-vocab-4': ['en-to-he', 'he-to-en', 'context'],
  'eng-vocab-5': ['en-to-he', 'he-to-en', 'context'],
  'eng-vocab-6': ['en-to-he', 'he-to-en', 'context'],
  'eng-vocab-7': ['en-to-he', 'he-to-en', 'context'],
  'eng-be-pronouns-4': ['to-be-affirmative', 'to-be-negative', 'to-be-question', 'articles-a-an', 'pronouns-possessive'],
  'eng-have-can-4': ['have-has-affirmative', 'have-has-negative-q', 'can-cant', 'there-is-are', 'plurals'],
  'eng-pres-simple-5': ['ps-affirmative', 'ps-negative', 'ps-question'],
  'eng-pres-prog-5': ['prog-affirmative', 'prog-spelling', 'prog-negative-q', 'prepositions'],
  'eng-past-simple-6': ['past-affirmative', 'past-negative', 'past-question', 'past-was-were'],
  'eng-future-comp-6': ['future-will', 'future-going-to', 'comparative', 'superlative', 'wh-questions'],
  'eng-tenses-7': ['modals', 'first-conditional', 'past-progressive', 'mixed-tenses'],
  'eng-past-prog-7': ['was-were', 'while-when', 'question-neg'],
  'eng-modals-cond-7': ['modals', 'conditional'],
  'eng-reading-4': ['detail', 'inference'],
  'eng-reading-5': ['detail', 'inference'],
  'eng-reading-6': ['detail', 'main-idea', 'inference'],
  'eng-reading-7': ['detail', 'vocab-in-context', 'inference'],
  'eng-listening-4': ['listen-word', 'listen-sentence'],
  'eng-spelling-4': ['word-tiles', 'word-spelling'],
  'eng-speaking-4': ['speak-word', 'speak-sentence'],
  // Hebrew Kindergarten & Grade 1 (all 9 heb-* topics matching hebrewBank.ts)
  'heb-letters-0': ['find-letter', 'letter-to-pic', 'final-letter'],
  'heb-phonemic-0': ['start-sound', 'rhyme', 'end-sound'],
  'heb-nikud-a-0': ['nikud-a-word', 'nikud-a-syllable', 'nikud-a-sound'],
  'heb-nikud-i-e-0': ['nikud-ie-word', 'nikud-ie-syllable', 'nikud-ie-sound'],
  'heb-nikud-o-u-0': ['nikud-ou-word', 'nikud-ou-syllable', 'nikud-ou-sound'],
  'heb-syllables-0': ['tiles-short', 'tiles-medium', 'tiles-long'],
  'heb-words-0': ['pic-to-word', 'word-to-pic'],
  'heb-writing-0': ['trace-letter', 'trace-word', 'trace-final-letter'],
  'heb-sentences-1': ['sentence-what', 'sentence-where', 'sentence-who'],
};

export function getTopicSubSkills(topicId: string): string[] {
  return TOPIC_DIAGNOSTIC_SUBSKILLS[topicId] || [];
}

function getStrandsForChild(subject: Subject, childGrade: GradeLevel): { key: string; label: string }[] {
  if (subject === 'math' && childGrade <= 1) return KINDER_MATH_STRANDS;
  // R2-10: Grade 7 algebra is mandatory only from Grade 7+ (never a mandatory strand for Grade 6)
  if (subject === 'math' && childGrade >= 7) {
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
  const max = subject === 'math' && childGrade <= 1 ? (childGrade === 0 ? 1 : 2) : 7;
  const clamped = Math.max(min, Math.min(max, Math.round(n)));
  return clamped as GradeLevel;
}

/** Clamp adaptive diagnostic target grade to within ±1 grade of the child's grade */
function clampDiagnosticTargetGrade(n: number, subject: Subject, childGrade: GradeLevel): GradeLevel {
  const raw = clampGrade(n, subject, childGrade);
  if (subject === 'hebrew') return raw;
  if (subject === 'math' && childGrade <= 1) return raw;
  const minSubject = subject === 'math' ? 2 : 3;
  const minAllowed = Math.max(minSubject, childGrade - 1);
  const maxAllowed = Math.min(7, childGrade + 1);
  return Math.max(minAllowed, Math.min(maxAllowed, raw)) as GradeLevel;
}

function pickSubSkillForRepeat(topicId: string, askCount: number): string | undefined {
  const skills = TOPIC_DIAGNOSTIC_SUBSKILLS[topicId];
  if (!skills || skills.length === 0) return undefined;
  return skills[askCount % skills.length];
}

function pickDiagnosticDifficulty(strandEst: number, topicGrade: number): QuestionDifficulty {
  if (strandEst >= topicGrade + 0.55) return 'challenge';
  if (strandEst <= topicGrade - 0.55) return 'basic';
  return 'standard';
}

function isOptionalStretchQuestion(
  subject: Subject,
  childGrade: GradeLevel,
  question: Pick<Question, 'topicId' | 'strand'>
): boolean {
  if (subject === 'math' && childGrade === 0 && question.topicId === 'math-add-sub-2') {
    return true;
  }
  if (subject === 'math' && childGrade < 7 && question.strand === 'algebra') {
    return true;
  }
  return false;
}

/**
 * Compute IRT-inspired adaptive delta weighted by (questionGrade - prevStrandEst):
 * - Correct above estimate rewards more than correct below estimate.
 * - Mistake above estimate penalizes less (and optional stretch misses penalize 0),
 *   while a mistake below estimate signals a real foundational gap and penalizes more.
 */
export function computeAdaptiveDelta(
  outcome: 'correct' | 'wrong' | 'dont-know',
  questionGrade: number,
  prevStrandEst: number,
  stepScale: number,
  options?: { difficulty?: QuestionDifficulty; isOptionalStretch?: boolean }
): number {
  if (options?.isOptionalStretch && outcome !== 'correct') {
    return 0;
  }
  const clampedDiff = Math.max(-2, Math.min(2, questionGrade - prevStrandEst));
  if (outcome === 'correct') {
    const mult = Math.max(0.35, Math.min(1.7, 1 + 0.35 * clampedDiff));
    const diffBoost = options?.difficulty === 'challenge' ? 1.1 : options?.difficulty === 'basic' ? 0.9 : 1;
    return Number((0.58 * stepScale * mult * diffBoost).toFixed(4));
  }
  const basePenalty = outcome === 'wrong' ? -0.5 : -0.72;
  const mult =
    clampedDiff >= 0
      ? Math.max(0.25, 1 - 0.55 * clampedDiff)
      : Math.min(1.5, 1 - 0.35 * clampedDiff);
  const challengeCushion = options?.difficulty === 'challenge' ? 0.8 : 1;
  return Number((basePenalty * stepScale * mult * challengeCushion).toFixed(4));
}

/**
 * Selects the next adaptive diagnostic question while maximizing coverage across
 * curriculum topics strictly within |topic.grade - targetGrade| <= 1 (and ±1 of child's grade).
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
  const askCounts = new Map<string, number>();
  for (const a of answers) {
    askCounts.set(a.topicId, (askCounts.get(a.topicId) || 0) + 1);
  }

  // Kindergarten Hebrew — systematically sweep across all early literacy topics (excluding tracing for clean auto-assessment)
  if (diag.subject === 'hebrew') {
    const hebTopics = getTopicsBySubject('hebrew').filter((t) => t.id !== 'heb-writing-0');
    const strandTopics = hebTopics.filter((t) => t.strand === strandObj.key);
    const unseenInStrand = strandTopics.filter((t) => !askedTopicIds.has(t.id));
    if (unseenInStrand.length > 0) {
      const chosen = unseenInStrand[0];
      const diff = pickDiagnosticDifficulty(strandEst, chosen.grade);
      return generateQuestionForTopic(chosen.id, child.grade, pickSubSkillForRepeat(chosen.id, 0), sessionSeen, diff);
    }
    const anyUnseen = hebTopics.filter((t) => !askedTopicIds.has(t.id));
    if (anyUnseen.length > 0) {
      const chosen = anyUnseen[0];
      const diff = pickDiagnosticDifficulty(strandEst, chosen.grade);
      return generateQuestionForTopic(chosen.id, child.grade, pickSubSkillForRepeat(chosen.id, 0), sessionSeen, diff);
    }
    return generateUniqueWithHistory(
      `diag-hebrew-${strandObj.key}`,
      () => generateHebrewByLevelStrand(strandEst, strandObj.key),
      sessionSeen
    );
  }

  // Kindergarten Math (R2-15) — test Grade 0 & Grade 1 prep topics only; math-add-sub-2 is optional stretch at >= 85%
  if (diag.subject === 'math' && child.grade <= 1) {
    const unseenCore = KINDER_CORE_MATH_IDS.filter((id) => !askedTopicIds.has(id));
    if (unseenCore.length > 0) {
      const tid = unseenCore[0];
      const topic = getTopicById(tid);
      const diff = pickDiagnosticDifficulty(strandEst, topic?.grade ?? 0);
      return generateQuestionForTopic(tid, child.grade, pickSubSkillForRepeat(tid, 0), sessionSeen, diff);
    }

    const coreAnswers = answers.filter((a) => KINDER_CORE_MATH_IDS.includes(a.topicId));
    const coreCorrect = coreAnswers.filter((a) => a.outcome === 'correct').length;
    const coreAccuracy = coreAnswers.length > 0 ? coreCorrect / coreAnswers.length : 0;

    // Optional Grade 2 stretch ONLY on the final question when the child has >= 85% accuracy on Kindergarten/Grade-1 topics
    if (
      idx === DIAGNOSTIC_KINDER_MATH_TOTAL - 1 &&
      coreAnswers.length >= 10 &&
      coreAccuracy >= 0.85 &&
      !askedTopicIds.has('math-add-sub-2')
    ) {
      return generateQuestionForTopic('math-add-sub-2', 2, 'add', sessionSeen, 'basic');
    }

    const targetGrade = clampDiagnosticTargetGrade(strandEst, 'math', child.grade);
    const orderedCore = [...KINDER_CORE_MATH_IDS].sort((a, b) => {
      const countDiff = (askCounts.get(a) || 0) - (askCounts.get(b) || 0);
      if (countDiff !== 0) return countDiff;
      const ga = getTopicById(a)?.grade ?? 0;
      const gb = getTopicById(b)?.grade ?? 0;
      return Math.abs(ga - targetGrade) - Math.abs(gb - targetGrade);
    });
    const chosenId = orderedCore[0];
    const chosenAskCount = askCounts.get(chosenId) || 0;
    const chosenGrade = getTopicById(chosenId)?.grade ?? 0;
    const diff = pickDiagnosticDifficulty(strandEst, chosenGrade);
    return generateQuestionForTopic(
      chosenId,
      targetGrade,
      pickSubSkillForRepeat(chosenId, chosenAskCount),
      sessionSeen,
      diff
    );
  }

  // Dedicated Geometry Diagnostic (Grades 3–7) — strictly capped at |topic.grade - targetGrade| <= 1 & ±1 of child's grade
  if (diag.subject === 'geometry') {
    const targetGrade = clampDiagnosticTargetGrade(strandEst, 'geometry', child.grade);
    const geoTopics = getTopicsBySubject('geometry');
    const inRangeGeo = geoTopics.filter(
      (t) => Math.abs(t.grade - targetGrade) <= 1 && Math.abs(t.grade - child.grade) <= 1
    );
    const pool = inRangeGeo.length > 0 ? inRangeGeo : geoTopics.filter((t) => Math.abs(t.grade - child.grade) <= 1);
    const safePool = pool.length > 0 ? pool : geoTopics;

    const unseenGeo = safePool
      .filter((t) => !askedTopicIds.has(t.id))
      .sort((a, b) => Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade));

    if (unseenGeo.length > 0) {
      const chosen = unseenGeo[0];
      const diff = pickDiagnosticDifficulty(strandEst, chosen.grade);
      return generateQuestionForTopic(chosen.id, targetGrade, pickSubSkillForRepeat(chosen.id, 0), sessionSeen, diff);
    }

    // All in-range topics covered — revisit least-asked in-range topic with a different sub-skill
    const sortedForRevisit = [...safePool].sort((a, b) => {
      const countDiff = (askCounts.get(a.id) || 0) - (askCounts.get(b.id) || 0);
      if (countDiff !== 0) return countDiff;
      return Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade);
    });
    const chosen = sortedForRevisit[0];
    const chosenCount = askCounts.get(chosen.id) || 0;
    const diff = pickDiagnosticDifficulty(strandEst, chosen.grade);
    return generateQuestionForTopic(
      chosen.id,
      targetGrade,
      pickSubSkillForRepeat(chosen.id, chosenCount),
      sessionSeen,
      diff
    );
  }

  // Grades 2–7 Math & English: strictly enforce |topic.grade - targetGrade| <= 1 & ±1 of child's grade
  const targetGrade = clampDiagnosticTargetGrade(strandEst, diag.subject, child.grade);
  const totalNeeded = getDiagnosticTotalForSubject(diag.subject, child.grade);

  // Optional Grade 7 algebra stretch for an excelling Grade 6 student (only on final question, zero penalty if wrong)
  if (
    diag.subject === 'math' &&
    child.grade === 6 &&
    idx === totalNeeded - 1 &&
    answers.length >= 12 &&
    !answers.some((a) => a.strand === 'algebra')
  ) {
    const overallCorrectRate = answers.filter((a) => a.outcome === 'correct').length / answers.length;
    if (overallCorrectRate >= 0.88 && (diag.currentEstGrade ?? child.grade) >= 6.5) {
      return generateQuestionForTopic('math-integers-7', 7, 'add', sessionSeen, 'basic');
    }
  }

  const subjectTopics = getTopicsBySubject(diag.subject).filter((t) => {
    if (diag.subject === 'math' && t.grade <= 1) return false;
    if (diag.subject === 'math' && child.grade < 7 && t.strand === 'algebra') return false;
    if (t.id === 'eng-speaking-4') return false;
    return true;
  });

  const inRangeTopics = subjectTopics.filter(
    (t) => Math.abs(t.grade - targetGrade) <= 1 && Math.abs(t.grade - child.grade) <= 1
  );

  const unseenInStrand = inRangeTopics
    .filter((t) => t.strand === strandObj.key && !askedTopicIds.has(t.id))
    .sort((a, b) => Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade));

  if (unseenInStrand.length > 0) {
    const chosen = unseenInStrand[0];
    const diff = pickDiagnosticDifficulty(strandEst, chosen.grade);
    return generateQuestionForTopic(chosen.id, targetGrade, pickSubSkillForRepeat(chosen.id, 0), sessionSeen, diff);
  }

  const unseenAny = inRangeTopics
    .filter((t) => !askedTopicIds.has(t.id))
    .sort((a, b) => Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade));

  if (unseenAny.length > 0) {
    const chosen = unseenAny[0];
    const diff = pickDiagnosticDifficulty(strandEst, chosen.grade);
    return generateQuestionForTopic(chosen.id, targetGrade, pickSubSkillForRepeat(chosen.id, 0), sessionSeen, diff);
  }

  // Revisit an in-range topic in the target strand (or any in-range topic) using a different sub-skill
  const revisitPool = inRangeTopics.filter((t) => t.strand === strandObj.key);
  const effectiveRevisitPool = revisitPool.length > 0 ? revisitPool : inRangeTopics;
  if (effectiveRevisitPool.length > 0) {
    const sortedRevisit = [...effectiveRevisitPool].sort((a, b) => {
      const countDiff = (askCounts.get(a.id) || 0) - (askCounts.get(b.id) || 0);
      if (countDiff !== 0) return countDiff;
      return Math.abs(a.grade - targetGrade) - Math.abs(b.grade - targetGrade);
    });
    const chosen = sortedRevisit[0];
    const chosenCount = askCounts.get(chosen.id) || 0;
    const diff = pickDiagnosticDifficulty(strandEst, chosen.grade);
    return generateQuestionForTopic(
      chosen.id,
      targetGrade,
      pickSubSkillForRepeat(chosen.id, chosenCount),
      sessionSeen,
      diff
    );
  }

  // Fallback generator — preserve exact strand key (never reroute 'algebra' into 'reasoning'!)
  const fallbackDiff = pickDiagnosticDifficulty(strandEst, targetGrade);
  if (diag.subject === 'math') {
    const mathStrand = strandObj.key;
    return generateUniqueWithHistory(
      `diag-math-${targetGrade}-${mathStrand}`,
      () => generateMathByGradeStrand(targetGrade, mathStrand, fallbackDiff),
      sessionSeen
    );
  }
  return generateUniqueWithHistory(
    `diag-eng-${targetGrade}-${strandObj.key}`,
    () => generateEnglishByGradeStrand(targetGrade, strandObj.key, fallbackDiff),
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
  const maxGrade = isHeb ? 1.2 : isKinderMath ? (child.grade === 0 ? 1.5 : 2) : 7;
  const prevStrandEst = diag.strandEstimates?.[question.strand] ?? diag.currentEstGrade ?? child.grade;
  const prevOverall = diag.currentEstGrade ?? child.grade;

  const stepScale = isHeb || isKinderMath ? 0.3 : 0.85;
  const isStretch = isOptionalStretchQuestion(diag.subject, child.grade, question);
  const delta = computeAdaptiveDelta(outcome, question.grade, prevStrandEst, stepScale, {
    difficulty: question.difficulty,
    isOptionalStretch: isStretch,
  });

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
    ...(isStretch && outcome !== 'correct' ? {} : { [question.strand]: nextStrandEst }),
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

  const strandScores = strands.map((s) => {
    const est = strandEstimates[s.key] ?? nextOverall;
    const strandAnswers = answers.filter(
      (a) => a.strand === s.key && !isOptionalStretchQuestion(diag.subject, child.grade, a)
    );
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
    // Performance-driven Kindergarten Hebrew journey: prioritize missed Grade 0 topics first, then mastered Grade 0, then Grade 1
    const g0Missed = HEBREW_GRADE0_ORDER.filter((id) => {
      const tb = topicBreakdown[id];
      return tb && tb.total > 0 && tb.correct < tb.total;
    }).sort((a, b) => {
      const ra = topicBreakdown[a].correct / topicBreakdown[a].total;
      const rb = topicBreakdown[b].correct / topicBreakdown[b].total;
      return ra - rb || HEBREW_GRADE0_ORDER.indexOf(a) - HEBREW_GRADE0_ORDER.indexOf(b);
    });
    const g0Rest = HEBREW_GRADE0_ORDER.filter((id) => !g0Missed.includes(id));
    const ordered: string[] = [...g0Missed, ...g0Rest, ...HEBREW_GRADE1_ORDER];
    for (const t of getTopicsBySubject('hebrew')) {
      if (!ordered.includes(t.id)) ordered.push(t.id);
    }
    recommendedTopicIds = ordered;
  } else if (isKinderMath) {
    // R2-19: Performance-driven Kindergarten Math recommendations (never a hardcoded static array!)
    const g0Missed = KINDER_GRADE0_MATH_IDS.filter((id) => {
      const tb = topicBreakdown[id];
      return tb && tb.total > 0 && tb.correct < tb.total;
    }).sort((a, b) => {
      const ra = topicBreakdown[a].correct / topicBreakdown[a].total;
      const rb = topicBreakdown[b].correct / topicBreakdown[b].total;
      return ra - rb || KINDER_GRADE0_MATH_IDS.indexOf(a) - KINDER_GRADE0_MATH_IDS.indexOf(b);
    });
    const g0Untested = KINDER_GRADE0_MATH_IDS.filter((id) => !topicBreakdown[id]);
    const g0Passed = KINDER_GRADE0_MATH_IDS.filter((id) => {
      const tb = topicBreakdown[id];
      return tb && tb.total > 0 && tb.correct === tb.total;
    });

    const coreStats = KINDER_CORE_MATH_IDS.map((id) => topicBreakdown[id]).filter(
      (tb): tb is { title: string; correct: number; total: number } => Boolean(tb && tb.total > 0)
    );
    const coreTotal = coreStats.reduce((sum, tb) => sum + tb.total, 0);
    const coreCorrect = coreStats.reduce((sum, tb) => sum + tb.correct, 0);
    const kinderStrong = g0Missed.length === 0 && coreTotal > 0 && coreCorrect / coreTotal >= 0.8;

    const ordered = [...g0Missed, ...g0Untested, ...g0Passed, ...KINDER_GRADE1_MATH_IDS];
    if (kinderStrong || child.grade >= 1) {
      ordered.push('math-add-sub-2');
    }
    recommendedTopicIds = ordered;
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
  sessionSeen?: Set<string>,
  difficulty: QuestionDifficulty = 'standard'
): Question {
  const topic = CURRICULUM_TOPICS.find((t) => t.id === topicId);
  // Keep anti-repeat history bucket independent of difficulty tier so switching basic/standard/challenge never repeats immediately
  const bucket = subSkill ? `q:${topicId}:${subSkill}` : `q:${topicId}`;
  return generateUniqueWithHistory(
    bucket,
    () => {
      const expanded = generateExpandedTopicQuestion(topicId, childGrade, subSkill, difficulty);
      if (expanded) return { ...expanded, difficulty: expanded.difficulty ?? difficulty };
      if (topic?.subject === 'hebrew' || topicId.startsWith('heb-')) {
        const q = generateHebrewQuestion(topicId, subSkill, difficulty);
        return { ...q, difficulty: q.difficulty ?? difficulty };
      }
      if (topic?.subject === 'english' || topicId.startsWith('eng-') || topicId === 'custom-exam-vocab') {
        const q = generateEnglishQuestion(
          topicId === 'custom-exam-vocab' ? `eng-vocab-${Math.max(4, Math.min(7, childGrade))}` : topicId,
          childGrade,
          subSkill,
          difficulty
        );
        return { ...q, difficulty: q.difficulty ?? difficulty };
      }
      const q = generateMathQuestion(topicId, subSkill, difficulty);
      return { ...q, difficulty: q.difficulty ?? difficulty };
    },
    sessionSeen
  );
}

/** Default journey order before diagnostic is completed */
export function getDefaultJourneyTopics(subject: Subject, grade: GradeLevel): string[] {
  if (subject === 'hebrew') {
    return [...HEBREW_GRADE0_ORDER, ...HEBREW_GRADE1_ORDER];
  }
  if (subject === 'math' && grade <= 1) {
    return grade === 0 ? [...KINDER_CORE_MATH_IDS] : [...KINDER_CORE_MATH_IDS, 'math-add-sub-2'];
  }
  const topics = getTopicsBySubject(subject).filter((t) => !(subject === 'math' && t.grade <= 1));
  const near = topics
    .filter((t) => t.grade >= Math.max(2, grade - 1) && t.grade <= Math.min(7, grade + 1))
    .sort((a, b) => a.grade - b.grade);
  const rest = topics.filter((t) => !near.some((n) => n.id === t.id)).sort((a, b) => a.grade - b.grade);
  return [...near, ...rest].map((t) => t.id);
}

/**
 * Pure dynamic journey order (R2-19): merges latest diagnostic recommendations with live
 * child.mastery so weak or unmastered topics automatically rise ahead of mastered ones,
 * while stale mastered topics (>10 days untouched) surface for spaced repetition.
 */
export function getDynamicJourneyTopicIds(child: ChildProfile, subject: Subject): string[] {
  const diag = child.diagnostics?.[subject];
  const baseRaw =
    diag?.status === 'completed' && Array.isArray(diag.recommendedTopicIds) && diag.recommendedTopicIds.length > 0
      ? diag.recommendedTopicIds
      : getDefaultJourneyTopics(subject, child.grade);
  const baseIds = Array.from(new Set(baseRaw));
  const masteryMap = child.mastery || {};
  const breakdown = diag?.topicBreakdown || {};
  const now = Date.now();
  const tenDaysMs = 10 * 24 * 60 * 60 * 1000;
  const isKinder = child.grade === 0;

  const ranked = baseIds.map((tid, baseIndex) => {
    const m = masteryMap[tid];
    const tb = breakdown[tid];
    const topicGrade = getTopicById(tid)?.grade ?? child.grade;
    const isMastered = Boolean(m && m.attempts > 0 && (m.stars >= 2 || m.score >= 85));
    const isStale = Boolean(m && m.attempts > 0 && now - (m.updatedAt || 0) > tenDaysMs);
    const diagMissed = Boolean(tb && tb.total > 0 && tb.correct < tb.total);
    const isWeak = Boolean((m && m.attempts > 0 && m.score < 75) || (diagMissed && !isMastered));

    // Bucket 0: weak/missed (needs priority practice)
    // Bucket 1: unstarted or developing
    // Bucket 2: mastered but stale (>10 days)
    // Bucket 3: mastered & fresh
    let bucket: number;
    if (isWeak) bucket = 0;
    else if (!isMastered) bucket = 1;
    else if (isStale) bucket = 2;
    else bucket = 3;

    const effectiveScore =
      m && m.attempts > 0
        ? m.score
        : tb && tb.total > 0
          ? Math.round((tb.correct / tb.total) * 100)
          : 50;

    const unmasteredGroup = bucket <= 1 ? 0 : 1;
    // For Kindergarten, keep Grade 0 foundations ahead of Grade 1–2 stretch topics within unmastered tiers
    const kinderGradeTier = isKinder && unmasteredGroup === 0 ? (topicGrade === 0 ? 0 : topicGrade) : 0;

    return {
      tid,
      unmasteredGroup,
      bucket,
      kinderGradeTier,
      effectiveScore,
      updatedAt: m?.updatedAt || 0,
      baseIndex,
    };
  });

  ranked.sort((a, b) => {
    if (a.unmasteredGroup !== b.unmasteredGroup) return a.unmasteredGroup - b.unmasteredGroup;
    if (a.kinderGradeTier !== b.kinderGradeTier) return a.kinderGradeTier - b.kinderGradeTier;
    if (a.bucket !== b.bucket) return a.bucket - b.bucket;
    if (a.bucket === 0 && a.effectiveScore !== b.effectiveScore) {
      return a.effectiveScore - b.effectiveScore;
    }
    if (a.bucket === 2 && a.updatedAt !== b.updatedAt) {
      return a.updatedAt - b.updatedAt;
    }
    return a.baseIndex - b.baseIndex;
  });

  return ranked.map((r) => r.tid);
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
  const journey = getDynamicJourneyTopicIds(child, subject);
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
