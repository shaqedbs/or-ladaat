import { getTopicById, getTopicsBySubject } from '../data/curriculum';
import type { ChildProfile, GradeLevel, Question, Subject } from '../types';
import { gradeLabel, subjectLabel } from '../utils/hebrew';

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
] as const;

let cachedWorkingModel: { keyFingerprint: string; model: string } | null = null;

export interface GeminiTestResult {
  ok: boolean;
  modelUsed?: string;
  latencyMs?: number;
  replyHe?: string;
  errorHe?: string;
}

export interface AiSpeakingItem {
  en: string;
  he: string;
  category: string;
  phoneticHintHe?: string;
  minGrade: number;
}

function keyFingerprint(cleanKey: string): string {
  return `${cleanKey.slice(0, 10)}:${cleanKey.length}`;
}

function validateGeminiKeyFormat(rawKey: string): string | null {
  const key = rawKey.trim();
  if (!key) {
    return 'לא הוזן מפתח API. הדביקו מפתח חינמי מ-Google AI Studio (מתחיל ב-AQ. או AIzaSy...).';
  }
  if (key.startsWith('sk-')) {
    return 'נראה שהדבקתם מפתח OpenAI (מתחיל ב-sk-). עבור תרגול וניתוח AI יש להדביק מפתח חינמי של Google Gemini מ-aistudio.google.com/apikey (מתחיל ב-AQ. או AIzaSy...).';
  }
  if (key.length < 20) {
    return 'המפתח קצר מדי — ודאו שהעתקתם את המפתח המלא מ-Google AI Studio בלי רווחים חסרים.';
  }
  return null;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : trimmed).trim();
}

async function postGeminiModel(
  cleanKey: string,
  model: string,
  body: Record<string, unknown>,
  useHeaderAuth = false
): Promise<Response> {
  const baseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
  const url = useHeaderAuth ? baseUrl : `${baseUrl}?key=${encodeURIComponent(cleanKey)}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (useHeaderAuth) {
    headers['x-goog-api-key'] = cleanKey;
  }
  return fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

/** Dynamically discover active text-generation models available on this account so the app stays working even as Google rotates models! */
async function discoverAccountGeminiModels(cleanKey: string, exclude: Set<string>): Promise<string[]> {
  try {
    let res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(cleanKey)}`
    );
    if (res.status === 401 || res.status === 403) {
      res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
        headers: { 'x-goog-api-key': cleanKey },
      });
    }
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    const blockedRe =
      /(tts|image|imagen|veo|embed|live|transcribe|robotics|aqa|audio|computer-use|deep-research|vision|bisect|learnlm)/i;

    const candidates = (data.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((id) => id && !exclude.has(id) && !blockedRe.test(id) && /^(gemini|gemma)-/i.test(id));

    const scoreModel = (id: string): number => {
      let s = 0;
      if (/flash/i.test(id)) s += 50;
      if (/lite/i.test(id)) s += 15;
      if (/hydrogen/i.test(id)) s += 45;
      if (/gemini-4/i.test(id)) s += 30;
      else if (/gemini-3\.8/i.test(id)) s += 38;
      else if (/gemini-3\.5/i.test(id)) s += 34;
      else if (/gemini-3/i.test(id)) s += 26;
      else if (/gemma/i.test(id)) s += 10;
      if (/preview|exp/i.test(id)) s -= 8;
      if (/pro|argon|carbon|neon|ultra/i.test(id)) s -= 25;
      return s;
    };

    return candidates.sort((a, b) => scoreModel(b) - scoreModel(a)).slice(0, 6);
  } catch {
    return [];
  }
}

