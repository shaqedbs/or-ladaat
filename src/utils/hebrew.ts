import type { ChildProfile, Gender, GradeLevel, Subject } from '../types';

/** Gender-aware Hebrew helper */
export function g(genderOrChild: Gender | ChildProfile, masc: string, fem: string): string {
  const gender = typeof genderOrChild === 'string' ? genderOrChild : genderOrChild.gender;
  return gender === 'male' ? masc : fem;
}

/**
 * Guarantees clean single-gender Hebrew addressing without slash forms (אלוף/ה, יודע/ת, אוהב/ת)
 * whenever addressing a single child of known gender.
 */
export function resolveGenderedHebrew(text: string, genderOrChild: Gender | ChildProfile): string {
  if (!text || !text.includes('/')) return text;
  const isMale = (typeof genderOrChild === 'string' ? genderOrChild : genderOrChild.gender) === 'male';
  return text
    .replace(/אלוף\s*\/\s*אלופה/g, isMale ? 'אלוף' : 'אלופה')
    .replace(/חבר\s*\/\s*חברה/g, isMale ? 'חבר' : 'חברה')
    .replace(/שכן\s*\/\s*שכנה/g, isMale ? 'שכן' : 'שכנה')
    .replace(/מוֹדֶה\s*\/\s*מוֹדָה/g, isMale ? 'מוֹדֶה' : 'מוֹדָה')
    .replace(/אלוף\/ה/g, isMale ? 'אלוף' : 'אלופה')
    .replace(/אלוף\/ת/g, isMale ? 'אלוף' : 'אלופת')
    .replace(/יודע\/ת/g, isMale ? 'יודע' : 'יודעת')
    .replace(/מוכן\/ה/g, isMale ? 'מוכן' : 'מוכנה')
    .replace(/אוהב\/ת/g, isMale ? 'אוהב' : 'אוהבת')
    .replace(/מרגיש\/ה/g, isMale ? 'מרגיש' : 'מרגישה')
    .replace(/בטוח\/ה/g, isMale ? 'בטוח' : 'בטוחה')
    .replace(/מתמיד\/ה/g, isMale ? 'מתמיד' : 'מתמידה')
    .replace(/דובר\/ת/g, isMale ? 'דובר' : 'דוברת')
    .replace(/שליח\/ת/g, isMale ? 'שליח' : 'שליחת')
    .replace(/חכם\/ת/g, isMale ? 'חכם' : 'חכמת')
    .replace(/חכם\/ה/g, isMale ? 'חכם' : 'חכמה')
    .replace(/שמח\/ה/g, isMale ? 'שמח' : 'שמחה')
    .replace(/בן\/בת/g, isMale ? 'בן' : 'בת')
    .replace(/זה\/זאת/g, isMale ? 'זה' : 'זאת')
    .replace(/אתה\/את/g, isMale ? 'אתה' : 'את')
    .replace(/את\/ה/g, isMale ? 'אתה' : 'את')
    .replace(/חבר\/ה/g, isMale ? 'חבר' : 'חברה')
    .replace(/מדהימ\/ה/g, isMale ? 'מדהים' : 'מדהימה')
    .replace(/מתרגל\/ת/g, isMale ? 'מתרגל' : 'מתרגלת')
    .replace(/תרגל\/י/g, isMale ? 'תרגל' : 'תרגלי')
    .replace(/בחר\/י/g, isMale ? 'בחר' : 'בחרי')
    .replace(/חשב\/י/g, isMale ? 'חשב' : 'חשבי')
    .replace(/תלמיד\/ה/g, isMale ? 'תלמיד' : 'תלמידה')
    .replace(/מתכונן\/ת/g, isMale ? 'מתכונן' : 'מתכוננת')
    .replace(/בואי\/בוא/g, isMale ? 'בוא' : 'בואי')
    .replace(/בוא\/י/g, isMale ? 'בוא' : 'בואי')
    .replace(/עודכן\/ה/g, isMale ? 'עודכן' : 'עודכנה')
    .replace(/לילד\/ה/g, isMale ? 'לילד' : 'לילדה')
    .replace(/ילד\/ה/g, isMale ? 'ילד' : 'ילדה')
    .replace(/מוכן\s*\/\s*מוכנה/g, isMale ? 'מוכן' : 'מוכנה')
    .replace(/אדריכל\/ית/g, isMale ? 'אדריכל' : 'אדריכלית')
    .replace(/בלש\/ית/g, isMale ? 'בלש' : 'בלשית')
    .replace(/מדען\/ית/g, isMale ? 'מדען' : 'מדענית')
    .replace(/חוקר\/ת/g, isMale ? 'חוקר' : 'חוקרת')
    .replace(/מפקד\/ת/g, isMale ? 'מפקד' : 'מפקדת')
    .replace(/אמן\/ית/g, isMale ? 'אמן' : 'אמנית')
    .replace(/שמח\/ים/g, isMale ? 'שמח' : 'שמחה')
    .replace(/מוכן\/ים/g, isMale ? 'מוכן' : 'מוכנה')
    .replace(/עוזר\/ים/g, isMale ? 'עוזר' : 'עוזרת')
    .replace(/מתרגש\/ים/g, isMale ? 'מתרגש' : 'מתרגשת');
}

