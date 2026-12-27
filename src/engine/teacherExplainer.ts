import type { ChildProfile, CurriculumTopic, Question } from '../types';
import { g, resolveGenderedHebrew, stripNikud } from '../utils/hebrew';

export interface AlternativeExplanation {
  id: string;
  badge: string;
  title: string;
  body: string;
  miniExample?: string;
  miniExampleLabel?: string;
}

const UNIT_SUFFIX_RE =
  /\s*(?:°|%|מעלות|ס״מ|ס"מ|סמ״ר|סמ"ר|סמ״ק|סמ"ק|מ״ר|מ"ר|ק״מ|ק"מ|ק״ג|ק"ג|ש״ח|ש"ח|מ״ל|מ"ל|ליטר|גרם|דקות|שעות|מטר)$/i;

const NON_SPOILER_GIVEN_SUBJECT_RE =
  /(?:^|[\s,.:;!?()\-–—])(?:המכנה(?:\s+המשותף)?|מכנה(?:\s+משותף)?|הבסיס|המעריך|הגוף|הנושא)\s+$/;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractComparableAnswers(rawAnswer: string): string[] {
  const base = stripNikud(rawAnswer || '').trim();
  if (!base) return [];
  const noEmoji = base
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  const noUnits = noEmoji.replace(UNIT_SUFFIX_RE, '').trim();

  const out = new Set<string>();
  if (noEmoji) out.add(noEmoji);
  if (noUnits) out.add(noUnits);
  if (out.size === 0) out.add(base);
  return [...out];
}

