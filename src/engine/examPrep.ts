import { getTopicsBySubject } from '../data/curriculum';
import { ENGLISH_VOCAB_LIST, generateCustomVocabQuestion } from '../data/englishBank';
import { generateQuestionForTopic } from './diagnostic';
import type { ChildId, ChildProfile, CustomVocabWord, ExamPlan, ExamStudyDay, GradeLevel, Question, Subject } from '../types';
import { daysUntil } from '../utils/hebrew';
import { formatHebrewCalendarDate, getExamDateBlockReason } from '../utils/hebrewCalendar';

/**
 * Rich Hebrew & English concept synonyms per curriculum topic so free-text exam
 * descriptions match ONLY the exact topics the parent/child asked for — never unrelated ones!
 */
const TOPIC_SYNONYMS: Record<string, string[]> = {
  // Math
  'math-count-0': ['ספירה', 'לספור', 'מספרים עד 10', 'כמות', 'ספרות'],
  'math-compare-0': ['גדול קטן', 'יותר פחות', 'השוואת כמויות', 'מספר עוקב', 'מספר קודם'],
  'math-add-0': ['חיבור עד 10', 'חיבור לגן', 'תרגילי חיבור פשוטים'],
  'math-sub-0': ['חיסור עד 10', 'חיסור לגן', 'פחות'],
  'math-shapes-0': ['צורות לגן', 'עיגול', 'משולש', 'ריבוע', 'מלבן', 'כוכב'],
  'math-add-sub-2': ['חיבור וחיסור', 'חיבור עד 100', 'חיסור עד 100', 'חיבור וחיסור עד 1000', 'חיבור במאונך', 'חיסור במאונך', 'המרה'],
  'math-place-value-3': ['מבנה עשרוני עד 10000', 'עיגול לעשרות', 'עיגול למאות', 'אלפים', 'ערך הספרה כיתה ג'],
  'math-frac-basic-3': ['חצי', 'רבע', 'שליש', 'שבר יחידה', 'שברים כיתה ג'],
  'math-mul-div-3': ['כפל', 'חילוק', 'לוח הכפל', 'כפל וחילוק', 'כפולות', 'מכפלה', 'מנה'],
  'math-place-value-4': ['מבנה עשרוני', 'ערך הספרה', 'ספרת העשרות', 'ספרת המאות', 'ספרת האלפים', 'מיליון', 'מספרים גדולים', 'עיגול מספרים'],
  'math-vertical-ops-4': ['במאונך', 'כפל במאונך', 'חילוק ארוך', 'חילוק עם שארית', 'שארית'],
  'math-order-ops-4': ['סדר פעולות', 'סדר פעולות חשבון', 'סוגריים', 'כפל לפני חיבור'],
  'math-divisibility-5': ['התחלקות', 'סימני התחלקות', 'ראשוני', 'ראשוניים', 'פריק', 'פריקים', 'גורמים', 'מחלקים', 'מתחלק ב'],
  'math-powers-6': ['חזקות', 'חזקה', 'שורש', 'שורש ריבועי', 'ריבוע של מספר', 'מעריך'],
  'math-frac-intro-4': ['שבר', 'שברים', 'שברים פשוטים', 'מונה', 'מכנה', 'הרחבה', 'צמצום', 'שברים שווים', 'שבר מדומה', 'מספר מעורב', 'השוואת שברים'],
  'math-frac-addsub-5': ['חיבור שברים', 'חיסור שברים', 'מכנה משותף', 'חיבור וחיסור שברים', 'שברים עם מכנים שונים'],
  'math-decimals-5': ['שבר עשרוני', 'שברים עשרוניים', 'עשרוני', 'עשרוניים', 'עשיריות', 'מאיות', 'נקודה עשרונית', 'חיבור עשרוניים', 'חיסור עשרוניים'],
  'math-frac-muldiv-6': ['כפל שברים', 'חילוק שברים', 'כפל וחילוק שברים', 'שבר כפול שבר', 'שבר חלקי שבר', 'הופכי'],
  'math-dec-muldiv-6': ['כפל עשרוניים', 'חילוק עשרוניים', 'כפל שברים עשרוניים', 'חילוק שברים עשרוניים', 'הזזת נקודה'],
  'math-percent-6': ['אחוז', 'אחוזים', 'הנחה', 'התייקרות', 'מאה אחוז', 'אחוז משלם'],
  'math-ratio-6': ['יחס', 'יחסים', 'קנה מידה', 'פרופורציה', 'מפה', 'חלוקה לפי יחס'],
  'geo-shapes-3': ['מצולעים', 'צורות הנדסיות', 'צלעות', 'קדקודים', 'סימטריה', 'מרובעים', 'מקבילים', 'מאונכים'],
  'geo-perimeter-3': ['היקף מצולע', 'היקף משולש', 'היקף ריבוע', 'היקף מלבן', 'מדידת היקף'],
  'geo-angles-4': ['זווית', 'זוויות', 'זווית ישרה', 'זווית חדה', 'זווית קהה', 'זווית שטוחה', 'מד זווית', 'מעלות'],
  'geo-rect-area-4': ['מלבן', 'ריבוע', 'שטח מלבן', 'היקף מלבן', 'שטח והיקף', 'שטח ריבוע', 'היקף ריבוע'],
  'geo-triangles-5': ['משולש', 'משולשים', 'שטח משולש', 'גובה במשולש', 'משולש שווה שוקיים', 'משולש שווה צלעות', 'משולש ישר זווית', 'סכום זוויות במשולש'],
  'geo-quads-5': ['מקבילית', 'מעוין', 'דלתון', 'שטח מקבילית', 'מרובעים', 'אלכסונים'],
  'geo-units-5': ['יחידות מידה', 'המרת יחידות', 'סנטימטר', 'מטר', 'קילומטר', 'גרם', 'קילוגרם', 'ליטר', 'שעות ודקות'],
  'geo-circle-6': ['מעגל', 'עיגול', 'רדיוס', 'קוטר', 'היקף מעגל', 'שטח עיגול', 'פאי'],
  'geo-solids-6': ['תיבה', 'קובייה', 'גופים', 'נפח', 'נפח תיבה', 'נפח קובייה', 'שטח פנים', 'מנסרה', 'גליל', 'פריסה'],
  'geo-angles-parallel-7': ['זוויות קודקודיות', 'זוויות צמודות', 'זוויות מתאימות', 'זוויות מתחלפות', 'ישרים מקבילים'],
  'geo-polygons-area-7': ['שטח טרפז', 'טרפז', 'שטח מעוין', 'מצולע מורכב', 'שטח צורות מורכבות'],
  'math-word-4': ['בעיות מילוליות', 'בעיה מילולית', 'בעיות דו שלביות'],
  'math-stats-5': ['ממוצע', 'גרף', 'גרפים', 'דיאגרמת עמודות', 'טבלה', 'נתונים', 'סטטיסטיקה'],
  'math-word-6': ['בעיות תנועה', 'מהירות זמן דרך', 'בעיות אחוזים', 'בעיות יחס', 'בעיות מילוליות'],
  'math-enrich-7': ['העשרה', 'אתגר', 'בעיות אתגר'],
  'math-integers-7': ['מספרים שליליים', 'מספרים מכוונים', 'מספר נגדי', 'ערך מוחלט', 'ציר המספרים'],
  'math-algebra-expr-7': ['ביטוי אלגברי', 'ביטויים אלגבריים', 'כינוס איברים', 'הצבה', 'אלגברה'],
  'math-equations-7': ['משוואות', 'משוואה', 'נעלם', 'פתרון משוואה'],
  'math-coords-7': ['מערכת צירים', 'קואורדינטות', 'ציר x', 'ציר y', 'רביע'],

  // English
  'eng-phonics-3': ['צלילים', 'אותיות באנגלית', 'phonics', 'abc', 'קריאה ראשונה', 'שילובי אותיות', 'sh', 'ch', 'th'],
  'eng-basics-3': ['ברכות', 'מספרים באנגלית', 'צבעים באנגלית', 'i am', 'this is', 'אנגלית כיתה ג'],
  'eng-vocab-4': ['אוצר מילים', 'מילים', 'vocab', 'vocabulary', 'משפחה', 'אוכל', 'חיות', 'צבעים', 'בית ספר'],
  'eng-vocab-5': ['אוצר מילים', 'מילים', 'vocab', 'vocabulary', 'עונות', 'מזג אוויר', 'טיול', 'שגרה', 'מקומות'],
  'eng-vocab-6': ['אוצר מילים', 'מילים', 'vocab', 'vocabulary', 'band 1', 'band i', 'בנד 1'],
  'eng-vocab-7': ['אוצר מילים מתקדם', 'band 2', 'band ii', 'בנד 2'],
  'eng-be-pronouns-4': ['to be', 'am is are', 'כינויי גוף', 'pronouns', 'i you he she', 'פועל להיות'],
  'eng-have-can-4': ['have', 'has', 'have has', 'can', 'can\'t', 'there is', 'there are', 'יכולת', 'שייכות'],
  'eng-pres-simple-5': ['present simple', 'הווה פשוט', 'do does', 'don\'t doesn\'t', 'שגרה', 'הרגלים'],
  'eng-pres-prog-5': ['present progressive', 'present continuous', 'הווה ממושך', 'ing', 'עכשיו'],
  'eng-past-simple-6': ['past simple', 'עבר פשוט', 'did', 'didn\'t', 'v2', 'פעלים יוצאי דופן', 'irregular'],
  'eng-future-comp-6': ['future', 'עתיד', 'will', 'going to', 'השוואת תארים', 'comparative', 'superlative', 'than'],
  'eng-tenses-7': ['זמנים מעורבים', 'mixed tenses'],
  'eng-past-prog-7': ['past progressive', 'עבר ממושך', 'was were ing', 'while when'],
  'eng-modals-cond-7': ['conditional', 'first conditional', 'תנאי', 'modals', 'should', 'must', 'have to'],
  'eng-reading-4': ['אנסין', 'הבנת הנקרא', 'unseen', 'reading', 'קטע קריאה', 'טקסט'],
  'eng-reading-5': ['אנסין', 'הבנת הנקרא', 'unseen', 'reading', 'קטע קריאה', 'טקסט'],
  'eng-reading-6': ['אנסין', 'הבנת הנקרא', 'unseen', 'reading', 'קטע קריאה', 'טקסט'],
  'eng-reading-7': ['אנסין', 'הבנת הנקרא', 'unseen', 'reading', 'קטע קריאה'],
  'eng-listening-4': ['הבנת הנשמע', 'האזנה', 'listening', 'שמיעה'],
  'eng-spelling-4': ['איות', 'הכתבה', 'כתיב', 'spelling', 'dictation', 'הרכבת משפטים', 'בניית משפטים'],
  'eng-speaking-4': ['דיבור', 'speaking', 'שיחה', 'הגייה', 'קריאה בקול'],
};

