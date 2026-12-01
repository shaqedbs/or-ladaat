import { CURRICULUM_TOPICS, getTopicsBySubject } from '../data/curriculum';
import { generateEnglishByGradeStrand, generateEnglishQuestion } from '../data/englishBank';
import { generateMathByGradeStrand, generateMathQuestion } from '../data/mathGenerator';
import type { ChildProfile, DiagnosticAnswerRecord, DiagnosticState, GradeLevel, Question, Subject } from '../types';

export const DIAGNOSTIC_TOTAL_QUESTIONS = 14;

const STRANDS: Record<Subject, { key: string; label: string }[]> = {
  math: [
    { key: 'numbers', label: 'מספרים ופעולות חשבון' },
    { key: 'fractions', label: 'שברים, עשרוניים ואחוזים' },
    { key: 'geometry', label: 'גאומטריה ומדידות' },
    { key: 'reasoning', label: 'בעיות מילוליות, נתונים והעשרה' },
  ],
  english: [
    { key: 'vocabulary', label: 'קריאה ואוצר מילים' },
    { key: 'grammar', label: 'דקדוק ותחביר' },
    { key: 'reading', label: 'הבנת הנקרא' },
    { key: 'skills', label: 'שמיעה, איות ודיבור' },
  ],
};

function clampGrade(n: number, subject: Subject): GradeLevel {
  const min = subject === 'math' ? 2 : 3;
  const clamped = Math.max(min, Math.min(7, Math.round(n)));
  return clamped as GradeLevel;
}

export function getNextDiagnosticQuestion(diag: DiagnosticState, child: ChildProfile): Question {
  const strands = STRANDS[diag.subject];
  const idx = diag.answers.length;
  const strandObj = strands[idx % strands.length];
  const strandEst = diag.strandEstimates[strandObj.key] ?? diag.currentEstGrade ?? child.grade;
  const targetGrade = clampGrade(strandEst, diag.subject);

  if (diag.subject === 'math') {
    return generateMathByGradeStrand(targetGrade, strandObj.key);
  }
  return generateEnglishByGradeStrand(targetGrade, strandObj.key);
}

export function recordDiagnosticAnswer(
  diag: DiagnosticState,
  child: ChildProfile,
  question: Question,
  outcome: 'correct' | 'wrong' | 'dont-know'
): DiagnosticState {
  const strands = STRANDS[diag.subject];
  const minGrade = diag.subject === 'math' ? 2 : 3;
  const prevStrandEst = diag.strandEstimates[question.strand] ?? diag.currentEstGrade ?? child.grade;
  const prevOverall = diag.currentEstGrade || child.grade;

  // Adaptive staircase:
  // Correct -> test higher (+0.65) to discover above-grade strengths!
  // Wrong -> step down (-0.55)
  // Don't know -> clean step down (-0.8) without guessing noise!
  const delta = outcome === 'correct' ? 0.65 : outcome === 'wrong' ? -0.55 : -0.8;
  const nextStrandEst = Math.max(minGrade, Math.min(7, Number((prevStrandEst + delta).toFixed(2))));
  const nextOverall = Math.max(minGrade, Math.min(7, Number((prevOverall + delta * 0.55).toFixed(2))));

  const rec: DiagnosticAnswerRecord = {
    questionId: question.id,
    topicId: question.topicId,
    strand: question.strand,
    grade: question.grade,
    outcome,
  };

  const answers = [...diag.answers, rec];
  const strandEstimates = {
    ...diag.strandEstimates,
    [question.strand]: nextStrandEst,
  };

  const isCompleted = answers.length >= DIAGNOSTIC_TOTAL_QUESTIONS;
  if (!isCompleted) {
    return {
      ...diag,
      status: 'in-progress',
      currentEstGrade: nextOverall,
      strandEstimates,
      answers,
      updatedAt: Date.now(),
    };
  }

  // Finalize personalized path & strengths/areas-to-grow!
  const strandScores = strands.map((s) => {
    const est = strandEstimates[s.key] ?? nextOverall;
    const strandAnswers = answers.filter((a) => a.strand === s.key);
    const correctRate = strandAnswers.length
      ? strandAnswers.filter((a) => a.outcome === 'correct').length / strandAnswers.length
      : 0.5;
    return { ...s, est, correctRate };
  });

  const avgEst = strandScores.reduce((acc, s) => acc + s.est, 0) / strandScores.length;
  const strengths = strandScores
    .filter((s) => s.est >= child.grade - 0.1 || s.correctRate >= 0.75)
    .map((s) => s.label);
  const areasToGrow = strandScores
    .filter((s) => s.est < child.grade - 0.25 || s.correctRate < 0.5)
    .map((s) => s.label);

  // Build personalized Journey Path:
  // 1) Any topics at detected weak strand level (foundations first!)
  // 2) Core current estimated grade topics
  // 3) Next-grade & enrichment challenge topics!
  const subjectTopics = getTopicsBySubject(diag.subject);
  const scoredTopics = subjectTopics.map((topic) => {
    const sEst = strandEstimates[topic.strand] ?? avgEst;
    const diff = topic.grade - sEst;
    // Order: slightly below sEst first (confidence + foundations), then right at sEst, then stretch above sEst
    let priority = 0;
    if (diff < -1.6) {
      priority = 100 + Math.abs(diff); // Too easy -> deprioritize
    } else if (diff < 0) {
      priority = 10 + Math.abs(diff) * 4; // Warmup / shore up gaps first
    } else if (diff <= 1.1) {
      priority = 25 + diff * 10; // Sweet spot zone of proximal development!
    } else {
      priority = 60 + diff * 10; // Stretch / enrichment
    }
    return { id: topic.id, priority, grade: topic.grade };
  });

  scoredTopics.sort((a, b) => a.priority - b.priority || a.grade - b.grade);
  const recommendedTopicIds = scoredTopics.map((t) => t.id);

  return {
    ...diag,
    status: 'completed',
    currentEstGrade: Number(avgEst.toFixed(2)),
    strandEstimates,
    answers,
    recommendedTopicIds,
    strengths: strengths.length ? strengths : ['נכונות ללמוד ולהתנסות באתגרים חדשים!'],
    areasToGrow,
    completedAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/** Generate a single practice question for any topicId */
export function generateQuestionForTopic(topicId: string, childGrade: GradeLevel, subSkill?: string): Question {
  const topic = CURRICULUM_TOPICS.find((t) => t.id === topicId);
  if (!topic || topic.subject === 'math') {
    return generateMathQuestion(topicId, subSkill);
  }
  return generateEnglishQuestion(topicId, childGrade);
}

/** Default journey order before diagnostic is completed */
export function getDefaultJourneyTopics(subject: Subject, grade: GradeLevel): string[] {
  const topics = getTopicsBySubject(subject);
  const near = topics
    .filter((t) => t.grade >= Math.max(2, grade - 1) && t.grade <= Math.min(7, grade + 1))
    .sort((a, b) => a.grade - b.grade);
  const rest = topics.filter((t) => !near.some((n) => n.id === t.id)).sort((a, b) => a.grade - b.grade);
  return [...near, ...rest].map((t) => t.id);
}