async function callGeminiWithMeta(
  apiKey: string,
  prompt: string,
  expectJson = false
): Promise<{ text: string; modelUsed: string }> {
  const keyErr = validateGeminiKeyFormat(apiKey);
  if (keyErr) throw new Error(keyErr);

  const cleanKey = apiKey.trim();
  const fp = keyFingerprint(cleanKey);
  const initialQueue: string[] = [];
  if (cachedWorkingModel && cachedWorkingModel.keyFingerprint === fp) {
    initialQueue.push(cachedWorkingModel.model);
  }
  for (const m of GEMINI_MODELS) {
    if (!initialQueue.includes(m)) initialQueue.push(m);
  }

  const tried = new Set<string>();
  let discoveredOnce = false;
  let lastError = 'לא הצלחנו להתחבר לשרתי Gemini כרגע.';
  let idx = 0;

  while (idx < initialQueue.length) {
    const model = initialQueue[idx++];
    if (tried.has(model)) continue;
    tried.add(model);

    const body: Record<string, unknown> = {
      contents: [{ parts: [{ text: prompt }] }],
    };
    if (expectJson) {
      body.generationConfig = { responseMimeType: 'application/json' };
    }

    let res: Response;
    try {
      res = await postGeminiModel(cleanKey, model, body, false);
      if (res.status === 401 || res.status === 403) {
        // Retry once with x-goog-api-key header (recommended for newer AQ. keys)
        const retryHeaderRes = await postGeminiModel(cleanKey, model, body, true);
        if (retryHeaderRes.ok || retryHeaderRes.status !== res.status) {
          res = retryHeaderRes;
        }
      }
    } catch {
      throw new Error('אין חיבור אינטרנט כרגע או שהגישה ל-generativelanguage.googleapis.com חסומה ברשת.');
    }

    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('')
          .trim() || '';
      if (text) {
        cachedWorkingModel = { keyFingerprint: fp, model };
        return { text, modelUsed: model };
      }
      lastError = 'התקבלה תשובה ריקה מהמודל — נסו שוב.';
      continue;
    }

    let detail = '';
    try {
      const errJson = (await res.json()) as { error?: { message?: string; status?: string } };
      detail = errJson.error?.message || '';
    } catch {
      // ignore
    }

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      if (/API_KEY_INVALID|API key not valid|expired/i.test(detail)) {
        throw new Error(
          'מפתח ה-Gemini API אינו תקין או שפג תוקפו. צרו מפתח חינמי חדש ב-aistudio.google.com/apikey והדביקו אותו כאן.'
        );
      }
      if (/Generative Language API has not been used|not enabled/i.test(detail)) {
        throw new Error(
          'יש להפעיל את Generative Language API בחשבון Google Cloud / AI Studio, או ליצור מפתח חדש ישירות ב-aistudio.google.com/apikey.'
        );
      }
      if (/not found|not supported|unsupported/i.test(detail) && res.status === 400) {
        lastError = `מודל ${model} אינו נתמך בבקשה זו — עובר למודל הבא...`;
        continue;
      }
      throw new Error(`שגיאת הרשאה (${res.status}): ${detail || 'בדקו שמפתח ה-Gemini תקין ופעיל.'}`);
    }

    if (res.status === 404) {
      lastError = `מודל ${model} לא זמין בחשבון זה — עובר למודל הבא...`;
      if (idx >= initialQueue.length && !discoveredOnce) {
        discoveredOnce = true;
        const dynamicModels = await discoverAccountGeminiModels(cleanKey, tried);
        initialQueue.push(...dynamicModels);
      }
      continue;
    }

    if (res.status === 429) {
      lastError = 'חרגתם ממכסת הבקשות החינמית לדקה ב-Gemini — המתינו כדקה ונסו שוב.';
      continue;
    }

    if (res.status === 503 || res.status === 500) {
      lastError = `שרת המודל ${model} עמוס זמנית (${res.status}) — מנסה מודל חלופי...`;
      if (idx >= initialQueue.length && !discoveredOnce) {
        discoveredOnce = true;
        const dynamicModels = await discoverAccountGeminiModels(cleanKey, tried);
        initialQueue.push(...dynamicModels);
      }
      continue;
    }

    lastError = `שגיאת שרת Gemini (${res.status})${detail ? `: ${detail}` : ''}`;
  }

  throw new Error(lastError);
}

async function callGemini(apiKey: string, prompt: string, expectJson = false): Promise<string> {
  const { text } = await callGeminiWithMeta(apiKey, prompt, expectJson);
  return text;
}

