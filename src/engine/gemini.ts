import { getTopicsBySubject } from '../data/curriculum';
import type { ChildProfile, GradeLevel, Question, Subject } from '../types';
import { gradeLabel, subjectLabel } from '../utils/hebrew';

const GEMINI_MODEL = 'gemini-2.0-flash';

async function callGemini(apiKey: string, prompt: string, expectJson = false): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;
  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: expectJson
      ? { temperature: 0.4, responseMimeType: 'application/json' }
      : { temperature: 0.5 },
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`שגיאת Gemini API (${res.status}) — בדקו שהמפתח תקין`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export async function analyzeExamSyllabusWithAI(params: {
  apiKey: string;
  subject: Subject;
  grade: GradeLevel;
  syllabusText: string;
}): Promise<{ matchedTopicIds: string[]; customQuestions: Question[]; studyTipHe: string }> {
  const catalog = getTopicsBySubject(params.subject).map((t) => ({
    id: t.id,
    grade: t.grade,
    title: t.title,
  }));

  const prompt = `אתה מורה פרטי חינוכי, אמפטי ומקצועי בבית ספר יסודי ממלכתי דתי תורני בישראל (תוכנית משרד החינוך).
התלמיד/ה ב${gradeLabel(params.grade)} מתכונן/ת למבחן ב${subjectLabel(params.subject)}.
זהו חומר המבחן שהוזן:
"""
${params.syllabusText}
"""

רשימת הנושאים המובנים באפליקציה:
${JSON.stringify(catalog)}

החזר JSON תקין בדיוק במבנה הבא:
{
  "matchedTopicIds": ["id1", "id2"],
  "studyTipHe": "טיפ קצר ומעודד בעברית לילד/ה להכנה למבחן",
  "customQuestions": [
    {
      "promptHe": "ניסוח שאלה ברור בעברית",
      "stimulus": "ביטוי מתמטי או משפט באנגלית (אופציונלי)",
      "options": ["אפשרות 1", "אפשרות 2", "אפשרות 3", "אפשרות 4"],
      "correctAnswer": "אחת האפשרויות בדיוק",
      "hints": ["רמז עדין ראשון", "רמז מכוון שני"],
      "explanationSteps": ["שלב 1 ברור", "שלב 2 ברור"]
    }
  ]
}
צור 4 שאלות מותאמות בדיוק לחומר המבחן שהוזן, בצניעות ובאווירה חינוכית תורנית נעימה, וודא שכל התשובות המתמטיות/אנגליות מדויקות ב-100%.`;

  const raw = await callGemini(params.apiKey, prompt, true);
  const parsed = JSON.parse(raw) as {
    matchedTopicIds?: string[];
    studyTipHe?: string;
    customQuestions?: {
      promptHe: string;
      stimulus?: string;
      options: string[];
      correctAnswer: string;
      hints?: [string, string];
      explanationSteps?: string[];
    }[];
  };

  const validIds = new Set(catalog.map((c) => c.id));
  const matchedTopicIds = (parsed.matchedTopicIds || []).filter((id) => validIds.has(id));

  const customQuestions: Question[] = (parsed.customQuestions || [])
    .filter((q) => q.promptHe && Array.isArray(q.options) && q.options.includes(q.correctAnswer))
    .map((q, idx) => ({
      id: `ai_exam_${Date.now()}_${idx}`,
      topicId: matchedTopicIds[0] || catalog[0].id,
      subject: params.subject,
      grade: params.grade,
      strand: 'exam',
      kind: 'multiple-choice',
      promptHe: q.promptHe,
      stimulus: q.stimulus,
      stimulusDir: 'ltr',
      audioText: params.subject === 'english' ? q.stimulus || q.correctAnswer : undefined,
      options: q.options,
      correctAnswer: q.correctAnswer,
      hints: q.hints?.length === 2 ? q.hints : ['קראו את השאלה לאט ובזהירות.', 'נסו לפסול תשובות שאינן הגיוניות.'],
      explanationSteps: q.explanationSteps?.length ? q.explanationSteps : [`התשובה הנכונה היא ${q.correctAnswer}.`],
      isAiGenerated: true,
    }));

  return {
    matchedTopicIds,
    customQuestions,
    studyTipHe: parsed.studyTipHe || 'תרגול קצר ורגוע בכל יום יביא להצלחה גדולה ובטוחה במבחן!',
  };
}

export async function getExtraAiExplanation(params: {
  apiKey: string;
  child: ChildProfile;
  question: Question;
}): Promise<string> {
  const genderNote = params.child.gender === 'male' ? 'פנה אליו בלשון זכר' : 'פני אליה בלשון נקבה';
  const prompt = `אתה מורה פרטי חם, סבלני ואמפטי בבית ספר ממ״ד תורני.
הסבר ל${params.child.name} (${gradeLabel(params.child.grade)}, ${genderNote}) בשפה פשוטה, מעודדת וקצרה (3–4 שורות בלבד עם דוגמה מהחיים) איך לפתור את השאלה הבאה:
שאלה: ${params.question.promptHe} ${params.question.stimulus || ''}
תשובה נכונה: ${params.question.correctAnswer}
אל תשתמש בסימוני Markdown מורכבים.`;

  return callGemini(params.apiKey, prompt, false);
}
