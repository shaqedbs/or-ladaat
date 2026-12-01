import { getTopicsBySubject } from '../data/curriculum';
import { generateQuestionForTopic } from './diagnostic';
import type { ChildId, ExamPlan, ExamStudyDay, GradeLevel, Question, Subject } from '../types';
import { daysUntil } from '../utils/hebrew';

/**
 * Matches free-text Hebrew or English syllabus descriptions against the Ministry of Education curriculum!
 * Works 100% offline with zero API dependency.
 */
export function matchTopicsFromSyllabus(
  subject: Subject,
  syllabusText: string,
  childGrade: GradeLevel
): string[] {
  const text = syllabusText.toLowerCase().trim();
  if (!text) return [];
  const topics = getTopicsBySubject(subject);

  const scored = topics
    .map((t) => {
      let score = 0;
      if (text.includes(t.title.toLowerCase())) score += 8;
      for (const kw of t.keywords) {
        const k = kw.toLowerCase();
        if (k.length >= 2 && text.includes(k)) {
          score += k.length >= 4 ? 4 : 2;
        }
      }
      // Small bonus for matching child's grade neighborhood
      if (score > 0 && Math.abs(t.grade - childGrade) <= 1) score += 1.5;
      return { id: t.id, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 6).map((s) => s.id);
}

/** Build a calm, structured day-by-day study schedule leading right up to examDateIso */
export function buildStudySchedule(topicIds: string[], examDateIso: string): ExamStudyDay[] {
  const safeTopics = topicIds.length ? topicIds : [];
  const remainingDays = Math.max(1, Math.min(10, daysUntil(examDateIso)));
  const days: ExamStudyDay[] = [];
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const isoForOffset = (offset: number) => {
    const d = new Date(now.getTime() + offset * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  if (remainingDays === 1) {
    days.push({
      dayIndex: 1,
      dateIso: isoForOffset(0),
      title: 'חזרה מרוכזת + דפי סיכום + מבחן דמה',
      topicIds: safeTopics,
      activityType: 'mock-exam',
      completed: false,
    });
    return days;
  }

  const practiceDaysCount = remainingDays - 1;
  for (let i = 0; i < practiceDaysCount; i++) {
    // Distribute topics evenly across available study days
    const chunk: string[] = [];
    for (let t = 0; t < safeTopics.length; t++) {
      if (t % practiceDaysCount === i || safeTopics.length <= 2) {
        chunk.push(safeTopics[t]);
      }
    }
    const assigned = chunk.length ? chunk : [safeTopics[i % Math.max(1, safeTopics.length)]].filter(Boolean);
    days.push({
      dayIndex: i + 1,
      dateIso: isoForOffset(i),
      title: i === 0 ? 'היכרות עם דפי הסיכום ותרגול ראשון' : `אימון וחיזוק — יום ${i + 1}`,
      topicIds: assigned,
      activityType: i === 0 ? 'summary-and-practice' : 'focused-drill',
      completed: false,
    });
  }

  days.push({
    dayIndex: remainingDays,
    dateIso: isoForOffset(remainingDays - 1),
    title: 'מבחן דמה מלא + חיזוק נקודות אחרונות',
    topicIds: safeTopics,
    activityType: 'mock-exam',
    completed: false,
  });

  return days;
}

export function createExamPlan(params: {
  childId: ChildId;
  subject: Subject;
  title: string;
  examDateIso: string;
  syllabusText: string;
  topicIds: string[];
  createdBy: 'child' | 'parent';
  customAiQuestions?: Question[];
}): ExamPlan {
  const now = Date.now();
  return {
    id: `exam_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    childId: params.childId,
    subject: params.subject,
    title: params.title.trim() || `מבחן ב${params.subject === 'math' ? 'חשבון וגאומטריה' : 'אנגלית'}`,
    examDateIso: params.examDateIso,
    syllabusText: params.syllabusText.trim(),
    topicIds: params.topicIds,
    createdBy: params.createdBy,
    studyDays: buildStudySchedule(params.topicIds, params.examDateIso),
    mockResults: [],
    customAiQuestions: params.customAiQuestions || [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Generate a balanced Mock Exam across all selected exam topics (+ any AI-generated bespoke questions) */
export function buildMockExamQuestions(exam: ExamPlan, childGrade: GradeLevel, count = 12): Question[] {
  const questions: Question[] = [];
  // Include any AI custom questions first (up to half)
  if (exam.customAiQuestions && exam.customAiQuestions.length > 0) {
    questions.push(...exam.customAiQuestions.slice(0, Math.min(5, exam.customAiQuestions.length)));
  }
  const topics = exam.topicIds.length
    ? exam.topicIds
    : getTopicsBySubject(exam.subject)
        .filter((t) => t.grade === childGrade)
        .map((t) => t.id);

  let i = 0;
  while (questions.length < count && topics.length > 0) {
    const tid = topics[i % topics.length];
    questions.push(generateQuestionForTopic(tid, childGrade));
    i++;
  }
  return questions;
}