/** Live connection diagnostic for Parent Zone so parents know 100% if their Gemini API key works! */
export async function testGeminiConnection(apiKey: string): Promise<GeminiTestResult> {
  const formatErr = validateGeminiKeyFormat(apiKey);
  if (formatErr) {
    return { ok: false, errorHe: formatErr };
  }
  const started = Date.now();
  try {
    const { text, modelUsed } = await callGeminiWithMeta(
      apiKey,
      'ענה במשפט קצר, ברור ושמח אחד בעברית בלבד (עד 12 מילים): אשר שהחיבור לבינה המלאכותית של אור לדעת עובד בהצלחה!',
      false
    );
    return {
      ok: true,
      modelUsed,
      latencyMs: Date.now() - started,
      replyHe: text.trim().slice(0, 160),
    };
  } catch (err) {
    return {
      ok: false,
      errorHe: err instanceof Error ? err.message : 'שגיאה בבדיקת החיבור ל-Gemini AI.',
    };
  }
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
  "studyTipHe": "טיפ קצר ומעודד בעברית להכנה למבחן",
  "customQuestions": [
    {
      "promptHe": "ניסוח שאלה ברור בעברית",
      "stimulus": "ביטוי מתמטי או משפט באנגלית (אופציונלי)",
      "options": ["אפשרות 1", "אפשרות 2", "אפשרות 3", "אפשרות 4"],
      "correctAnswer": "אחת האפשרויות בדיוק",
      "hints": ["רמז עדין ראשון שלא מגלה תשובה", "רמז מכוון שני שלא מגלה תשובה"],
      "explanationSteps": ["שלב 1 ברור", "שלב 2 ברור"]
    }
  ]
}
צור 5 שאלות מותאמות בדיוק לחומר המבחן שהוזן, בצניעות ובאווירה חינוכית תורנית נעימה, וודא שכל התשובות המתמטיות/אנגליות מדויקות ב-100%.`;

  const raw = await callGemini(params.apiKey, prompt, true);
  const parsed = JSON.parse(stripJsonFences(raw)) as {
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
    .filter((q) => q.promptHe && Array.isArray(q.options) && q.options.length >= 2 && q.options.includes(q.correctAnswer))
    .map((q, idx) => ({
      id: `ai_exam_${Date.now()}_${idx}`,
      topicId: matchedTopicIds[0] || catalog[0]?.id || 'math-g4-addsub',
      subject: params.subject,
      grade: params.grade,
      strand: 'exam',
      kind: 'multiple-choice',
      promptHe: q.promptHe,
      stimulus: q.stimulus || undefined,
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

/**
 * Generates fresh, tailored, adaptive AI practice exercises specifically matching
 * the child's grade, diagnosed level, weak topics, gender addressing, and optional custom interest/topic!
 */
export async function generateAdaptiveAiQuestions(params: {
  apiKey: string;
  child: ChildProfile;
  subject: Subject;
  topicId?: string;
  customRequest?: string;
  count?: number;
}): Promise<{ titleHe: string; focusNoteHe: string; questions: Question[] }> {
  const count = Math.max(3, Math.min(8, params.count || 5));
  const child = params.child;
  const diag = child.diagnostics?.[params.subject];
  const subjectTopics = getTopicsBySubject(params.subject);
  const chosenTopic = params.topicId ? getTopicById(params.topicId) : undefined;

  // Identify weak & in-progress topics from child's real mastery profile
  const weakTopics = subjectTopics
    .filter((t) => {
      const m = child.mastery?.[t.id];
      return m && m.attempts > 0 && m.score < 78;
    })
    .slice(0, 4)
    .map((t) => `${t.title} (${child.mastery[t.id]?.score || 0}%)`);

  const diagAreas = (diag?.areasToGrow || []).slice(0, 3);
  const diagLevel = diag?.status === 'completed' ? diag.currentEstGrade : child.grade;
  const genderRule =
    child.gender === 'male'
      ? `פנה אל ${child.name} אך ורק בלשון זכר (למשל: "חשב", "בחר", "מצא"). אסור להשתמש בלוכסן כמו "חשב/י"!`
      : `פני אל ${child.name} אך ורק בלשון נקבה (למשל: "חשבי", "בחרי", "מצאי"). אסור להשתמש בלוכסן כמו "חשב/י"!`;

  const subjectGuidance =
    params.subject === 'english'
      ? 'באנגלית: שלב אוצר מילים, דקדוק מתאים לכיתה, השלמת משפטים והבנה קצרה. כתוב את המשפט/הביטוי באנגלית בשדה stimulus ואת ההוראה בעברית ב-promptHe. שדה audioText יכיל את המשפט באנגלית להקראה.'
      : params.subject === 'geometry'
        ? 'בגאומטריה: תן נתונים מספריים מדויקים (זוויות, היקפים, שטחים, תכונות מצולעים/מעגל/נפח לפי הכיתה) וודא שכל חישוב נבדק פעמיים ומדויק ב-100%.'
        : params.subject === 'hebrew'
          ? 'בקריאה וכתיבה לגן חובה (תהילה): שאלות פשוטות, שמחות, עם ניקוד מלא! זיהוי צליל פותח, חרוזים, אותיות ומילים יום-יומיות מתוקות.'
          : 'בחשבון: שלב תרגילים ובעיות מילוליות מהחיים (חברים, טיולים בארץ ישראל, ספורט, אפייה לשבת, קניות) ובדוק היטב את החישוב המתמטי כדי שהתשובה הנכונה תהיה נכונה ב-100%!';

  const focusContext = params.customRequest?.trim()
    ? `בקשה מיוחדת לתרגול זה: "${params.customRequest.trim()}"`
    : chosenTopic
      ? `נושא ממוקד: ${chosenTopic.title} (${chosenTopic.shortDesc})`
      : weakTopics.length > 0 || diagAreas.length > 0
        ? `נושאים שזקוקים לחיזוק אצל ${child.name}: ${[...weakTopics, ...diagAreas].join(', ')}`
        : `נושאי הליבה של ${gradeLabel(child.grade)} ב${subjectLabel(params.subject)}`;

  const prompt = `אתה מורה פרטי מצוין, יצירתי ואמפטי בבית ספר יסודי ממלכתי-דתי תורני בישראל (תוכנית משרד החינוך).
