/**
 * Comprehensive Offline Kid-Friendly Hebrew Concept Glossary (90+ terms across Math, Geometry, English)!
 * Whenever a child clicks an unfamiliar concept chip OR types "מה זה ___?" inside a Guided Lesson,
 * the app immediately responds in clear, warm, zero-jargon Hebrew with an everyday example!
 */

export interface ConceptEntry {
  term: string;
  aliases: string[];
  subject: 'math' | 'geometry' | 'english' | 'general';
  emoji: string;
  simpleExplain: string;
  example: string;
}

export const CONCEPT_GLOSSARY: ConceptEntry[] = [
  // ---- Fractions & Decimals ----
  {
    term: 'מונה',
    aliases: ['המונה', 'מונים'],
    subject: 'math',
    emoji: '🍕',
    simpleExplain: 'המספר שנמצא למעלה מעל קו השבר. הוא סופר ("מונה") כמה חלקים לקחנו או צבענו מתוך השלם!',
    example: 'בשבר 3/4 המונה הוא 3 — כלומר לקחנו 3 משולשי פיצה מתוך 4.',
  },
  {
    term: 'מכנה',
    aliases: ['המכנה', 'מכנים'],
    subject: 'math',
    emoji: '🍰',
    simpleExplain: 'המספר שנמצא למטה מתחת לקו השבר. הוא מספר לנו לכמה חלקים שווים בדיוק חילקנו את השלם!',
    example: 'בשבר 3/4 המכנה הוא 4 — כי הפיצה חתוכה ל-4 חלקים שווים.',
  },
  {
    term: 'מכנה משותף',
    aliases: ['המכנה המשותף'],
    subject: 'math',
    emoji: '🤝',
    simpleExplain: 'מכנה זהה לשני שברים כדי שנוכל לחבר, לחסר או להשוות אותם בקלות — כמו לחתוך שתי פיצות לאותו גודל של משולשים!',
    example: 'ל-1/2 ול-1/4 המכנה המשותף הוא 4, כי 1/2 = 2/4.',
  },
  {
    term: 'צמצום שבר',
    aliases: ['צמצום', 'לצמצם', 'מצמצמים'],
    subject: 'math',
    emoji: '✂️',
    simpleExplain: 'מחלקים גם את המונה וגם את המכנה באותו מספר — השבר נראה פשוט יותר אבל הערך שלו נשאר בדיוק אותו דבר!',
    example: '4/8 מצמצמים ב-4 ← מקבלים 1/2 (אותה כמות בדיוק!).',
  },
  {
    term: 'הרחבת שבר',
    aliases: ['הרחבה', 'להרחיב', 'מרחיבים'],
    subject: 'math',
    emoji: '🔍',
    simpleExplain: 'כופלים גם את המונה וגם את המכנה באותו מספר — כמו לחתוך כל משולש פיצה לחלקים קטנים יותר בלי לשנות את הכמות שאוכלים!',
    example: '1/3 מרחיבים ב-2 ← מקבלים 2/6.',
  },
  {
    term: 'שבר מדומה',
    aliases: ['שברים מדומים'],
    subject: 'math',
    emoji: '🧁',
    simpleExplain: 'שבר שבו המונה (למעלה) גדול או שווה למכנה (למטה) — כלומר יש לנו שלם אחד מלא או יותר!',
    example: '7/4 הוא שבר מדומה כי 7 גדול מ-4 (שווה ל-1 3/4).',
  },
  {
    term: 'מספר מעורב',
    aliases: ['מספרים מעורבים', 'מעורב'],
    subject: 'math',
    emoji: '🥞',
    simpleExplain: 'מספר שמשלב מספר שלם יחד עם שבר פשוט — למשל שתי עוגות שלמות ועוד רבע עוגה!',
    example: '2 1/4 = שני שלמים ורבע.',
  },
  {
    term: 'שבר עשרוני',
    aliases: ['מספר עשרוני', 'עשרוני', 'נקודה עשרונית', 'עשיריות', 'מאיות'],
    subject: 'math',
    emoji: '🪙',
    simpleExplain: 'דרך אחרת לכתוב שברים עם נקודה (כמו במחיר בסופר!). משמאל לנקודה יש שלמים, ומימין לנקודה יש עשיריות (0.1) ומאיות (0.01).',
    example: '2.50 ש״ח = 2 שקלים וחצי (2 1/2).',
  },

  // ---- Whole Numbers, Operations, Divisibility ----
  {
    term: 'מבנה עשרוני',
    aliases: ['ערך מקום', 'ספרת עשרות', 'ספרת מאות', 'אלפים'],
    subject: 'math',
    emoji: '🏗️',
    simpleExplain: 'שיטת הספירה שלנו שבה כל מקום משמאל שווה פי 10 מהמקום שמימינו: אחדות ← עשרות ← מאות ← אלפים.',
    example: 'ב-3,450 הספרה 4 שווה 400 (ארבע מאות).',
  },
  {
    term: 'סדר פעולות חשבון',
    aliases: ['סדר פעולות', 'סוגריים'],
    subject: 'math',
    emoji: '👑',
    simpleExplain: 'התור הקבוע שבו פותרים תרגיל כדי שכולם יקבלו אותה תשובה: 1) סוגריים, 2) חזקות ושורשים, 3) כפל וחילוק (משמאל לימין), 4) חיבור וחיסור (משמאל לימין).',
    example: '2 + 3 × 4 = 2 + 12 = 14 (כפל קודם לחיבור!).',
  },
  {
    term: 'שארית',
    aliases: ['חילוק עם שארית'],
    subject: 'math',
    emoji: '🍬',
    simpleExplain: 'מה שנשאר "בצד" אחרי שמחלקים באופן שווה ואי אפשר לתת לכולם עוד יחידה שלמה.',
    example: '14 ÷ 4 = 3 (שארית 2) — כי 4 × 3 = 12 ונשארו 2 סוכריות.',
  },
  {
    term: 'מספר ראשוני',
    aliases: ['ראשוני', 'מספרים ראשוניים'],
    subject: 'math',
    emoji: '💎',
    simpleExplain: 'מספר גדול מ-1 שמתחלק בלי שארית רק ב-1 ובעצמו! אי אפשר לחלק אותו שווה לקבוצות אחרות.',
    example: '2, 3, 5, 7, 11, 13, 17 הם מספרים ראשוניים.',
  },
  {
    term: 'מספר פריק',
    aliases: ['פריק', 'מספרים פריקים'],
    subject: 'math',
    emoji: '🧱',
    simpleExplain: 'מספר גדול מ-1 שאפשר לפרק אותו למכפלה של מספרים קטנים יותר (יש לו יותר משני מחלקים).',
    example: '12 הוא פריק כי 12 = 3 × 4 (מתחלק ב-1, 2, 3, 4, 6, 12).',
  },
  {
    term: 'חזקה',
    aliases: ['חזקות', 'מעריך', 'בסיס החזקה', 'בריבוע'],
    subject: 'math',
    emoji: '🚀',
    simpleExplain: 'דרך קצרה לכתוב כפל חוזר של אותו מספר בעצמו! המספר הקטן למעלה (המעריך) אומר כמה פעמים כופלים.',
    example: '2³ = 2 × 2 × 2 = 8 (לא 2 × 3!).',
  },
  {
    term: 'שורש ריבועי',
    aliases: ['שורש', '√'],
    subject: 'math',
    emoji: '🌱',
    simpleExplain: 'הפעולה ההפוכה לחזקה שנייה (בריבוע): שואלים "איזה מספר כפול עצמו נותן את המספר שמתחת לשורש?"',
    example: '√36 = 6 כי 6 × 6 = 36!',
  },
  {
    term: 'אחוז',
    aliases: ['אחוזים', '%', 'הנחה'],
    subject: 'math',
    emoji: '🏷️',
    simpleExplain: 'אחוז פירושו "חלק מתוך 100"! 100% זה השלם כולו, 50% זה בדיוק חצי, 25% זה רבע, ו-10% זה עשירית (מחלקים ב-10).',
    example: '20% מ-150: קודם 10% = 15, לכן 20% = 30!',
  },
  {
    term: 'יחס',
    aliases: ['יחסים', 'קנה מידה'],
    subject: 'math',
    emoji: '⚖️',
    simpleExplain: 'השוואה בין שתי כמויות — כמה יחידות יש מהסוג הראשון על כל כמות מהסוג השני (כמו במתכון לעוגה או במפה!).',
    example: 'יחס 2:3 פירושו על כל 2 כוסות קמח שמים 3 כוסות מים.',
  },
  {
    term: 'ממוצע',
    aliases: ['ממוצעים'],
    subject: 'math',
    emoji: '📊',
    simpleExplain: 'לוקחים את כל המספרים, מחברים אותם לקופה אחת, ואז מחלקים שווה בשווה בין כולם!',
    example: 'הממוצע של 70, 80, 90: (70 + 80 + 90) ÷ 3 = 80.',
  },

  // ---- Grade 7 Algebra ----
  {
    term: 'מספר שלילי',
    aliases: ['מספרים מכוונים', 'מכוון', 'מינוס', 'ציר המספרים', 'ערך מוחלט'],
    subject: 'math',
    emoji: '🌡️',
    simpleExplain: 'מספר שנמצא מתחת לאפס (משמאל ל-0 על ציר המספרים) — בדיוק כמו חוב, קומה מתחת לקרקע או קור מתחת לאפס מעלות!',
    example: '-5 קטן מ-(-2), ו-(-3) + 5 = 2.',
  },
  {
    term: 'משתנה',
    aliases: ['נעלם', 'ביטוי אלגברי', 'אלגברה', 'x'],
    subject: 'math',
    emoji: '📦',
    simpleExplain: 'אות (כמו x או y) שמייצגת מספר שאנחנו עדיין לא יודעים או שיכול להשתנות — כמו קופסה מסתורית שמחכה שנשים בתוכה מספר!',
    example: 'בביטוי 3x + 2, אם x = 4 אז 3 × 4 + 2 = 14.',
  },
  {
    term: 'משוואה',
    aliases: ['משוואות', 'אגפים', 'בידוד נעלם'],
    subject: 'math',
    emoji: '⚖️',
    simpleExplain: 'שני צדדים (אגפים) שווים זה לזה כמו כפות של מאזניים! המטרה היא למצוא איזה מספר מחליף את x כדי שהמאזניים יישארו מאוזנים.',
    example: '2x + 4 = 10 ← מפחיתים 4 ← 2x = 6 ← מחלקים ב-2 ← x = 3.',
  },
  {
    term: 'מערכת צירים',
    aliases: ['קואורדינטות', 'רביע', 'ציר x', 'ציר y', 'ראשית הצירים'],
    subject: 'math',
    emoji: '🗺️',
    simpleExplain: 'שני קווים מאונכים (ציר x האופקי וציר y האנכי) שנפגשים ב-(0, 0) ועוזרים למצוא מיקום מדויק של כל נקודה כמו במפת אוצר!',
    example: 'הנקודה (3, 2): זזים 3 ימינה ואז עולים 2 למעלה.',
  },

  // ---- Geometry ----
  {
    term: 'היקף',
    aliases: ['היקפים', 'גדר'],
    subject: 'geometry',
    emoji: '🚧',
    simpleExplain: 'האורך הכולל של הקו החיצוני שמקיף את הצורה — בדיוק כמו אורך הגדר שמסביב לגינה! מחשבים על ידי חיבור כל הצלעות.',
    example: 'היקף מלבן 5×3: 5 + 3 + 5 + 3 = 16 ס״מ.',
  },
  {
    term: 'שטח',
    aliases: ['שטחים', 'סמ"ר', 'מ"ר'],
    subject: 'geometry',
    emoji: '🟩',
    simpleExplain: 'כמה מקום יש בתוך הצורה — כמו כמה משבצות או מרצפות דשא נכנסות בפנים! (נמדד ביחידות ריבועיות כמו סמ״ר).',
    example: 'שטח מלבן 5×3: 5 × 3 = 15 סמ״ר.',
  },
  {
    term: 'נפח',
    aliases: ['נפחים', 'סמ"ק', 'תיבה', 'קובייה'],
    subject: 'geometry',
    emoji: '📦',
    simpleExplain: 'כמה מקום יש בתוך גוף תלת-ממדי — כמה קוביות של 1×1×1 ס״מ או כמה מים נכנסים לתוך קופסה!',
    example: 'נפח תיבה 4×3×2: 4 × 3 × 2 = 24 סמ״ק.',
  },
  {
    term: 'שטח פנים',
    aliases: ['פאות', 'פריסה'],
    subject: 'geometry',
    emoji: '🎁',
    simpleExplain: 'סכום השטחים של כל הפאות החיצוניות של הגוף — כמו כמות נייר העטיפה שצריך כדי לעטוף קופסת מתנה מכל הצדדים!',
    example: 'לקובייה בצלע 3 יש 6 פאות של 9 סמ״ר ← שטח פנים = 54 סמ״ר.',
  },
  {
    term: 'זווית',
    aliases: ['זוויות', 'מעלות', 'חדה', 'ישרה', 'קהה', 'שטוחה'],
    subject: 'geometry',
    emoji: '📐',
    simpleExplain: 'הפתיחה בין שתי קרניים שיוצאות מאותו קודקוד (כמו מחוגי שעון!). ישרה = 90°, חדה = קטנה מ-90°, קהה = בין 90° ל-180°, שטוחה = 180°.',
    example: 'פינת מחברת היא זווית ישרה של 90°.',
  },
  {
    term: 'זוויות צמודות',
    aliases: ['צמודות', 'זווית צמודה'],
    subject: 'geometry',
    emoji: '📏',
    simpleExplain: 'שתי זוויות שנמצאות זו ליד זו על אותו קו ישר, ולכן סכומן תמיד שווה 180°!',
    example: 'אם אחת 70°, הצמודה לה היא 180° - 70° = 110°.',
  },
  {
    term: 'זוויות קודקודיות',
    aliases: ['קודקודיות', 'זווית קודקודית'],
    subject: 'geometry',
    emoji: '✂️',
    simpleExplain: 'שתי זוויות שנמצאות בדיוק זו מול זו כאשר שני ישרים נחתכים בצורת X — הן תמיד שוות בדיוק!',
    example: 'בצורת X, אם העליונה 55° אז גם התחתונה שמולה 55°.',
  },
  {
    term: 'ישרים מקבילים',
    aliases: ['מקבילים', 'מקבילות', 'זוויות מתאימות', 'זוויות מתחלפות'],
    subject: 'geometry',
    emoji: '🛤️',
    simpleExplain: 'שני קווים ישרים ששומרים תמיד על אותו מרחק ולעולם לא נפגשים — בדיוק כמו פסי רכבת!',
    example: 'הצלעות הנגדיות במלבן ובמקבילית מקבילות זו לזו.',
  },
  {
    term: 'ישרים מאונכים',
    aliases: ['מאונכים', 'גובה', 'אנך'],
    subject: 'geometry',
    emoji: '⊥',
    simpleExplain: 'שני ישרים שנפגשים ויוצרים ביניהם זווית ישרה מושלמת של 90° — כמו רצפה וקיר!',
    example: 'גובה במשולש תמיד יורד מאונך (90°) לבסיס.',
  },
  {
    term: 'רדיוס',
    aliases: ['מחוג', 'r'],
    subject: 'geometry',
    emoji: '⭕',
    simpleExplain: 'המרחק ממרכז המעגל אל השפה (ההיקף) שלו — תמיד בדיוק חצי מהקוטר!',
    example: 'אם הקוטר הוא 10 ס״מ, הרדיוס הוא 5 ס״מ.',
  },
  {
    term: 'קוטר',
    aliases: ['d'],
    subject: 'geometry',
    emoji: '🛞',
    simpleExplain: 'קו ישר שעובר מצד אחד של המעגל לצד השני בדיוק דרך המרכז — תמיד פי 2 מהרדיוס!',
    example: 'אם הרדיוס הוא 4 ס״מ, הקוטר הוא 8 ס״מ.',
  },
  {
    term: 'פאי',
    aliases: ['π', '3.14'],
    subject: 'geometry',
    emoji: '🥧',
    simpleExplain: 'מספר קבוע ומיוחד (π ≈ 3.14) שמראה כמה פעמים הקוטר נכנס מסביב להיקף של כל מעגל בעולם!',
    example: 'היקף מעגל = π × קוטר, שטח עיגול = π × רדיוס × רדיוס.',
  },
  {
    term: 'טרפז',
    aliases: ['מקבילית', 'מעוין', 'דלתון', 'מרובע'],
    subject: 'geometry',
    emoji: '🔷',
    simpleExplain: 'טרפז הוא מרובע עם זוג אחד של צלעות מקבילות (הבסיסים). במקבילית יש 2 זוגות מקבילים, ובמעוין כל 4 הצלעות שוות!',
    example: 'שטח טרפז = ((בסיס 1 + בסיס 2) × גובה) ÷ 2.',
  },
  {
    term: 'סימטריה',
    aliases: ['ציר סימטריה'],
    subject: 'geometry',
    emoji: '🦋',
    simpleExplain: 'כשמקפלים צורה לאורך קו (ציר סימטריה) ושני החצאים מתאימים זה לזה בדיוק כמו מראה — בדיוק כמו כנפי פרפר!',
    example: 'לריבוע יש 4 צירי סימטריה; למלבן יש 2.',
  },

  // ---- English Grammar Concepts ----
  {
    term: 'Present Simple',
    aliases: ['הווה פשוט', 'do', 'does'],
    subject: 'english',
    emoji: '📅',
    simpleExplain: 'זמן באנגלית לתיאור הרגלים, שגרה ועובדות קבועות (every day, always, usually). עם He / She / It מוסיפים s לפועל!',
    example: 'I play every day. / She plays every day.',
  },
  {
    term: 'Present Progressive',
    aliases: ['הווה ממושך', 'ing', 'now'],
    subject: 'english',
    emoji: '🎬',
    simpleExplain: 'זמן באנגלית לתיאור מה שקורה ממש ברגע זה (now, right now, Look!). בנוי תמיד מ-am / is / are + פועל עם ing!',
    example: 'She is reading a book right now.',
  },
  {
    term: 'Past Simple',
    aliases: ['עבר פשוט', 'did', 'v2', 'יוצאי דופן'],
    subject: 'english',
    emoji: '⏪',
    simpleExplain: 'זמן באנגלית לפעולות שקרו והסתיימו בעבר (yesterday, last week, ago). לפעלים רגילים מוסיפים ed, ולחריגים יש צורת V2 מיוחדת (go → went).',
    example: 'Yesterday we visited Jerusalem. / Did you go?',
  },
  {
    term: 'Past Progressive',
    aliases: ['עבר ממושך', 'was', 'were', 'while'],
    subject: 'english',
    emoji: '⏱️',
    simpleExplain: 'זמן לפעולה שהייתה באמצע להתרחש בעבר (was / were + V-ing) — לעיתים קרובות כרקע למשהו פתאומי שקרה!',
    example: 'I was reading when the phone rang.',
  },
  {
    term: 'Future',
    aliases: ['עתיד', 'will', 'going to'],
    subject: 'english',
    emoji: '🔮',
    simpleExplain: 'זמן עתיד באנגלית (tomorrow, next week): משתמשים ב-will + פועל בסיסי (V1) להחלטה/תחזית, או am/is/are going to + V1 לתוכנית מוכנה.',
    example: 'Tomorrow I will visit Grandma.',
  },
  {
    term: 'Modals',
    aliases: ['should', 'must', 'can', 'have to', 'מודלים'],
    subject: 'english',
    emoji: '💡',
    simpleExplain: 'פועלי עזר מיוחדים שמביעים יכולת (can), עצה (should) או חובה (must). הכלל הכי חשוב: תמיד אחריהם הפועל נשאר נקי (V1) בלי s ובלי ing!',
    example: 'He should study. (לא studies!)',
  },
  {
    term: 'First Conditional',
    aliases: ['תנאי ראשון', 'if', 'משפט תנאי'],
    subject: 'english',
    emoji: '🔀',
    simpleExplain: 'משפט "אם יקרה X אז יקרה Y": אחרי If כותבים Present Simple (אף פעם לא will!), ובחלק השני כותבים will + פועל בסיסי.',
    example: 'If it rains, we will stay inside.',
  },
  {
    term: 'To Be',
    aliases: ['am', 'is', 'are', 'פועל להיות'],
    subject: 'english',
    emoji: '🧩',
    simpleExplain: 'הפועל הכי חשוב באנגלית ("להיות"): I am, He/She/It is, You/We/They are!',
    example: 'I am a student. She is kind. We are friends.',
  },
  {
    term: 'Comparative & Superlative',
    aliases: ['השוואת תארים', 'bigger', 'biggest', 'more', 'most'],
    subject: 'english',
    emoji: '🏆',
    simpleExplain: 'השוואת שני דברים: תואר קצר + er + than (bigger than), תואר ארוך: more ... than. הכי בעולם: the + est או the most!',
    example: 'Dan is taller than Avi. Avi is the fastest.',
  },
];

