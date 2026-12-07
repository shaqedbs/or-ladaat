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

/**
 * Ensures Hint 1 & Hint 2 ALWAYS guide the child's thinking WITHOUT ever spoiling the final answer!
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
  const ansNoNikud = stripNikud(ans).trim();
  if (!ansNoNikud) return clean;

  const escaped = ansNoNikud.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // 1. Direct equation/reveal patterns (even for 1-digit numbers or 2-letter answers like `= 7`, `שווה 10`, `בא 6`, `→ ate`, `: יָד`)
  const directRevealRe = new RegExp(
    `(?:=|שווה|בא|הוא|היא|נבחר|שמים|→|:)\\s*["״']?${escaped}(?![\\d.a-zA-Z\\u0590-\\u05FF])`,
    'i'
  );
  if (directRevealRe.test(cleanNoNikud)) {
    const eqOnly = new RegExp(`=\\s*${escaped}(?![\\d.])`, 'i');
    if (eqOnly.test(clean)) {
      return clean.replace(eqOnly, `= ? (${g(child, 'נסה לחשב את השלב הזה!', 'נסי לחשב את השלב הזה!')})`);
    }
    return safeGeneric;
  }

  // 2. Quoted or standalone non-numeric answer leaks (length >= 2)
  if (ansNoNikud.length >= 2 && !/^\d+$/.test(ansNoNikud)) {
    const wordSpoiler = new RegExp(`(^|[\\s"״'(])${escaped}(?=[\\s"״'.,!?)]|$)`, 'i');
    if (wordSpoiler.test(cleanNoNikud)) {
      return g(
        child,
        'חפש רמז ישיר בשאלה או במשפט — נסה לפסול תשובות שברור שאינן מתאימות!',
        'חפשי רמז ישיר בשאלה או במשפט — נסי לפסול תשובות שברור שאינן מתאימות!'
      );
    }
  }
  return clean;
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

/**
 * Generates 2 ADDITIONAL, progressively simpler & more intuitive explanations when the child
 * taps "🤔 לא הבנתי — הסבר לי בדרך אחרת!" (on top of the standard step-by-step explanation).
 */