function isChoiceOptionContext(text: string, matchStart: number, matchEnd: number, isNumeric: boolean): boolean {
  const before = text.slice(Math.max(0, matchStart - 24), matchStart);
  const after = text.slice(matchEnd, Math.min(text.length, matchEnd + 24));
  const sepRight = isNumeric
    ? /^(?:[)"״']*\s*(?:או|or|\|)\s*[("״']*[a-zA-Z\u0590-\u05FF\d])/i
    : /^(?:[)"״']*\s*(?:או|or|\/|\|)\s*[("״']*[a-zA-Z\u0590-\u05FF\d])/i;
  const sepLeft = isNumeric
    ? /(?:[a-zA-Z\u0590-\u05FF\d][)"״']*\s*(?:או|or|\|)\s*[("״']*)$/i
    : /(?:[a-zA-Z\u0590-\u05FF\d][)"״']*\s*(?:או|or|\/|\|)\s*[("״']*)$/i;
  return sepRight.test(after) || sepLeft.test(before);
}

const EXAMPLE_MARKER_RE = /(?:למשל|לדוגמה|דוגמה\s*:)/;
const SOLVED_INTERMEDIATE_EXPR_RE =
  /(\d+(?:[.,]\d+)?(?:\s*[+\-−×÷*/]\s*\d+(?:[.,]\d+)?)+)\s*=\s*([-−]?\d+(?:[.,]\d+)?)/g;
const DISCOUNT_REVEAL_RE = /ההנחה\s+היא\s+\d+(?:[.,]\d+)?(?:\s*₪|\s*ש״ח|\s*ש"ח)?/g;

/**
 * Ensures Hint 1 & Hint 2 ALWAYS guide the child's thinking WITHOUT ever spoiling the final answer
 * or leaking transparent intermediate calculations for the current exercise!
 */
export function sanitizeHintNoSpoiler(
  hint: string,
  correctAnswer: string,
  child: ChildProfile
): string {
  const clean = resolveGenderedHebrew(hint || '', child).trim();
  const ans = (correctAnswer || '').trim();
  const safeGeneric = g(
    child,
    'קרא שוב את השאלה לאט, סמן את הנתונים החשובים ובדוק באיזו פעולה או כלל צריך להשתמש!',
    'קראי שוב את השאלה לאט, סמני את הנתונים החשובים ובדקי באיזו פעולה או כלל צריך להשתמש!'
  );
  if (!clean) return safeGeneric;
  if (!ans) return clean;

  const cleanNoNikud = stripNikud(clean);
  const candidates = extractComparableAnswers(ans);
  if (candidates.length === 0) return clean;

  let working = clean;

  for (const cand of candidates) {
    const escaped = escapeRegex(cand);
    const isNumericLike = /^[-−]?[\d,./]+$/.test(cand);
    const isIntegerLike = /^-?\d+$/.test(cand);
    const isHebrewCand = /^[\u0590-\u05FF]/.test(cand);
    const directPrefixRe = isHebrewCand && cand.length >= 2 ? '(?:[הבלמוכש]-?)?' : '';

    // 0. Catch narrow range-sandwich spoilers around an integer answer (e.g. "בין 4 ל-6" when answer is 5)
    if (isIntegerLike) {
      const n = Number(cand);
      if (Number.isFinite(n)) {
        const sandwichRe = new RegExp(
          `בין\\s+(?:${escapeRegex(String(n - 1))}\\s+ל-?\\s*${escapeRegex(String(n + 1))}|${escapeRegex(String(n + 1))}\\s+ל-?\\s*${escapeRegex(String(n - 1))})(?!\\d)`,
          'i'
        );
        if (sandwichRe.test(cleanNoNikud)) {
          return safeGeneric;
        }
      }
    }

    // 1. Direct equation/reveal patterns (e.g. `= 10.`, `שווה 10`, `בא 6`, `הוא 5.`, `→ cape.`, `: יָד`)
    // Uses `(?!\.\d)(?!\/\d)` so answers before a period are caught without matching inside decimals or fractions.
    const directRevealRe = new RegExp(
      `(=|→|:|שווה\\s+ל-?|שווה|בא|הוא|היא|נבחר|שמים)\\s*["״']?(${directPrefixRe}${escaped})(?![\\da-zA-Z\\u0590-\\u05FF])(?!\\.\\d)(?!\\/\\d)`,
      'gi'
    );

    for (const m of cleanNoNikud.matchAll(directRevealRe)) {
      const trigger = m[1];
      const matchedAns = m[2];
      const matchStart = m.index ?? 0;

      // Require a real word boundary before Hebrew trigger words (avoid matching "בא" inside "הבא" / "אבא")
      if (/^[\u0590-\u05FF]/.test(trigger) && matchStart > 0 && /[a-zA-Z\u0590-\u05FF]/.test(cleanNoNikud[matchStart - 1])) {
        continue;
      }

      // Preserve legitimate structural/given descriptions like "המכנה הוא 3"
      if ((trigger === 'הוא' || trigger === 'היא') && NON_SPOILER_GIVEN_SUBJECT_RE.test(cleanNoNikud.slice(0, matchStart))) {
        continue;
      }

      const ansOffsetInMatch = m[0].lastIndexOf(matchedAns);
      const ansStart = matchStart + ansOffsetInMatch;
      const ansEnd = ansStart + matchedAns.length;
      if (isChoiceOptionContext(cleanNoNikud, ansStart, ansEnd, isNumericLike)) {
        continue;
      }

      if (isNumericLike) {
        const eqOnly = new RegExp(`=\\s*${escaped}(?!\\d)(?!\\.\\d)(?!\\/\\d)`, 'i');
        if (eqOnly.test(working)) {
          return working.replace(eqOnly, `= ? (${g(child, 'נסה לחשב את השלב הזה!', 'נסי לחשב את השלב הזה!')})`);
        }
      }
      return safeGeneric;
    }

    // 2. Quoted or standalone non-numeric answer leaks (length >= 2), with basic Hebrew prefixes (length >= 3)
    // Preserves valid multi-option choice hints like "(is) או (are)" or "am/is/are".
    if (cand.length >= 2 && !/^\d+$/.test(cand)) {
      const standalonePrefixRe = isHebrewCand && cand.length >= 3 ? '(?:[הבלמוכש]-?)?' : '';
      const wordSpoilerRe = new RegExp(
        `(^|[\\s"״'(])(${standalonePrefixRe}${escaped})(?=[\\s"״'.,!?)]|$)`,
        'gi'
      );
      for (const m of cleanNoNikud.matchAll(wordSpoilerRe)) {
        const leading = m[1] || '';
        const matchedAns = m[2];
        const ansStart = (m.index ?? 0) + leading.length;
        const ansEnd = ansStart + matchedAns.length;
        if (isChoiceOptionContext(cleanNoNikud, ansStart, ansEnd, false)) {
          continue;
        }
        return g(
          child,
          'חפש רמז ישיר בשאלה או במשפט — נסה לפסול תשובות שברור שאינן מתאימות!',
          'חפשי רמז ישיר בשאלה או במשפט — נסי לפסול תשובות שברור שאינן מתאימות!'
        );
      }
    }
  }

  // 3. Mask transparent intermediate solved formulas in non-example hints (preserving analogous "למשל:" examples)
  if (!EXAMPLE_MARKER_RE.test(cleanNoNikud)) {
    working = working.replace(
      DISCOUNT_REVEAL_RE,
      g(child, 'חשוב קודם כמה שקלים שווה ההנחה', 'חשבי קודם כמה שקלים שווה ההנחה')
    );
    working = working.replace(SOLVED_INTERMEDIATE_EXPR_RE, '$1 = ?');
  }

  return working;
}

/**
 * Warm, everyday story intro for Guided Lesson Mode ("מצב למידה חדשה") explaining
 * WHY this topic matters and how it connects to real life!
 */
export function getLessonStoryIntro(topic: CurriculumTopic, child: ChildProfile): string {
  const you = g(child, 'תראה', 'תראי');
  const ready = g(child, 'מוכן', 'מוכנה');
  const architect = g(child, 'אדריכל אמיתי', 'אדריכלית אמיתית');
  const detective = g(child, 'בלש חכם', 'בלשית חכמה');
  const detectiveShort = g(child, 'בלש', 'בלשית');

  if (topic.subject === 'geometry') {
    const geoMap: Record<string, string> = {
      'geo-shapes-3': `בכל מקום סביבנו יש צורות: חלונות, תמרורים, אריחי רצפה ועלים! בשיעור הזה ${you} איך לזהות מצולעים, ישרים מקבילים ומאונכים, וצירי סימטריה כמו ${architect}.`,
      'geo-angles-4': `כשפותחים דלת, מסובבים מחוגי שעון או פותחים ספר — נוצרת זווית! בשיעור הזה נלמד לזהות בקלות כל זווית (חדה, ישרה, קהה ושטוחה) ולחשב זוויות חסרות בלי להתבלבל.`,
      'geo-rect-area-4': `איך יודעים כמה שטיח צריך לרצפת הסוכה (שטח) וכמה שרשרת קישוטים צריך סביב הדפנות (היקף)? בשיעור הזה ${you} את ההבדל הפשוט והברור בין היקף לשטח!`,
      'geo-triangles-5': `המשולש הוא הצורה הכי חזקה בעולם — לכן בונים ממנו גשרים וגגות! נגלה יחד את סוד ה-180° שלו ואיך מוצאים שטח משולש בשני צעדים פשוטים.`,
      'geo-quads-5': `מלבן, ריבוע, מעוין, מקבילית וטרפז הם כולם בני דודים מאותה משפחה! נכיר את הסימן המזהה של כל אחד ואיך מחשבים שטח מקבילית בלי ליפול בפח.`,
      'geo-units-5': `כשמכינים עוגה (גרם וק"ג), מודדים גובה (ס"מ ומטר) או מתכננים טיול (דקות ושעות) — ממירים יחידות מידה. ${ready} לגלות את הטריק של האפסים וה-60 דקות?`,
      'geo-circle-6': `למעגל אין אף פינה, ובכל זאת יש לו נוסחת קסם עם המספר פאי (π ≈ 3.14)! נלמד מה ההבדל בין רדיוס לקוטר ואיך מחשבים היקף ושטח עיגול בקלות.`,
      'geo-solids-6': `קופסאות מתנה, אקווריום וחדר בבית הם גופים תלת-ממדיים עם אורך, רוחב וגובה. בשיעור הזה נלמד איך לחשב כמה מקום יש בפנים (נפח)!`,
    };
    return (
      geoMap[topic.id] ||
      `גאומטריה היא השפה של הצורות והמרחב סביבנו! נלמד יחד את "${topic.title}" צעד אחר צעד, בצורה ברורה וחוויתית.`
    );
  }

  if (topic.subject === 'english') {
    const enByStrand: Record<string, string> = {
      vocabulary: `מילים חדשות באנגלית הן כמו מפתחות שפותחים סיפורים, שלטים ושיחות בכל העולם! נשמע כל מילה לאט וברור ונזכור אותה בקלות.`,
      grammar: `דקדוק באנגלית הוא כמו חוקי משחק פשוטים: ברגע שמבינים את התבנית הקבועה, כל משפט נהיה קל וטבעי!`,
      reading: `בקריאת קטע באנגלית לא צריך להבין כל מילה ומילה — מספיק לדעת לחפש מילות מפתח כמו ${detective}!`,
      skills: `כאן מתאמנים על הקשבה, איות והרכבת משפטים באנגלית — בדיוק כמו שמדברים באמת!`,
    };
    return enByStrand[topic.strand] || `נלמד יחד את "${topic.title}" באנגלית בצורה רגועה, ברורה ועם הקראה קולית!`;
  }

  if (topic.subject === 'hebrew') {
    return `איזה כיף! נלמד יחד אותיות, צלילים ומילים שמחות — לאט, בקול נעים ועם תמונות צבעוניות!`;
  }

  // Math (חשבון)
  const mathByStrand: Record<string, string> = {
    numbers: `פעולות החשבון הן ארגז הכלים של כל יום — מקניות במכולת ועד חידות מתמטיקה! נפרק כל תרגיל לחלקים קטנים ונוחים, תמיד משמאל לימין.`,
    fractions: `שברים, עשרוניים ואחוזים הם פשוט שלוש דרכים שונות לתאר "חלק משלם" — כמו מגש פיצה, מטבעות שקלים או הנחה בחנות! ברגע שרואים את הקשר, הכול נהיה פשוט.`,
    reasoning: `בבעיה מילולית או בגרף, המספרים מספרים סיפור אמיתי! נלמד איך לקרוא את הסיפור כמו ${detectiveShort}, לזהות את הנתונים ולפתור שלב אחרי שלב.`,
  };
  return mathByStrand[topic.strand] || `${g(child, 'בוא נלמד', 'בואי נלמד')} יחד את "${topic.title}" שלב אחר שלב, כמו עם מורה פרטי סבלני!`;
}

interface AnalogyContent {
  body: string;
  miniExample?: string;
}

function buildTopicAnalogy(
  question: Question,
  topic: CurriculumTopic | undefined,
  child: ChildProfile
): AnalogyContent {
  const imagine = g(child, 'דמיין', 'דמייני');
  const remember = g(child, 'זכור', 'זכרי');
  const look = g(child, 'הסתכל', 'הסתכלי');
  const readSlow = g(child, 'קרא', 'קראי');
  const mark = g(child, 'סמן', 'סמני');
  const sub = question.subSkill || '';

  switch (question.topicId) {
    // ---- Kindergarten & Grade 1 Math (no scratch-paper/left-to-right text!) ----
    case 'math-count-0':
      return {
        body: 'נספור יחד לאט-לאט עם האצבע! בכל פעם שנוגעים בתמונה אחת, אומרים בקול את המספר הבא (1, 2, 3...) — המספר האחרון שאמרנו הוא הכמות!',
        miniExample: '🍎 🍎 🍎 ← 1, 2, 3 (יש 3 תפוחים!)',
      };
    case 'math-compare-0':
      return {
        body: 'נשווה בין שתי הקבוצות כמו משחק זוגות: סופרים כמה יש בכל צד ובודקים איפה יש יותר, איפה פחות, או האם הן שוות בדיוק!',
        miniExample: '5 גדול מ-3 (5 > 3)',
      };
    case 'math-add-0':
      return {
        body: 'בחיבור שמים שתי קבוצות ביחד! אפשר לספור את כל התמונות יחד או להתחיל מהמספר הגדול ולהוסיף עוד אצבעות.',
        miniExample: '3 + 2: מתחילים מ-3, מוסיפים 2 אצבעות ← 4, 5!',
      };
    case 'math-sub-0':
      return {
        body: 'בחיסור מתחילים מהכמות הגדולה ומורידים חלק — מקפלים אצבעות לפי מה שיורד וסופרים כמה אצבעות נשארו!',
        miniExample: '5 - 2: מתחילים מ-5, מורידים 2 ← נשארים 3!',
      };
    case 'math-shapes-0':
      return {
        body: 'נבדוק את הצורה כמו בלשים קטנים: עגולה בלי פינות = עיגול, 3 פינות = משולש, 4 צלעות שוות = ריבוע, 4 צלעות עם שתי ארוכות ושתי קצרות = מלבן!',
        miniExample: 'עיגול = 0 פינות | משולש = 3 | ריבוע/מלבן = 4',
      };

    // ---- Hebrew Kindergarten & Grade 1 (tailored by topicId & subSkill!) ----
    case 'heb-letters-0':
      if (sub === 'final-letter') {
        return {
          body: 'חמש אותיות משנות צורה כשהן מגיעות בסוף מילה — מַנְצְפַּ״ךְ (ם, ן, ץ, ף, ך)! הן מתארכות למטה או נסגרות כדי לסמן שסוף המילה הגיע.',
          miniExample: 'מ → ם (שָׁלוֹם) | נ → ן (גַּן) | צ → ץ (עֵץ)',
        };
      }
      return {
        body: 'מביטים טוב בצורת האות ומקשיבים לשם שלה בקול! כל אות מזכירה מילה מוכרת שאנחנו אוהבים, וכך קל לזהות אותה מיד.',
        miniExample: 'א ← אַרְיֵה | ב ← בַּיִת | ל ← לֵב',
      };
    case 'heb-phonemic-0':
      if (sub === 'end-sound') {
        return {
          body: 'אומרים את המילה לאט-לאט ומותחים את הסוף שלה! הצליל האחרון שנשאר באוזן הוא הצליל הסוגר של המילה.',
          miniExample: 'שֶׁמֶשׁ... שׁשׁשׁ ← נגמרת באות ש',
        };
      }
      if (sub === 'rhyme') {
        return {
          body: 'חרוזים הם מילים שנגמרות בדיוק באותו צליל בסוף! אומרים את שתי המילים בקול זו אחרי זו ובודקים אם הסוף שלהן מתחרז כמו שיר.',
          miniExample: 'רִמּוֹן ↔ בָּלוֹן | גַּן ↔ עָנָן',
        };
      }
      return {
        body: 'אומרים את המילה לאט ועוצרים מיד אחרי ההתחלה! הצליל הראשון שיוצא מהפה הוא הצליל הפותח של המילה.',
        miniExample: 'תָּמָר ← מתחילה בצליל ת׳',
      };
    case 'heb-nikud-a-0':
      return {
        body: 'קָמָץ וּפַתַח מתחת לאות פותחים את הפה גדול ואומרים צליל "אַה"! קוראים את האות יחד עם הניקוד שמתחתיה.',
        miniExample: 'אָ = אַה | בָּ = בָּא | שַׁ = שַׁא',
      };
    case 'heb-nikud-i-e-0':
      return {
        body: 'חִירִיק (נקודה אחת למטה) מחייך ואומר "אִי"! צֵירֵי (שתי נקודות) וסֶגּוֹל (שלוש נקודות) אומרים "אֵי"!',
        miniExample: 'בִּ = בִּי (חִירִיק) | בֵּ / בֶּ = בֵּי (צֵירֵי / סֶגּוֹל)',
      };
    case 'heb-nikud-o-u-0':
      return {
        body: 'חוֹלָם (נקודה למעלה או וֹ) מעגל את השפתיים ואומר "אוֹ"! שׁוּרוּק (וּ) וקֻבּוּץ אומרים "אוּ"!',
        miniExample: 'אוֹר (חוֹלָם = אוֹ) | תּוּת (שׁוּרוּק = אוּ)',
      };
    case 'heb-syllables-0':
      return {
        body: 'כדי לבנות מילה, קוראים כל הברה לאט מימין לשמאל, ואז מחברים אותן מהר יותר זו לזו עד ששומעים מילה מוכרת!',
        miniExample: 'שָׁ + לוֹם ← שָׁלוֹם | יֶ + לֶד ← יֶלֶד',
      };
    case 'heb-words-0':
      return {
        body: 'קוראים את המילה לאט מימין לשמאל, אות אחרי אות יחד עם הניקוד שלה, ואז מתאימים אותה לתמונה הנכונה!',
        miniExample: 'כֶּ + לֶב ← כֶּלֶב 🐶',
      };
    case 'heb-writing-0':
      return {
        body: 'מסתכלים על צורת האות ועוקבים לאט-לאט עם האצבע לאורך הקו המקווקו — מנקודת ההתחלה ועד הסוף בלי למהר!',
        miniExample: 'מתחילים בנקודת ההתחלה ועוקבים בזהירות לאורך הקו',
      };
    case 'heb-sentences-1':
      return {
        body: 'קוראים את המשפט לאט מילה אחרי מילה מימין לשמאל, חושבים מה הסיפור הקצר מספר, ובוחרים את ההשלמה ההגיונית ביותר!',
        miniExample: 'הַשֶּׁמֶשׁ זוֹרַחַת בַּשָּׁמַיִם ☀️',
      };

    // ---- Elementary & Grade 7 Math (explicitly mapped per topicId) ----
    case 'math-add-sub-2':
      return {
        body: `${imagine} מטבעות של שקלים ועשרות: מחברים או מחסרים קודם את האחדות, אחר כך את העשרות ואז את המאות! כשחסר בחיסור — פורטים עשרת אחת ל-10 אחדות.`,
        miniExample: '47 + 25 = (40 + 20) + (7 + 5) = 60 + 12 = 72',
      };
    case 'math-mul-div-3':
      return {
        body: `${imagine} שורות שוות של קוביות: כפל הוא חיבור חוזר מהיר, וחילוק הוא השאלה ההפוכה — "איזה מספר כפול המחלק נותן את המספר הגדול?"`,
        miniExample: '6 × 4 = 24  ↔  24 ÷ 4 = 6',
      };
    case 'math-place-value-3':
    case 'math-place-value-4':
      return {
        body: 'כל ספרה במספר יושבת ב"בית" משלה (אחדות, עשרות, מאות, אלפים) — הערך שלה תלוי במיקום! ובעיגול בודקים את הספרה שמימין: 5 ומעלה עולים, 4 ומטה נשארים.',
        miniExample: 'ב-3,450 הספרה 4 יושבת בבית המאות ← ערכה 400',
      };
    case 'math-vertical-ops-4':
      return {
        body: 'בכפל מספרים גדולים מפרקים לעשרות ואחדות (פילוג), ובחילוק עם שארית בודקים כמה קבוצות שלמות נכנסות וכמה נשאר בצד — השארית תמיד קטנה מהמחלק!',
        miniExample: '24 × 13 = 24 × 10 + 24 × 3 = 240 + 72 = 312',
      };
    case 'math-order-ops-4':
      return {
        body: `${imagine} תור של אח"מים (VIP)! לסוגריים ( ) יש כרטיס VIP ראשון — תמיד פותרים אותם לפני כולם. אחריהם נכנסים הכפל והחילוק (× ÷), ורק בסוף החיבור והחיסור (+ -)!`,
        miniExample: '2 + 3 × 4 = 2 + 12 = 14',
      };
    case 'math-divisibility-5':
      return {
        body: 'במקום לחלק מספר ענק, יש "סימני זיהוי מהירים": זוגי מתחלק ב-2; סכום הספרות מתחלק ב-3 → כל המספר מתחלק ב-3; נגמר ב-0 או 5 → מתחלק ב-5! ומספר ראשוני מתחלק רק ב-1 ובעצמו.',
        miniExample: '123 → 1 + 2 + 3 = 6 (מתחלק ב-3 ✓)',
      };
    case 'math-powers-6':
      if (sub === 'sqrt') {
        return {
          body: 'שורש ריבועי (√) הוא הפעולה ההפוכה לחזקה שנייה (בריבוע): שואלים "איזה מספר כפול עצמו נותן את המספר שמתחת לשורש?"',
          miniExample: '√36 = 6 כי 6 × 6 = 36',
        };
      }
      return {
        body: 'חזקה היא קיצור חכם לכפל חוזר של אותו מספר בעצמו — ממש לא כפל רגיל! המספר הקטן למעלה אומר כמה פעמים כופלים את הבסיס בעצמו, ובסדר פעולות חזקה קודמת לכפל וחיבור.',
        miniExample: '2³ = 2 × 2 × 2 = 8',
      };
    case 'math-frac-basic-3':
    case 'math-frac-intro-4':
      return {
        body: `${imagine} מגש פיצה שחתוך לפרוסות שוות! המספר למטה (המכנה) אומר לכמה פרוסות שוות חתכו את השלם, והמספר למעלה (המונה) אומר כמה פרוסות לקחנו. בהרחבה ובצמצום עושים אותה פעולה על המונה ועל המכנה!`,
        miniExample: '1/2 = 2/4 = 3/6 (אותה כמות בדיוק!)',
      };
    case 'math-frac-addsub-5':
      return {
        body: `${imagine} שני מגשי פיצה: אי אפשר לחבר או לחסר פרוסות בגודל שונה לפני שחותכים אותן לאותו גודל (מכנה משותף)! כשהמכנים שווים — מחברים או מחסרים רק את המונים והמכנה נשאר אותו דבר.`,
        miniExample: '1/2 + 1/4 = 2/4 + 1/4 = 3/4',
      };
    case 'math-frac-muldiv-6':
      if (sub === 'div') {
        return {
          body: 'בחילוק שברים אין צורך במכנה משותף! משתמשים בכלל הזהב "כופלים בהופכי": השבר הראשון נשאר כמו שהוא, הופכים את ÷ ל-×, והופכים את השבר השני (מונה למטה ומכנה למעלה)!',
          miniExample: '2/3 ÷ 4/5 = 2/3 × 5/4 = 10/12 = 5/6',
        };
      }
      return {
        body: 'בכפל שברים אין צורך במכנה משותף! פשוט כופלים מונה במונה (למעלה × למעלה) ומכנה במכנה (למטה × למטה) — ובסוף מצמצמים אם אפשר!',
        miniExample: '2/3 × 4/5 = (2 × 4) / (3 × 5) = 8/15',
      };
    case 'math-decimals-5':
      return {
        body: `${imagine} כסף — שקלים ואגורות! הנקודה העשרונית מפרידה בין השלמים (משמאל) לבין העשיריות והמאיות (מימין). בהשוואה, בחיבור ובחיסור מיישרים תמיד נקודה מתחת לנקודה!`,
        miniExample: '1.4 + 0.35 = 1.40 + 0.35 = 1.75',
      };
    case 'math-dec-muldiv-6':
      return {
        body: `${imagine} שקלים ואגורות: כשכופלים מספר עשרוני ב-10 או 100 הנקודה קופצת ימינה (המספר גדל), וכשמחלקים היא קופצת שמאלה! בכפל שני עשרוניים כופלים רגיל וסופרים כמה ספרות יש אחרי הנקודה.`,
        miniExample: '2.5 × 10 = 25  |  0.3 × 0.4 = 0.12',
      };
    case 'math-percent-6':
      return {
        body: 'אחוז (%) פירושו פשוט "מתוך 100"! הדרך הכי קלה לחשב בראש היא למצוא קודם 10% (מחלקים ב-10), 50% (חצי) או 25% (רבע) — ובהנחה מורידים את סכום ההנחה מהמחיר המקורי.',
        miniExample: '10% מ-80 = 8  |  20% מ-80 = 16',
      };
    case 'math-ratio-6':
      return {
        body: 'יחס הוא כמו מתכון לעוגה: אם היחס הוא 2:3, סך הכול יש 2 + 3 = 5 חלקים שווים! מוצאים כמה שווה חלק אחד ואז כופלים במספר החלקים המבוקש.',
        miniExample: 'יחס 2:3 מתוך 25 → חלק אחד = 5 → 10 ו-15',
      };
    case 'math-word-4':
      return {
        body: `${readSlow} את הסיפור לאט ו${mark} מה נתון ומה שואלים בסוף! בבעיה דו-שלבית פותרים קודם שלב ביניים אחד, ורק אחר כך משתמשים בתוצאה שלו לשלב השני.`,
        miniExample: 'שלב 1: מוצאים סכום/כמות ביניים ← שלב 2: עונים על השאלה',
      };
    case 'math-stats-5':
      return {
        body: 'ממוצע הוא כמו לאסוף את כל המספרים לקופה משותפת אחת (חיבור), ואז לחלק אותם שווה בשווה בין כולם (חילוק במספר הפריטים)!',
        miniExample: 'ממוצע של 4, 6, 8: (4 + 6 + 8) ÷ 3 = 18 ÷ 3 = 6',
      };
    case 'math-word-6':
      return {
        body: 'בבעיית תנועה זוכרים: דרך = מהירות × זמן! ובבעיות שברים או אחוזים מחשבים קודם את החלק מתוך הכמות הכוללת לפני שמחשבים כמה נשאר.',
        miniExample: 'מהירות 60 קמ״ש × 2 שעות = 120 ק״מ',
      };
    case 'math-enrich-7':
      if (sub === 'negatives') {
        return {
          body: `${imagine} מדחום או מעלית עם קומות מתחת לקרקע: מספר שלילי נמצא משמאל ל-0 על ציר המספרים! חיבור מזיז ימינה (עולה), וחיסור מזיז שמאלה (יורד).`,
          miniExample: '-3 + 5 = +2  |  2 - 6 = -4',
        };
      }
      return {
        body: 'משוואה היא כמו מאזניים: מה שעושים בצד אחד חייבים לעשות גם בצד השני כדי לבודד את x! קודם מבטלים חיבור/חיסור, ואז מחלקים במקדם של x.',
        miniExample: '2x + 4 = 10 → 2x = 6 → x = 3',
      };
    case 'math-integers-7':
      return {
        body: `${imagine} מעלית או מדחום: 0 הוא קומת הקרקע, מספרים חיוביים (+) מעל האפס ושליליים (-) מתחת לאפס! כשמוסיפים חיובי זזים ימינה על הציר, וכשמחסרים זזים שמאלה.`,
        miniExample: '-4 + 6 = 2  |  -2 - 3 = -5',
      };
    case 'math-algebra-expr-7':
      return {
        body: 'האות x היא קופסה שמחכה למספר! בהצבה מחליפים כל x במספר שנתנו (וזוכרים ש-3x פירושו 3 × x), ובכינוס איברים דומים מחברים רק x עם x ומספרים עם מספרים.',
        miniExample: 'אם x = 4: 3x + 2 = 3 × 4 + 2 = 14',
      };
    case 'math-equations-7':
      return {
        body: 'משוואה היא כמו מאזניים מאוזנים! כדי לגלות כמה שווה x, מבטלים פעולה-פעולה בשני האגפים יחד: קודם חיבור/חיסור (פעולה הפוכה), ואז חילוק במקדם של x.',
        miniExample: '3x - 5 = 10 → 3x = 15 → x = 5',
      };
    case 'math-coords-7':
      return {
        body: 'קואורדינטות (x, y) הן כתובת על מפת אוצר שמתחילה ב-(0, 0): המספר הראשון (x) זז אופקית — ימינה (+) או שמאלה (-); המספר השני (y) זז אנכית — למעלה (+) או למטה (-)!',
        miniExample: 'הנקודה (3, 2): 3 ימינה ואז 2 למעלה',
      };

    // ---- Geometry (explicitly mapped per topicId) ----
    case 'geo-shapes-3':
      return {
        body: 'ישרים מקבילים הם כמו פסי רכבת שלעולם לא נפגשים; מאונכים יוצרים פינה ישרה של 90° כמו קיר ורצפה; וציר סימטריה הוא קו קיפול שבו שני החצאים חופפים בדיוק כמו כנפי פרפר!',
        miniExample: 'ריבוע = 4 צירי סימטריה | מלבן = 2 צירי סימטריה',
      };
    case 'geo-perimeter-3':
      return {
        body: `${imagine} גדר שמקיפה חצר שלמה! היקף של מצולע הוא תמיד סכום אורכי כל הצלעות החיצוניות שלו — מחברים את כולן יחד.`,
        miniExample: 'משולש עם צלעות 4, 5, 6 ס״מ → היקף = 4 + 5 + 6 = 15 ס״מ',
      };
    case 'geo-angles-4':
      return {
        body: `${look} על פינת המחברת — זו זווית ישרה של 90°! חדה קטנה מ-90°, קהה בין 90° ל-180°, ושתי זוויות צמודות על קו ישר משלימות תמיד ל-180°.`,
        miniExample: 'צמודות על קו ישר: אם אחת 70° → השנייה 180° - 70° = 110°',
      };
    case 'geo-rect-area-4':
      return {
        body: `${imagine} גינה מלבנית: היקף זה הגדר שמקיפה אותה מסביב (מחברים את כל 4 הצלעות), ואילו שטח זה הדשא שממלא את כל הבפנים (כופלים אורך × רוחב)!`,
        miniExample: 'מלבן 5 על 3: שטח = 5 × 3 = 15 סמ״ר | היקף = 5 + 3 + 5 + 3 = 16 ס״מ',
      };
    case 'geo-triangles-5':
      if (sub === 'area') {
        return {
          body: 'כל משולש הוא בדיוק חצי ממלבן או מקבילית! לכן מחשבים (בסיס × גובה) ואז מחלקים ב-2.',
          miniExample: 'בסיס 8, גובה 5 → שטח = (8 × 5) ÷ 2 = 20 סמ״ר',
        };
      }
      return {
        body: 'בכל משולש בעולם סכום שלוש הזוויות הוא תמיד 180°! במשולש שווה-שוקיים שתי השוקיים שוות, ובמשולש שווה-צלעות כל 3 הצלעות שוות.',
        miniExample: '60° + 70° = 130° → הזווית השלישית: 180° - 130° = 50°',
      };
    case 'geo-quads-5':
      return {
        body: 'מקבילית היא מלבן שקצת נטה הצידה — לכן השטח שלה הוא בסיס × גובה מאונך (לא הצלע האלכסונית!). במעוין כל 4 הצלעות שוות, ובכל מרובע סכום 4 הזוויות הוא תמיד 360°.',
        miniExample: 'בסיס 6, גובה 4 → שטח מקבילית = 6 × 4 = 24',
      };
    case 'geo-units-5':
      return {
        body: 'כשעוברים מיחידה גדולה לקטנה (למשל מטר לס״מ, ק״ג לגרם או שעות לדקות) מקבלים הרבה יותר יחידות קטנות → לכן כופלים! כשעוברים מקטנה לגדולה → מחלקים!',
        miniExample: '2 מטר = 2 × 100 = 200 ס״מ | 2 שעות = 2 × 60 = 120 דקות',
      };
    case 'geo-circle-6':
      return {
        body: `${imagine} גלגל אופניים: הרדיוס (r) הוא חישור אחד מהמרכז לשפה, והקוטר (d) חוצה מצד לצד (פי 2 מהרדיוס). היקף המעגל = קוטר × 3.14; שטח העיגול = r × r × 3.14!`,
        miniExample: 'r = 5 → d = 10 → היקף = 10 × 3.14 = 31.4',
      };
    case 'geo-solids-6':
      return {
        body: `${imagine} קופסה שממלאים בקוביות קטנות של 1 ס״מ: קודם מכסים את הקומה הראשונה (אורך × רוחב), ואז כופלים במספר הקומות (הגובה)!`,
        miniExample: '4 × 3 × 2 = 12 × 2 = 24 סמ״ק',
      };
    case 'geo-angles-parallel-7':
      return {
        body: 'זוויות צמודות על קו ישר משלימות ל-180°; זוויות קודקודיות (מול זו בצורת X) תמיד שוות; ובין ישרים מקבילים זוויות מתאימות ומתחלפות שוות זו לזו!',
        miniExample: 'קודקודית ל-55° = 55° | צמודה ל-55° = 180° - 55° = 125°',
      };
    case 'geo-polygons-area-7':
      return {
        body: 'בטרפז מחברים קודם את שני הבסיסים המקבילים, כופלים בגובה ומחלקים ב-2! ובצורה מורכבת חותכים אותה בראש לשתי צורות פשוטות (מלבן או משולש) ומחברים שטחים.',
        miniExample: 'שטח טרפז = ((בסיס 1 + בסיס 2) × גובה) ÷ 2',
      };

    // ---- English: Phonics, Vocabulary, Reading, Listening, Spelling, Speaking (NO grammar tenses!) ----
    case 'eng-phonics-3':
      return {
        body: `באנגלית יש צירופי אותיות שיוצרים יחד צליל קבוע: sh = שׁ, ch = צ׳, th = ת׳/ד׳, ph = פֿ! ו-Magic e בסוף מילה הופכת את התנועה שלפניה לארוכה. ${remember} להקשיב עם כפתור השמע 🔊!`,
        miniExample: 'sh → ship | ch → chair | cap → cape',
      };
    case 'eng-basics-3':
      return {
        body: `כדי לזכור מילים ראשונות באנגלית, מקשיבים למילה בקול 🔊 ומדמיינים את הצבע או החפץ! ובמשפטים פשוטים זוכרים: I am ("אני"), This is ("זה").`,
        miniExample: 'I am happy. | This is a red ball.',
      };
    case 'eng-vocab-4':
    case 'eng-vocab-5':
    case 'eng-vocab-6':
      return {
        body: `הדרך הכי קלה לזכור מילים באנגלית היא להקשיב להן לאט עם כפתור הצב 🐢, לדמיין תמונה או מצב מהחיים, ולפסול תשובות שכבר יודעים את פירושן!`,
        miniExample: topic?.summary?.rules?.[0]?.example || 'מקשיבים למילה ← מדמיינים תמונה ← בוחרים את הפירוש המתאים',
      };
    case 'eng-vocab-7':
      return {
        body: 'במילים נרדפות (Synonyms) מחפשים מילה בעלת משמעות דומה, ובהפכים (Antonyms) מחפשים את ההיפך הגמור! נסו להכניס כל מילה למשפט קצר כדי להרגיש את המשמעות שלה.',
        miniExample: 'big ↔ small (הפכים) | happy = glad (נרדפות)',
      };
    case 'eng-reading-4':
    case 'eng-reading-5':
    case 'eng-reading-6':
    case 'eng-reading-7':
      return {
        body: 'בהבנת הנקרא לא צריך להבין כל מילה בסיפור! בוחרים מהשאלה מילת מפתח אחת (שם, מקום, מספר או מילה בולטת), וסורקים את הקטע כדי למצוא בדיוק את המשפט שבו היא מופיעה.',
        miniExample: 'מילת מפתח בשאלה ← מוצאים אותה בקטע ← קוראים את המשפט שלה לאט',
      };
    case 'eng-listening-4':
      return {
        body: 'בהבנת הנשמע כדאי להקשיב פעמיים: פעם אחת רגיל ופעם שנייה לאט עם כפתור הצב 🐢! מתרכזים בצליל הפותח ובמילה המרכזית ששמענו ופוסלים תשובות שלא נשמעות דומה.',
        miniExample: 'לוחצים על 🐢 לאט וברור ← מתאימים את הצליל לתרגום הנכון',
      };
    case 'eng-spelling-4':
      return {
        body: 'בבניית משפט באנגלית שומרים על הסדר הטבעי: קודם מי (הגוף), אחר כך הפעולה, ובסוף המקום או הזמן! ובאיות — מקשיבים לצליל של כל חלק במילה לפני שבוחרים אותיות.',
        miniExample: 'מי (Subject) → פעולה (Verb) → המשך המשפט',
      };
    case 'eng-speaking-4':
      return {
        body: 'בתרגול דיבור הכי עוזר להקשיב קודם למשפט עם כפתור הצב 🐢, לחזור עליו בלחש מילה-מילה, ואז לומר אותו בקול ברור ורגוע אל המיקרופון!',
        miniExample: 'מקשיבים ל-🐢 ← חוזרים לאט ← אומרים בקול ברור',
      };

    // ---- English Grammar (tailored to each grammar topic!) ----
    case 'eng-be-pronouns-4':
      return {
        body: 'פועל To Be ("להיות") משתנה לפי הגוף: I הולך רק עם am; יחיד (He / She / It) הולך עם is; ורבים (You / We / They) הולכים עם are!',
        miniExample: 'I am | He / She / It is | You / We / They are',
      };
    case 'eng-have-can-4':
      return {
        body: 'עם He / She / It (יחיד) אומרים has, ועם כל השאר אומרים have! אחרי can הפועל נשאר תמיד נקי (V1), ו-There is משמש ליחיד לעומת There are לרבים.',
        miniExample: 'She has a book | They have books | He can swim',
      };
    case 'eng-pres-simple-5':
      return {
        body: 'Present Simple מתאר הרגלים ושגרה (every day, always). הכלל המרכזי: רק עם He / She / It מוסיפים s לפועל — ובשלילה/שאלה עם does הפועל חוזר נקי ל-V1 (הפועל הבסיסי)!',
        miniExample: 'I play every day. | She plays every day. | Does she play?',
      };
    case 'eng-pres-prog-5':
      return {
        body: 'Present Progressive מתאר מה שקורה ממש עכשיו (now, right now, Look!). הוא בנוי תמיד משני חלקים יחד: פועל עזר (am / is / are) + פועל בסיסי עם סיומת ing!',
        miniExample: 'I am reading | She is playing | They are running',
      };
    case 'eng-past-simple-6':
      return {
        body: 'Past Simple מתאר משהו שכבר קרה והסתיים (yesterday, last week). לפועל רגיל מוסיפים ed, ולחריגים יש צורת עבר מיוחדת (V2 כמו go → went). בשאלות ובשלילה עם did חוזרים ל-V1 (פועל בסיסי)!',
        miniExample: 'walk → walked | go → went | Did you go?',
      };
    case 'eng-future-comp-6':
      return {
        body: 'בעתיד משתמשים ב-will + פועל בסיסי (V1) או am/is/are going to + V1. ובהשוואת תארים: שניים = er + than (או more ... than), הכי בעולם = the + est (או the most)!',
        miniExample: 'will go | taller than | the tallest',
      };
    case 'eng-past-prog-7':
      return {
        body: 'Past Progressive (was / were + פועל עם ing) מתאר פעולה ממושכת שהייתה באמצע לקרות בעבר (לעיתים אחרי While), ו-Past Simple מתאר את הפעולה הקצרה שקטעה אותה (לעיתים אחרי When)!',
        miniExample: 'While I was reading, the phone rang.',
      };
    case 'eng-modals-cond-7':
      return {
        body: 'אחרי Modals (should / must / can / have to) הפועל נשאר תמיד נקי בצורת הבסיס (V1)! ובתנאי ראשון: מיד אחרי If כותבים Present Simple (לעולם לא will!), ובחלק התוצאה כותבים will + V1.',
        miniExample: 'He should study. | If it rains, we will stay inside.',
      };
    case 'eng-tenses-7':
      return {
        body: 'בשילוב זמנים בודקים קודם את מילת הרמז במשפט: yesterday/ago = עבר (Past Simple), while + פעולה ממושכת בעבר = Past Progressive, ואחרי Modal (should/must/could) הפועל תמיד נקי (V1)!',
        miniExample: 'While she was reading, it rained. | You should check!',
      };

    default:
      if (question.grade <= 1) {
        return {
          body: 'נביט שוב בזהירות בתמונות או במילים, נאמר בקול מה רואים, ונבדוק לאט איזו תשובה הכי מתאימה!',
          miniExample: topic?.summary?.rules?.[0]?.example || undefined,
        };
      }
      return {
        body: `${g(child, 'בוא נפרק', 'בואי נפרק')} את השאלה לשני שלבים קטנים: קודם מזהים מה הנתונים שקיבלנו ומה בדיוק מבקשים למצוא, ואז מתקדמים צעד אחד בכל פעם!`,
        miniExample: topic?.summary?.rules?.[0]?.example || undefined,
      };
  }
}

/**
 * Generates 2 ADDITIONAL, progressively simpler & more intuitive explanations when the child
 * taps "🤔 לא הבנתי — הסבר לי בדרך אחרת!" (on top of the standard step-by-step explanation).
 */
export function getAlternativeExplanations(
  question: Question,
  topic: CurriculumTopic | undefined,
  child: ChildProfile
): AlternativeExplanation[] {
  const analogyTitle = g(
    child,
    'בוא נסביר את זה עם דוגמה מהחיים!',
    'בואי נסביר את זה עם דוגמה מהחיים!'
  );
  const miniExampleLabel = 'דוגמה קטנה ופשוטה להבנה:';
  const analogy = buildTopicAnalogy(question, topic, child);

  // --- LAYER 3: Ultra-Simple Golden Secret (2-sentence summary directly from topic) ---
  const goldenRule = topic?.summary?.tip || question.hints?.[0] || 'קוראים לאט, מפרקים לצעדים קטנים ובודקים בסוף!';
  const firstRuleBody = topic?.summary?.rules?.[0]
    ? resolveGenderedHebrew(`${topic.summary.rules[0].heading}: ${topic.summary.rules[0].body}`, child)
    : '';

  return [
    {
      id: 'analogy',
      badge: 'דרך הסבר 2 — דוגמה מהחיים 🌟',
      title: analogyTitle,
      body: analogy.body,
      miniExample: analogy.miniExample || undefined,
      miniExampleLabel,
    },
    {
      id: 'super-simple',
      badge: 'דרך הסבר 3 — הכי פשוט שיש! 💡',
      title: 'סוד המורה ב-2 משפטים קצרים:',
      body: [
        firstRuleBody,
        `✨ כלל הזהב לזכור: ${resolveGenderedHebrew(goldenRule, child)}`,
        `✅ בשאלה שלנו התשובה הנכונה היא ${question.correctAnswer} — ועכשיו אפשר לנסות שאלה דומה מיד כדי להרגיש כמה שזה קל!`,
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];
}