/** Normalize Hebrew & English free text so prefixes ("בשברים", "להכין", "והיקף") match cleanly */
function normalizeFreeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[״"'`׳]/g, '')
    .replace(/[,.;:/\\()[\]\-_–—+!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHebrewPrefix(word: string): string {
  if (word.length >= 4 && /^[והבלמכש]/.test(word)) {
    return word.slice(1);
  }
  return word;
}

/**
 * High-precision syllabus matcher:
 * - Understands Hebrew prefixes ("בשברים", "והיקף", "למבחן באחוזים") & English terms
 * - Uses strict scoring so ONLY topics genuinely mentioned in the syllabus are returned
 * - Distinguishes specific subtopics (e.g. "שטח משולש" picks triangles, NOT rectangles or circles!)
 */
export function matchTopicsFromSyllabus(
  subject: Subject,
  syllabusText: string,
  childGrade: GradeLevel
): string[] {
  const norm = normalizeFreeText(syllabusText);
  if (!norm) return [];

  const tokens = norm.split(' ').filter((w) => w.length >= 2);
  const strippedTokens = tokens.map(stripHebrewPrefix);
  const normalizedJoined = ` ${tokens.join(' ')} ${strippedTokens.join(' ')} `;

  const topics = getTopicsBySubject(subject);

  const scored = topics
    .map((t) => {
      let score = 0;
      let exactPhraseHit = false;
      const titleNorm = normalizeFreeText(t.title);
      if (titleNorm.length >= 4 && norm.includes(titleNorm)) {
        score += 14;
        exactPhraseHit = true;
      }

      const synList = [...(TOPIC_SYNONYMS[t.id] || []), ...t.keywords];
      const seenSyn = new Set<string>();
      for (const rawKw of synList) {
        const k = normalizeFreeText(rawKw);
        if (!k || k.length < 2 || seenSyn.has(k)) continue;
        seenSyn.add(k);

        // Multi-word phrase match — very strong signal!
        if (k.includes(' ')) {
          if (norm.includes(k) || normalizedJoined.includes(` ${k} `)) {
            score += 10;
            exactPhraseHit = true;
          } else {
            // Check if all constituent words appear (with Hebrew prefix stripping)
            const parts = k.split(' ').filter((p) => p.length >= 2);
            if (parts.length >= 2 && parts.every((p) => tokens.includes(p) || strippedTokens.includes(p) || strippedTokens.includes(stripHebrewPrefix(p)))) {
              score += 7.5;
              exactPhraseHit = true;
            }
          }
          continue;
        }

        // Single-word match — require whole-word or prefix-stripped word match (no accidental substring collisions!)
        const kStripped = stripHebrewPrefix(k);
        if (k.length >= 3) {
          const directHit = tokens.includes(k) || strippedTokens.includes(k) || strippedTokens.includes(kStripped);
          if (directHit) {
            score += k.length >= 5 ? 5.5 : 4;
          }
        } else if (tokens.includes(k)) {
          // Very short English keywords like "sh", "ch", "th", "v2" must match exact whole token!
          score += 4;
        }
      }

      if (score <= 0) return { id: t.id, score: 0, exactPhraseHit };

      // Prefer exact child grade when generic concepts exist across grades (e.g. "אוצר מילים", "אנסין")
      const gradeDist = Math.abs(t.grade - childGrade);
      if (gradeDist === 0) score += 2.2;
      else if (gradeDist === 1) score += 0.8;
      else if (gradeDist >= 3 && !exactPhraseHit) score -= 2.5;

      return { id: t.id, score, exactPhraseHit };
    })
    .filter((s) => s.score >= 3.5)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return [];

  // Prevent flooding with weak tangential hits when strong matches exist
  const topScore = scored[0].score;
  const filtered = scored.filter((s, idx) => idx === 0 || s.score >= Math.max(4, topScore * 0.42));

  // If generic multi-grade topic (like eng-vocab-* or eng-reading-*) matched multiple grades, keep only the closest grade!
  const deduped: string[] = [];
  let hasVocab = false;
  let hasReading = false;
  for (const s of filtered) {
    if (s.id.startsWith('eng-vocab-')) {
      if (hasVocab) continue;
      hasVocab = true;
    }
    if (s.id.startsWith('eng-reading-')) {
      if (hasReading) continue;
      hasReading = true;
    }
    deduped.push(s.id);
    if (deduped.length >= 5) break;
  }

  return deduped;
}

/**
 * Parse a teacher's pasted English exam vocabulary list!
 * Supports:
 * - "apple - תפוח" / "library = ספרייה" / "morning: בוקר"
 * - Reversed "תפוח - apple"
 * - Plain comma/newline separated English words ("apple, library, morning") with automatic dictionary lookup!
 */
export function parseTeacherVocabList(rawText: string): CustomVocabWord[] {
  if (!rawText.trim()) return [];
  const dict = new Map<string, string>();
  for (const v of ENGLISH_VOCAB_LIST) {
    dict.set(v.en.toLowerCase(), v.he);
  }

  const lines = rawText
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);

  const result: CustomVocabWord[] = [];
  const seen = new Set<string>();

  const addPair = (enRaw: string, heRaw: string) => {
    const en = enRaw.replace(/^[\d.\-*•)\s]+/, '').trim().replace(/^[-–—\s]+|[-–—\s]+$/g, '');
    const he = heRaw.trim();
    if (!en || !/[a-zA-Z]/.test(en)) return;
    const key = en.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ en, he: he || dict.get(key) || '' });
  };

  for (const line of lines) {
    // Pair with separator: require whitespace around ASCII hyphen so hyphenated English words like "ice-cream - גלידה" stay intact!
    const sepMatch = line.match(/^(.+?)(?:\s+[-–—]\s+|\s*[–—=:|]\s*|\t)(.+)$/);
    if (sepMatch) {
      const left = sepMatch[1].trim();
      const right = sepMatch[2].trim();
      const leftHasLatin = /[a-zA-Z]/.test(left);
      const rightHasLatin = /[a-zA-Z]/.test(right);
      if (leftHasLatin && !rightHasLatin) {
        addPair(left, right);
        continue;
      }
      if (rightHasLatin && !leftHasLatin) {
        addPair(right, left);
        continue;
      }
    }

    // Comma-separated plain English words on one line
    const commaParts = line.split(/[,،]+/).map((p) => p.trim()).filter(Boolean);
    for (const part of commaParts) {
      if (/[a-zA-Z]/.test(part)) {
        // Split inline "english עברית" if both appear in one chunk
        const m = part.match(/^([a-zA-Z][a-zA-Z\s'-]*?)\s+([\u0590-\u05FF].+)$/);
        if (m) {
          addPair(m[1], m[2]);
        } else {
          const mRev = part.match(/^([\u0590-\u05FF][^\s]*?(?:\s+[\u0590-\u05FF]+)*)\s+([a-zA-Z][a-zA-Z\s'-]+)$/);
          if (mRev) addPair(mRev[2], mRev[1]);
          else addPair(part, '');
        }
      }
    }
  }

  return result.slice(0, 60);
}

/** Build a calm, structured day-by-day study schedule leading right up to examDateIso (skipping Shabbat & holidays!) */
export function buildStudySchedule(
  topicIds: string[],
  examDateIso: string,
  allowSummer = false
): ExamStudyDay[] {
  const safeTopics = topicIds.length ? topicIds : [];
  const rawRemaining = Math.max(1, Math.min(14, daysUntil(examDateIso)));
  const validDates: string[] = [];
  const now = new Date();
  now.setHours(12, 0, 0, 0);

  for (let offset = 0; offset <= rawRemaining + 6 && validDates.length < Math.min(8, rawRemaining); offset++) {
    const d = new Date(now.getTime() + offset * 86400000);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (iso > examDateIso) break;
    if (!getExamDateBlockReason(iso, allowSummer)) {
      validDates.push(iso);
    }
  }
  if (validDates.length === 0) {
    validDates.push(examDateIso);
  }

  const days: ExamStudyDay[] = [];
  if (validDates.length === 1) {
    days.push({
      dayIndex: 1,
      dateIso: validDates[0],
      title: 'חזרה מרוכזת + דפי סיכום + מבחן מוערך',
      topicIds: safeTopics,
      activityType: 'mock-exam',
      completed: false,
    });
    return days;
  }

  const practiceDaysCount = validDates.length - 1;
  for (let i = 0; i < practiceDaysCount; i++) {
    const chunk: string[] = [];
    for (let t = 0; t < safeTopics.length; t++) {
      if (t % practiceDaysCount === i || safeTopics.length <= 2) {
        chunk.push(safeTopics[t]);
      }
    }
    const assigned = chunk.length ? chunk : [safeTopics[i % Math.max(1, safeTopics.length)]].filter(Boolean);
    days.push({
      dayIndex: i + 1,
      dateIso: validDates[i],
      title: i === 0 ? 'היכרות עם דפי הסיכום ותרגול ראשון' : `אימון וחיזוק — יום ${i + 1}`,
      topicIds: assigned,
      activityType: i === 0 ? 'summary-and-practice' : 'focused-drill',
      completed: false,
    });
  }

  days.push({
    dayIndex: validDates.length,
    dateIso: validDates[validDates.length - 1],
    title: 'מבחן מסכם מלא + ציון ומשוב מפורט',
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
  examKind?: 'school' | 'independent-summer';
  questionCount?: number;
  difficultyMode?: 'adaptive' | 'grade' | 'challenge';
  syllabusText: string;
  topicIds: string[];
  customVocabWords?: CustomVocabWord[];
  createdBy: 'child' | 'parent';
  customAiQuestions?: Question[];
}): ExamPlan {
  const now = Date.now();
  const examKind = params.examKind || 'school';
  const subLabel =
    params.subject === 'math'
      ? 'חשבון'
      : params.subject === 'geometry'
        ? 'גאומטריה'
        : params.subject === 'hebrew'
          ? 'קריאה וכתיבה'
          : 'אנגלית';
  return {
    id: `exam_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    childId: params.childId,
    subject: params.subject,
    title: params.title.trim() || `מבחן ב${subLabel}`,
    examDateIso: params.examDateIso,
    examDateHebrew: formatHebrewCalendarDate(params.examDateIso),
    examKind,
    questionCount: Math.max(6, Math.min(24, params.questionCount || 12)),
    difficultyMode: params.difficultyMode || 'adaptive',
    syllabusText: params.syllabusText.trim(),
    topicIds: params.topicIds,
    customVocabWords: params.customVocabWords || [],
    createdBy: params.createdBy,
    studyDays: buildStudySchedule(params.topicIds, params.examDateIso, examKind === 'independent-summer'),
    mockResults: [],
    customAiQuestions: params.customAiQuestions || [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Generate focused non-repeating practice questions strictly from the exam's teacher word list */
export function buildCustomVocabDrillQuestions(
  words: CustomVocabWord[],
  childGrade: GradeLevel,
  count = 8
): Question[] {
  if (!words || words.length === 0) return [];
  const questions: Question[] = [];
  const seenPrompts = new Set<string>();
  let tries = 0;
  while (questions.length < count && tries < count * 5) {
    tries++;
    const q = generateCustomVocabQuestion(words, childGrade, ENGLISH_VOCAB_LIST);
    const key = `${q.promptHe}|${q.stimulus || ''}|${q.correctAnswer}`;
    if (!seenPrompts.has(key) || tries > count * 2) {
      seenPrompts.add(key);
      questions.push(q);
    }
  }
  return questions;
}

/**
 * Generates an adaptive, level-matched graded Exam strictly across the chosen topics,
 * teacher word list, & AI questions — prioritizing weaker topics in the child's mastery
 * while guaranteeing variety and zero unrelated material!
 */
export function buildMockExamQuestions(
  exam: ExamPlan,
  childOrGrade: ChildProfile | GradeLevel,
  overrideCount?: number
): Question[] {
  const count = overrideCount || exam.questionCount || 12;
  const child = typeof childOrGrade === 'number' ? null : childOrGrade;
  const baseGrade: GradeLevel = child ? child.grade : (childOrGrade as GradeLevel);

  // Adaptive level calibration based on diagnosed level & exam difficultyMode
  let effectiveGrade: GradeLevel = baseGrade;
  if (exam.difficultyMode === 'challenge') {
    effectiveGrade = Math.min(7, baseGrade + 1) as GradeLevel;
  } else if (child && exam.difficultyMode !== 'grade') {
    const diag = child.diagnostics?.[exam.subject];
    if (diag?.status === 'completed' && typeof diag.currentEstGrade === 'number') {
      const est = Math.round(diag.currentEstGrade);
      effectiveGrade = Math.max(
        exam.subject === 'hebrew' || baseGrade <= 1 ? 0 : 2,
        Math.min(7, est)
      ) as GradeLevel;
    }
  }

  const questions: Question[] = [];
  const seenPrompts = new Set<string>();
  const sessionSeen = new Set<string>();

  const pushUnique = (q: Question): boolean => {
    const key = `${q.promptHe}|${q.stimulus || ''}|${q.correctAnswer}`;
    if (seenPrompts.has(key)) return false;
    seenPrompts.add(key);
    questions.push(q);
    return true;
  };

  if (exam.customAiQuestions && exam.customAiQuestions.length > 0) {
    for (const q of exam.customAiQuestions.slice(0, Math.min(5, exam.customAiQuestions.length))) {
      pushUnique(q);
    }
  }

  const customWords = exam.customVocabWords || [];
  const rawTopics = exam.topicIds || [];

  // Sort selected topics so weaker topics (from child mastery) appear slightly earlier & get reinforced!
  const weightedTopics = child
    ? [...rawTopics].sort((a, b) => (child.mastery?.[a]?.score ?? 50) - (child.mastery?.[b]?.score ?? 50))
    : rawTopics;

  if (customWords.length > 0 && weightedTopics.length === 0) {
    let tries = 0;
    while (questions.length < count && tries < count * 5) {
      tries++;
      const q = generateCustomVocabQuestion(customWords, effectiveGrade, ENGLISH_VOCAB_LIST);
      if (!pushUnique(q) && tries > count * 2) questions.push(q);
    }
    return questions;
  }

  let i = 0;
  let topicCursor = 0;
  let guard = 0;
  while (questions.length < count && guard < count * 6) {
    guard++;
    if (customWords.length > 0 && (i % 2 === 0 || weightedTopics.length === 0)) {
      const q = generateCustomVocabQuestion(customWords, effectiveGrade, ENGLISH_VOCAB_LIST);
      if (!pushUnique(q) && guard > count * 3) questions.push(q);
    } else if (weightedTopics.length > 0) {
      const tid = weightedTopics[topicCursor++ % weightedTopics.length];
      const q = generateQuestionForTopic(tid, effectiveGrade, undefined, sessionSeen);
      if (!pushUnique(q) && guard > count * 3) questions.push(q);
    } else {
      break;
    }
    i++;
  }
  return questions;
}