export function getAlternativeExplanations(
  question: Question,
  topic: CurriculumTopic | undefined,
  child: ChildProfile
): AlternativeExplanation[] {
  const isMale = child.gender === 'male';
  const imagine = isMale ? 'דמיין' : 'דמייני';
  const remember = isMale ? 'זכור' : 'זכרי';
  const look = isMale ? 'הסתכל' : 'הסתכלי';

  // --- LAYER 2: Everyday Real-Life Analogy tailored to topic / strand ---
  let analogyTitle = 'בוא נסביר את זה עם דוגמה מהחיים!';
  let analogyBody = '';
  let miniExample = '';
  let miniExampleLabel = 'דוגמה קטנה ופשוטה להבנה:';

  if (!isMale) analogyTitle = 'בואי נסביר את זה עם דוגמה מהחיים!';

  if (question.topicId.includes('frac')) {
    analogyBody = `${imagine} מגש פיצה שחתוך לפרוסות שוות! המספר למטה (המכנה) אומר לכמה פרוסות חתכו את המגש, והמספר למעלה (המונה) אומר כמה פרוסות לקחנו. אי אפשר לחבר פרוסות בגודל שונה לפני שחותכים אותן לאותו גודל (מכנה משותף)!`;
    miniExample = '1/2 + 1/4 = 2/4 + 1/4 = 3/4';
  } else if (question.topicId.includes('dec')) {
    analogyBody = `${imagine} כסף — שקלים ואגורות! הנקודה העשרונית פשוט מפרידה בין השקלים השלמים (משמאל) לבין החלקים הקטנים (מימין). כשמכפילים ב-10 הנקודה קופצת צעד אחד ימינה כי המספר נהיה גדול פי 10!`;
    miniExample = '2.5 × 10 = 25';
  } else if (question.topicId.includes('percent')) {
    analogyBody = `אחוז (%) פירושו פשוט "מתוך 100"! הדרך הכי קלה לחשב כל אחוז בראש היא למצוא קודם 10% (מחלקים ב-10) או 50% (חצי) או 25% (רבע), ומשם להרכיב את השאר כמו לגו!`;
    miniExample = '10% מ-80 = 8  |  20% מ-80 = 16';
  } else if (question.topicId.includes('ratio')) {
    analogyBody = `יחס הוא כמו מתכון לעוגה: אם על כל 2 כוסות קמח שמים 1 כוס מים (2:1), אז כדי להכין כמות כפולה פשוט מכפילים את שני המספרים באותו מספר!`;
    miniExample = '2 : 3 = 4 : 6 = 6 : 9';
  } else if (question.topicId.includes('order-ops')) {
    analogyBody = `${imagine} תור של אח"מים (VIP)! לסוגריים ( ) יש כרטיס VIP ראשון — תמיד פותרים אותם לפני כולם. אחריהם נכנסים הכפל והחילוק (× ÷), ורק בסוף בסוף החיבור והחיסור (+ -)!`;
    miniExample = '2 + 3 × 4 = 2 + 12 = 14';
  } else if (question.topicId.includes('powers')) {
    analogyBody = `חזקה היא פשוט קיצור חכם לכפל חוזר של אותו מספר בעצמו — ממש לא כפל רגיל! המספר הקטן למעלה אומר "כמה פעמים לכתוב את הבסיס בכפל".`;
    miniExample = '2³ = 2 × 2 × 2 = 8';
  } else if (question.topicId.includes('divisibility')) {
    analogyBody = `במקום לחלק מספר ענק, יש "סימני זיהוי מהירים": זוגי מתחלק ב-2; סכום הספרות מתחלק ב-3 → כל המספר מתחלק ב-3; נגמר ב-0 או 5 → מתחלק ב-5!`;
    miniExample = '123 → 1 + 2 + 3 = 6 (מתחלק ב-3 ✓)';
  } else if (question.topicId === 'geo-rect-area-4') {
    analogyBody = `${imagine} גינה מלבנית: היקף זה הגדר שמקיפה אותה מסביב (מחברים את כל 4 הצלעות), ואילו שטח זה הדשא שממלא את כל הבפנים (כופלים אורך × רוחב)!`;
    miniExample = 'מלבן 5 על 3: שטח: 5 × 3 = 15 | היקף: 5 + 3 + 5 + 3 = 16';
  } else if (question.topicId === 'geo-angles-4' || question.topicId === 'geo-triangles-5') {
    analogyBody = `${look} על פינת המחברת — זו בדיוק זווית ישרה של 90°. שני חצאי פינה יוצרים קו ישר של 180°, וגם שלוש הפינות של כל משולש בעולם יוצרות יחד בדיוק 180°!`;
    miniExample = '60° + 70° = 130° → 180° - 130° = 50°';
  } else if (question.topicId === 'geo-quads-5') {
    analogyBody = `מקבילית היא פשוט מלבן שקצת נטה הצידה — לכן השטח שלה הוא עדיין בסיס × גובה (הקו הישר והמאונך, לא הצלע האלכסונית!), ובכל מרובע סכום 4 הזוויות הוא 360° (שני משולשים).`;
    miniExample = 'בסיס 6, גובה 4 → שטח: 6 × 4 = 24';
  } else if (question.topicId === 'geo-circle-6') {
    analogyBody = `${imagine} גלגל של אופניים: הרדיוס (r) הוא חישור אחד מהמרכז לשפה, והקוטר (d) הוא קו שלם מצד לצד (פי 2 מהרדיוס). כדי לחשב את אורך המסגרת (היקף) כופלים קוטר ב-3.14; כדי לחשב את השטח בפנים כופלים r × r × 3.14!`;
    miniExample = 'r = 5 → d = 10 → היקף: 10 × 3.14 = 31.4';
  } else if (question.topicId === 'geo-solids-6') {
    analogyBody = `${imagine} קופסה שממלאים בקוביות קטנות של 1 ס"מ: קודם מכסים את הקומה הראשונה (אורך × רוחב), ואז כופלים במספר הקומות (הגובה)!`;
    miniExample = '4 × 3 × 2 = 12 × 2 = 24';
  } else if (question.topicId === 'geo-units-5') {
    analogyBody = `כשעוברים מיחידה גדולה לקטנה (למשל מטר לס"מ או ק"ג לגרם) מקבלים הרבה יותר יחידות קטנות → לכן כופלים! כשעוברים מקטנה לגדולה → מחלקים!`;
    miniExample = '2 מטר = 2 × 100 = 200 ס"מ';
  } else if (question.subject === 'english') {
    analogyBody = `באנגלית הכי עוזר לחלק את המשפט לחתיכות קטנות: מי עושה את הפעולה (Subject), מה הפעולה (Verb), ומילת הזמן (yesterday = עבר, now = עכשיו, tomorrow = עתיד). ${remember} להקשיב למשפט לאט עם כפתור הצב 🐢!`;
    miniExample = topic?.summary?.rules?.[0]?.example || 'Yesterday I walked | Now I am walking';
  } else if (question.subject === 'hebrew') {
    analogyBody = `נקשיב יחד לצליל הראשון של המילה לאט-לאט! כששומעים את הצליל בקול רם, קל מאוד לזהות את האות ואת הניקוד שלה.`;
  } else {
    analogyBody = `${g(child, 'בוא נפרק', 'בואי נפרק')} את השאלה לשני חלקים פשוטים במקום לנסות הכול בראש בבת אחת: קודם רושמים על דף הטיוטה את הנתונים שקיבלנו, ואז עושים פעולה אחת בכל פעם משמאל לימין!`;
    miniExample = topic?.summary?.rules?.[0]?.example || '';
  }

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
      body: analogyBody,
      miniExample: miniExample || undefined,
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