/**
 * Instant smart search in the Hebrew Concept Glossary — supports partial Hebrew/English queries,
 * synonyms, and fuzzy substring matching so any word a child types gets a clear, warm answer!
 */
export function lookupConceptInGlossary(query: string): ConceptEntry | null {
  const q = query.trim().toLowerCase().replace(/[?"״׳'!.,]/g, '');
  if (!q) return null;

  // 1. Exact term or alias match
  for (const entry of CONCEPT_GLOSSARY) {
    if (entry.term.toLowerCase() === q) return entry;
    if (entry.aliases.some((a) => a.toLowerCase() === q)) return entry;
  }

  // 2. Query contains term/alias OR term/alias contains query (handles "מה זה מונה?" or "לא הבנתי שטח")
  let best: { entry: ConceptEntry; score: number } | null = null;
  for (const entry of CONCEPT_GLOSSARY) {
    const keys = [entry.term, ...entry.aliases].map((k) => k.toLowerCase());
    for (const k of keys) {
      if (k.length < 2) continue;
      if (q.includes(k)) {
        const sc = 100 + k.length;
        if (!best || sc > best.score) best = { entry, score: sc };
      } else if (k.includes(q) && q.length >= 2) {
        const sc = 60 + q.length;
        if (!best || sc > best.score) best = { entry, score: sc };
      }
    }
  }

  if (best) return best.entry;

  // 3. Fallback search inside explanation text
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3 && !['מה', 'זה', 'לא', 'הבנתי', 'את', 'של', 'איך'].includes(t));
  for (const tok of tokens) {
    const hit = CONCEPT_GLOSSARY.find(
      (e) => e.simpleExplain.toLowerCase().includes(tok) || e.example.toLowerCase().includes(tok)
    );
    if (hit) return hit;
  }

  return null;
}

/** Suggest relevant clickable concept chips for a given curriculum topic */
export function getRelevantConceptsForTopic(topicId: string, subject: string, keywords: string[]): ConceptEntry[] {
  const hay = `${topicId} ${keywords.join(' ')}`.toLowerCase();
  const matched = CONCEPT_GLOSSARY.filter((entry) => {
    const keys = [entry.term, ...entry.aliases].map((k) => k.toLowerCase());
    return keys.some((k) => hay.includes(k) || k.split(' ').some((w) => w.length >= 3 && hay.includes(w)));
  });
  if (matched.length >= 3) return matched.slice(0, 6);
  const subFallback = CONCEPT_GLOSSARY.filter((e) => e.subject === subject && !matched.includes(e));
  return [...matched, ...subFallback].slice(0, 6);
}