צור סט של ${count} שאלות תרגול חדשות, מקוריות ומעניינות במיוחד עבור ${child.name} (${gradeLabel(child.grade)}, רמה מוערכת: כיתה ${diagLevel.toFixed(1)}).
מקצוע: ${subjectLabel(params.subject)}.
${focusContext}

כללים קריטיים:
1. ${genderRule}
2. ${subjectGuidance}
3. ערכים: אווירה חינוכית יהודית-תורנית מכבדת, צנועה ושמחה.
4. בכל שאלה בדיוק 4 אפשרויות שונות, ו-correctAnswer חייב להיות זהה תו-לתו לאחת האפשרויות ב-options!
5. הרמזים (hints) יעזרו לחשוב לבד ולא יגלו את התשובה הסופית.
6. אל תשתמש בשברים עם קו נטוי הפוך או בקוד LaTeX (כתוב שברים רגילים כמו 3/4 ומספרים נקיים).

החזר JSON תקין בדיוק במבנה:
{
  "titleHe": "כותרת קצרה ומלהיבה לסט התרגול (עד 6 מילים)",
  "focusNoteHe": "משפט קצר המסביר במה התרגול המותאם אישית מתמקד",
  "questions": [
    {
      "promptHe": "השאלה בעברית ברורה",
      "stimulus": "ביטוי מתמטי או משפט באנגלית (אופציונלי, מחרוזת ריקה אם לא צריך)",
      "options": ["אפשרות 1", "אפשרות 2", "אפשרות 3", "אפשרות 4"],
      "correctAnswer": "אחת מ-4 האפשרויות בדיוק",
      "hints": ["רמז 1 עדין", "רמז 2 מכוון"],
      "explanationSteps": ["שלב פתרון 1", "שלב פתרון 2"]
    }
  ]
}`;

  const raw = await callGemini(params.apiKey, prompt, true);
  const parsed = JSON.parse(stripJsonFences(raw)) as {
    titleHe?: string;
    focusNoteHe?: string;
    questions?: {
      promptHe: string;
      stimulus?: string;
      options: string[];
      correctAnswer: string;
      hints?: string[];
      explanationSteps?: string[];
    }[];
  };

  const fallbackTopicId =
    chosenTopic?.id ||
    diag?.recommendedTopicIds?.[0] ||
    subjectTopics.find((t) => t.grade === child.grade)?.id ||
    subjectTopics[0]?.id ||
    'math-g4-addsub';

  const questions: Question[] = (parsed.questions || [])
    .filter((q) => q && q.promptHe && Array.isArray(q.options) && q.options.length >= 2)
    .map((q, idx) => {
      const cleanOpts = Array.from(new Set(q.options.map((o) => String(o).trim()).filter(Boolean)));
      let correct = String(q.correctAnswer || '').trim();
      if (!cleanOpts.includes(correct)) {
        // Guard against subtle formatting mismatch
        const fuzzy = cleanOpts.find((o) => o.toLowerCase() === correct.toLowerCase());
        if (fuzzy) {
          correct = fuzzy;
        } else if (correct) {
          cleanOpts[0] = correct;
        } else {
          correct = cleanOpts[0] || '';
        }
      }
      const stim = q.stimulus?.trim() || undefined;
      return {
        id: `ai_adapt_${Date.now()}_${idx}`,
        topicId: fallbackTopicId,
        subject: params.subject,
        grade: child.grade,
        strand: 'ai-adaptive',
        kind: 'multiple-choice' as const,
        promptHe: q.promptHe.trim(),
        audioHe: params.subject === 'hebrew' || child.grade === 0 ? q.promptHe.trim() : undefined,
        stimulus: stim,
        stimulusDir: (params.subject === 'hebrew' ? 'rtl' : 'ltr') as 'ltr' | 'rtl',
        audioText: params.subject === 'english' ? stim || correct : undefined,
        options: cleanOpts,
        correctAnswer: correct,
        hints: (Array.isArray(q.hints) && q.hints.length >= 2
          ? [String(q.hints[0]), String(q.hints[1])]
          : [
              child.gender === 'male' ? 'קרא שוב את הנתונים בשאלה לאט.' : 'קראי שוב את הנתונים בשאלה לאט.',
              child.gender === 'male'
                ? 'נסה לפסול קודם שתי תשובות שאינן מתאימות.'
                : 'נסי לפסול קודם שתי תשובות שאינן מתאימות.',
            ]) as [string, string],
        explanationSteps:
          Array.isArray(q.explanationSteps) && q.explanationSteps.length > 0
            ? q.explanationSteps.map((s) => String(s))
            : [`התשובה הנכונה היא ${correct}.`],
        isAiGenerated: true,
      };
    })
    .filter((q) => q.correctAnswer && q.options && q.options.length >= 2);

  if (questions.length === 0) {
    throw new Error('ה-AI לא הצליח להחזיר שאלות תקינות הפעם — נסו שוב או בחרו נושא אחר.');
  }

  return {
    titleHe: parsed.titleHe?.trim() || `✨ תרגול AI אישי ב${subjectLabel(params.subject)}`,
    focusNoteHe: parsed.focusNoteHe?.trim() || `הותאם במיוחד ל${child.name} (${gradeLabel(child.grade)})`,
    questions,
  };
}

/** Generate fresh non-repeating English Speaking Studio words/phrases using Gemini AI */
export async function generateAiEnglishSpeakingWords(params: {
  apiKey: string;
  grade: GradeLevel;
  categoryLabel: string;
  existingWords: string[];
  count?: number;
}): Promise<AiSpeakingItem[]> {
  const count = Math.max(4, Math.min(12, params.count || 8));
  const avoidList = params.existingWords.slice(-60).join(', ');
  const levelHint =
    params.grade <= 4
      ? 'מילים ברורות או ביטויים קצרים בני 1–3 מילים שמתאימים לכיתה ד׳ (קלים להגייה).'
      : 'מילים שימושיות ומשפטי דיבור קצרים בני 2–5 מילים שמתאימים לכיתה ו׳–ז׳.';

  const prompt = `אתה מורה לאנגלית בבית ספר יסודי ממלכתי-דתי בישראל.