export function getDefaultSchoolYearStart(): number {
  const now = new Date();
  // Israeli school year runs Sep 1 (month 8) to Jun 30 (month 5).
  // In July–August (months 6–7), default to the upcoming September school year!
  return now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
}

export function gradeLabel(grade: GradeLevel | number): string {
  const rounded = Math.max(0, Math.min(7, Math.round(grade)));
  const map: Record<number, string> = {
    0: 'גן חובה',
    1: "כיתה א'",
    2: "כיתה ב'",
    3: "כיתה ג'",
    4: "כיתה ד'",
    5: "כיתה ה'",
    6: "כיתה ו'",
    7: "כיתה ז' (העשרה)",
  };
  return map[rounded] || `כיתה ${rounded}`;
}

export function gradeEstimateDescription(
  estGrade: number,
  childGrade: GradeLevel,
  subject?: Subject,
  genderOrChild?: Gender | ChildProfile | 'boy' | 'girl'
): string {
  if (childGrade === 0) {
    const isMale =
      typeof genderOrChild === 'string'
        ? genderOrChild === 'male' || genderOrChild === 'boy'
        : genderOrChild?.gender === 'male';
    if (subject === 'math') {
      if (estGrade >= 0.85) {
        return isMale
          ? 'מוכן לחיבור, חיסור וחשבון של כיתה א׳!'
          : 'מוכנה לחיבור, חיסור וחשבון של כיתה א׳!';
      }
      if (estGrade >= 0.45) {
        return isMale
          ? 'גן חובה מתקדם — השוואת כמויות, חיבור וצורות!'
          : 'גן חובה מתקדמת — השוואת כמויות, חיבור וצורות!';
      }
      return 'גן חובה — מתחילים בחגיגת מספרים, ספירה וצורות!';
    }
    if (estGrade >= 0.85) {
      return isMale
        ? 'מוכן לקריאת מילים ומשפטים (כיתה א׳)!'
        : 'מוכנה לקריאת מילים ומשפטים (כיתה א׳)!';
    }
    if (estGrade >= 0.45) {
      return isMale
        ? 'גן חובה מתקדם — ניקוד וחיבור הברות!'
        : 'גן חובה מתקדמת — ניקוד וחיבור הברות!';
    }
    return 'גן חובה — מתחילים בחגיגת אותיות וצלילים!';
  }
  const rounded = Math.round(estGrade * 2) / 2;
  const base = gradeLabel(Math.round(estGrade));
  if (estGrade >= childGrade + 0.5) {
    return `${base} — רמה גבוהה ומתקדמת!`;
  }
  if (estGrade <= childGrade - 0.7) {
    return `${base} — נחזק יסודות ונעלה בהדרגה`;
  }
  if (rounded % 1 !== 0) {
    return `${base} (מתקדמים לכיתה הבאה)`;
  }
  return `${base} — בדיוק במסלול הנכון`;
}

export function subjectLabel(subject: Subject): string {
  if (subject === 'hebrew') return 'קריאה וכתיבה';
  if (subject === 'geometry') return 'גאומטריה';
  if (subject === 'math') return 'חשבון';
  return 'אנגלית';
}

export function subjectEmoji(subject: Subject): string {
  if (subject === 'hebrew') return '📖';
  if (subject === 'geometry') return '📐';
  if (subject === 'math') return '🔢';
  return '🔤';
}

export function getChildSubjects(child: ChildProfile): Subject[] {
  if (child.id === 'tehila') {
    return child.grade >= 1 ? ['hebrew', 'math', 'geometry', 'english'] : ['hebrew', 'math'];
  }
  if (child.grade === 0) return ['hebrew', 'math'];
  return ['math', 'geometry', 'english'];
}

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Local-timezone day counter (aligned with todayIso() so daily riddles/challenges flip at local midnight, not UTC!) */
export function getLocalDayNumber(date: Date = new Date()): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function formatHebrewDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' });
}

export function daysUntil(iso: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function stripNikud(text: string): string {
  return text.replace(/[\u0591-\u05C7]/g, '');
}

export interface WisdomQuote {
  text: string;
  source: string;
}

export const WISDOM_QUOTES: WisdomQuote[] = [
  { text: 'אֵיזֶהוּ חָכָם? הַלּוֹמֵד מִכָּל אָדָם.', source: 'פרקי אבות ד׳, א׳' },
  { text: 'לֹא עָלֶיךָ הַמְּלָאכָה לִגְמוֹר, וְלֹא אַתָּה בֶן חוֹרִין לִבָּטֵל מִמֶּנָּה.', source: 'פרקי אבות ב׳, ט״ז' },
  { text: 'יָגַעְתָּ וּמָצָאתָ — תַּאֲמִין!', source: 'תלמוד בבלי, מגילה ו׳' },
  { text: 'טוֹב מְעַט בְּכַוָּנָה מֵהַרְבֵּה שֶׁלֹּא בְּכַוָּנָה.', source: 'אורח חיים א׳' },
  { text: 'לְפוּם צַעֲרָא אַגְרָא — לפי ההשקעה כך השכר.', source: 'פרקי אבות ה׳, כ״ג' },
  { text: 'וְהָיָה כְּעֵץ שָׁתוּל עַל פַּלְגֵי מָיִם, אֲשֶׁר פִּרְיוֹ יִתֵּן בְּעִתּוֹ.', source: 'תהילים א׳, ג׳' },
  { text: 'לֹא הַבַּיְשָׁן לָמֵד — לשאול ולומר "אני עוד לומד" זו גבורה!', source: 'פרקי אבות ב׳, ה׳' },
  { text: 'כִּי נֵר מִצְוָה וְתוֹרָה אוֹר.', source: 'משלי ו׳, כ״ג' },
];

export function getDailyQuote(): WisdomQuote {
  const dayNum = getLocalDayNumber();
  return WISDOM_QUOTES[dayNum % WISDOM_QUOTES.length];
}

export function getCorrectPraise(child: ChildProfile): string {
  const phrases =
    child.gender === 'male'
      ? [
          `כל הכבוד ${child.name}! תשובה מדויקת!`,
          `אלוף! פיצחת את זה בקלות!`,
          `מצוין ${child.name}! רואים את ההשקעה שלך!`,
          `יופי של חשיבה, ${child.name}! המשך כך!`,
          `בול בפוני! ממש מרשים!`,
          `איזה יופי! עוד צעד קדימה במסע!`,
        ]
      : [
          `כל הכבוד ${child.name}! תשובה מדויקת!`,
          `אלופה ${child.name}! הצלחת בקלות!`,
          `מצוינת ${child.name}! איזה כיף לראות איך את לומדת!`,
          `יופי של עבודה, ${child.name}! המשיכי כך!`,
          `מדהימה! עוד כוכב נוצץ בדרך!`,
          `איזה יופי ${child.name}! צעד נהדר קדימה!`,
        ];
  return phrases[Math.floor(Math.random() * phrases.length)];
}

export function getDontKnowEmpathy(child: ChildProfile): string {
  return g(
    child,
    `איזה אומץ לומר "לא יודע", ${child.name}! בדיוק ככה לומדים דברים חדשים — בוא נראה ביחד איך פותרים את זה:`,
    `איזה אומץ לומר "לא יודעת", ${child.name}! בדיוק ככה לומדים דברים חדשים — בואי נראה ביחד:`
  );
}

export function getWrongEmpathy(child: ChildProfile): string {
  return g(
    child,
    `כמעט ${child.name}! טעות היא חלק נהדר מהלמידה. בוא נראה ביחד את הדרך לפתרון:`,
    `כמעט ${child.name}! כל ניסיון מלמד אותנו. בואי נראה ביחד את התשובה הנכונה:`
  );
}

export interface RankInfo {
  level: number;
  title: string;
  minXp: number;
  nextXp: number;
}

export function getChildRank(child: ChildProfile): RankInfo {
  const ranks = [
    { level: 1, m: 'סקרן מתחיל', f: 'סקרנית מתחילה', minXp: 0 },
    { level: 2, m: 'חוקר צעיר', f: 'חוקרת צעירה', minXp: 120 },
    { level: 3, m: 'מתמיד חרוץ', f: 'מתמידה חרוצה', minXp: 300 },
    { level: 4, m: 'נווט הדעת', f: 'נווטת הדעת', minXp: 550 },
    { level: 5, m: 'מגלה עולמות', f: 'מגלת עולמות', minXp: 900 },
    { level: 6, m: 'אלוף הלמידה', f: 'אלופת הלמידה', minXp: 1400 },
    { level: 7, m: 'מאיר דרך', f: 'מאירת דרך', minXp: 2100 },
    { level: 8, m: 'רב-אמן אור לדעת', f: 'רב-אמנית אור לדעת', minXp: 3000 },
  ];
  let current = ranks[0];
  let nextXp = ranks[1].minXp;
  for (let i = 0; i < ranks.length; i++) {
    if (child.xp >= ranks[i].minXp) {
      current = ranks[i];
      nextXp = ranks[i + 1]?.minXp ?? ranks[i].minXp + 1000;
    }
  }
  return {
    level: current.level,
    title: child.gender === 'male' ? current.m : current.f,
    minXp: current.minXp,
    nextXp,
  };
}