צור ${count} מילים או משפטי דיבור קצרים וחדשים לתרגול הגייה באנגלית בנושא: "${params.categoryLabel}".
רמה: ${gradeLabel(params.grade)} — ${levelHint}
אל תחזור על אף אחת מהמילים הבאות שכבר תורגלו: [${avoidList}]

החזר JSON תקין בלבד כמערך:
[
  {
    "en": "English word or short sentence",
    "he": "תרגום קצר וברור לעברית",
    "phoneticHintHe": "טיפ הגייה קצרצר בעברית (למשל: הוגים כמו ...)"
  }
]`;

  const raw = await callGemini(params.apiKey, prompt, true);
  const arr = JSON.parse(stripJsonFences(raw)) as { en?: string; he?: string; phoneticHintHe?: string }[];
  if (!Array.isArray(arr)) return [];
  const lowerExisting = new Set(params.existingWords.map((w) => w.toLowerCase().trim()));
  return arr
    .filter((it) => it && it.en && it.he && !lowerExisting.has(it.en.toLowerCase().trim()))
    .map((it) => ({
      en: String(it.en).trim(),
      he: String(it.he).trim(),
      category: 'ai-fresh',
      phoneticHintHe: it.phoneticHintHe ? String(it.phoneticHintHe).trim() : undefined,
      minGrade: Math.max(3, Math.min(6, params.grade)),
    }));
}

export async function getExtraAiExplanation(params: {
  apiKey: string;
  child: ChildProfile;
  question: Question;
}): Promise<string> {
  const genderNote = params.child.gender === 'male' ? 'פנה אליו בלשון זכר בלבד' : 'פני אליה בלשון נקבה בלבד';
  const prompt = `אתה מורה פרטי חם, סבלני ואמפטי בבית ספר ממ״ד תורני.
הסבר ל${params.child.name} (${gradeLabel(params.child.grade)}, ${genderNote}) בשפה פשוטה, מעודדת וקצרה (3–4 שורות בלבד עם דוגמה מהחיים) איך לפתור את השאלה הבאה:
שאלה: ${params.question.promptHe} ${params.question.stimulus || ''}
תשובה נכונה: ${params.question.correctAnswer}
אל תשתמש בסימוני Markdown מורכבים או בלוכסני מגדר.`;

  return callGemini(params.apiKey, prompt, false);
}
