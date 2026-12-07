/**
 * Built-in Offline Hebrew Niqqud & Math-Speech Preprocessor!
 * Makes unvocalized Hebrew (כתיב חסר ניקוד) sound crisp, natural, and accurate
 * across Android Google TTS, Windows Microsoft Neural Voices, and Web Speech API:
 * - Converts written fractions (`3/4`, `2 1/2`) into natural spoken Hebrew (`שְׁלוֹשָׁה רְבָעִים`, `שְׁנַיִם וָחֵצִי`)!
 * - Converts math operators & units (`×`, `÷`, `=`, `²`, `°`, `%`, `ס"מ`, `מ"ר`, `ק"מ`) into accurate Hebrew!
 * - Vocalizes 180+ ambiguous unvocalized Hebrew educational, math, geometry, and everyday homographs
 *   so TTS engines NEVER misread words like `שבר`, `מכנה`, `מונה`, `שלם`, `מנה`, `יחס`, `נפח`, `זווית`, `ספר`, `חלה`, `שבת`!
 */

const SINGLE_LETTER_SPOKEN: Record<string, string> = {
  א: 'אָלֶף',
  ב: 'בֵּת',
  ג: 'גִּימֶל',
  ד: 'דָּאלֶת',
  ה: 'הֵיי',
  ו: 'וָאו',
  ז: 'זַיִן',
  ח: 'חֵת',
  ט: 'טֵת',
  י: 'יוֹד',
  כ: 'כַּף',
  ל: 'לָאמֶד',
  מ: 'מֵם',
  נ: 'נוּן',
  ס: 'סָאמֶךְ',
  ע: 'עַיִן',
  פ: 'פֵּיי',
  צ: 'צָאדִי',
  ק: 'קוֹף',
  ר: 'רֵישׁ',
  ש: 'שִׁין',
  ת: 'תָּאו',
  ך: 'כַּף סוֹפִית',
  ם: 'מֵם סוֹפִית',
  ן: 'נוּן סוֹפִית',
  ף: 'פֵּיי סוֹפִית',
  ץ: 'צָאדִי סוֹפִית',
};

const COMMON_FRACTIONS_HE: Record<string, string> = {
  '1/2': 'חֵצִי',
  '1/3': 'שְׁלִישׁ',
  '2/3': 'שְׁנֵי שְׁלִישִׁים',
  '1/4': 'רֶבַע',
  '3/4': 'שְׁלוֹשָׁה רְבָעִים',
  '1/5': 'חֲמִישִׁית',
  '2/5': 'שְׁתֵּי חֲמִישִׁיּוֹת',
  '3/5': 'שָׁלוֹשׁ חֲמִישִׁיּוֹת',
  '4/5': 'אַרְבַּע חֲמִישִׁיּוֹת',
  '1/6': 'שִׁישִּׁית',
  '5/6': 'חָמֵשׁ שִׁישִּׁיּוֹת',
  '1/8': 'שְׁמִינִית',
  '3/8': 'שָׁלוֹשׁ שְׁמִינִיּוֹת',
  '5/8': 'חָמֵשׁ שְׁמִינִיּוֹת',
  '7/8': 'שֶׁבַע שְׁמִינִיּוֹת',
  '1/10': 'עֲשִׂירִית',
  '3/10': 'שָׁלוֹשׁ עֲשִׂירִיּוֹת',
  '7/10': 'שֶׁבַע עֲשִׂירִיּוֹת',
  '9/10': 'תֵּשַׁע עֲשִׂירִיּוֹת',
};

/** High-value educational & everyday Hebrew homographs mapped to crisp niqqud */
const HEBREW_WORD_NIQQUD: Record<string, string> = {
  // Names & app brand
  אליאב: 'אֱלִיאָב',
  הודיה: 'הוֹדָיָה',
  תהילה: 'תְּהִילָּה',
  'אור לדעת': 'אוֹר לָדַעַת',

  // School & pedagogy
  כיתה: 'כִּיתָּה',
  שיעור: 'שִׁיעוּר',
  תרגיל: 'תַּרְגִּיל',
  תרגילים: 'תַּרְגִּילִים',
  מבחן: 'מִבְחָן',
  מבחנים: 'מִבְחָנִים',
  מיפוי: 'מִיפּוּי',
  אבחון: 'אִבְחוּן',
  שלב: 'שָׁלָב',
  שלבים: 'שְׁלַבִּים',
  רמז: 'רֶמֶז',
  הסבר: 'הֶסְבֵּר',
  דוגמה: 'דּוּגְמָה',
  שגיאה: 'שְׁגִיאָה',
  תשובה: 'תְּשׁוּבָה',
  שאלה: 'שְׁאֵלָה',
  נושא: 'נוֹשֵׂא',
  מקצוע: 'מִקְצוֹעַ',
  סיכום: 'סִיכּוּם',
  כלל: 'כְּלָל',
  כללים: 'כְּלָלִים',
  מושג: 'מוּשָּׂג',
  פותר: 'פּוֹתֵר',
  פותרת: 'פּוֹתֶרֶת',
  נכון: 'נָכוֹן',
  מעולה: 'מְעוּלֶּה',
  מדהים: 'מַדְהִים',
  יעד: 'יַעַד',
  שליטה: 'שְׁלִיטָה',

  // Math & fractions (frequently misread without niqqud!)
  שבר: 'שֶׁבֶר',
  שברים: 'שְׁבָרִים',
  השבר: 'הַשֶּׁבֶר',
  לשבר: 'לְשֶׁבֶר',
  מונה: 'מוֹנֶה',
  המונה: 'הַמּוֹנֶה',
  מכנה: 'מְכַנֶּה',
  המכנה: 'הַמְּכַנֶּה',
  שלם: 'שָׁלֵם',
  שלמים: 'שְׁלֵמִים',
  מעורב: 'מְעוֹרָב',
  מדומה: 'מְדוּמֶּה',
  צמצום: 'צִמְצוּם',
  הרחבה: 'הַרְחָבָה',
  חיבור: 'חִיבּוּר',
  חיסור: 'חִיסּוּר',
  כפל: 'כֶּפֶל',
  חילוק: 'חִילוּק',
  מכפלה: 'מַכְפֵּלָה',
  מנה: 'מָנָה',
  שארית: 'שְׁאֵרִית',
  המרה: 'הֲמָרָה',
  סוגריים: 'סוֹגְרַיִם',
  חזקה: 'חֶזְקָה',
  חזקות: 'חֶזְקוֹת',
  שורש: 'שׁוֹרֶשׁ',
  ריבועי: 'רִיבּוּעִי',
  ראשוני: 'רִאשׁוֹנִי',
  פריק: 'פָּרִיק',
  התחלקות: 'הִתְחַלְּקוּת',
  עשרוני: 'עֶשְׂרוֹנִי',
  עשרוניים: 'עֶשְׂרוֹנִיִּים',
  אחוז: 'אָחוּז',
  אחוזים: 'אֲחוּזִים',
  הנחה: 'הֲנָחָה',
  יחס: 'יַחַס',
  'קנה מידה': 'קְנֵה מִידָּה',
  ממוצע: 'מְמוּצָּע',
  מכוון: 'מְכוּוָּן',
  מכוונים: 'מְכוּוָּנִים',
  חיובי: 'חִיוּבִי',
  שלילי: 'שְׁלִילִי',
  משתנה: 'מִשְׁתַּנֶּה',
  נעלם: 'נֶעֱלָם',
  ביטוי: 'בִּיטּוּי',
  אלגברי: 'אַלְגֶּבְּרִי',
  משוואה: 'מַשְׁוָאָה',
  משוואות: 'מַשְׁוָאוֹת',
  הצבה: 'הַצָּבָה',
  מאזניים: 'מֹאזְנַיִם',
  ציר: 'צִיר',
  צירים: 'צִירִים',
  חישוב: 'חִישׁוּב',
  סכום: 'סְכוּם',
  הפרש: 'הֶפְרֵשׁ',

  // Geometry
  שטח: 'שֶׁטַח',
  היקף: 'הֶיקֵף',
  נפח: 'נֶפַח',
  פנים: 'פָּנִים',
  זווית: 'זָוִית',
  זוויות: 'זָוִיּוֹת',
  חדה: 'חַדָּה',
  ישרה: 'יְשָׁרָה',
  קהה: 'קֵהָה',
  שטוחה: 'שְׁטוּחָה',
  קודקוד: 'קָדְקוֹד',
  קודקודיות: 'קָדְקוֹדִיּוֹת',
  צמודות: 'צְמוּדוֹת',
  מתחלפות: 'מִתְחַלְּפוֹת',
  מתאימות: 'מַתְאִימוֹת',
  מקבילים: 'מַקְבִּילִים',
  מאונכים: 'מְאוּנָּכִים',
  צלע: 'צֶלַע',
  צלעות: 'צְלָעוֹת',
  אלכסון: 'אֲלַכְסוֹן',
  גובה: 'גּוֹבַהּ',
  בסיס: 'בָּסִיס',
  משולש: 'מְשׁוּלָּשׁ',
  מרובע: 'מְרוּבָּע',
  מלבן: 'מַלְבֵּן',
  ריבוע: 'רִיבּוּעַ',
  מקבילית: 'מַקְבִּילִית',
  מעוין: 'מְעוּיָּן',
  דלתון: 'דַּלְתּוֹן',
  טרפז: 'טְרָפֵּז',
  מצולע: 'מְצוּלָּע',
  מעגל: 'מַעְגָּל',
  עיגול: 'עִיגּוּל',
  רדיוס: 'רַדְיוּס',
  קוטר: 'קוֹטֶר',
  תיבה: 'תֵּיבָה',
  קובייה: 'קוּבִּיָּה',
  מנסרה: 'מִנְסָרָה',
  גליל: 'גָּלִיל',
  סימטריה: 'סִימֶטְרִיָּה',

  // Everyday & Jewish values homographs
  ספר: 'סֵפֶר',
  חלה: 'חַלָּה',
  פרח: 'פֶּרַח',
  שבת: 'שַׁבָּת',
  דג: 'דָּג',
  גן: 'גַּן',
  נר: 'נֵר',
  לב: 'לֵב',
  עץ: 'עֵץ',
  מלך: 'מֶלֶךְ',
  כלב: 'כֶּלֶב',
  ארץ: 'אֶרֶץ',
  מים: 'מַיִם',
  שמש: 'שֶׁמֶשׁ',
  ירח: 'יָרֵחַ',
  כוכב: 'כּוֹכָב',
  ענן: 'עָנָן',
  חבר: 'חָבֵר',
  חברה: 'חֲבֵרָה',
  גיבור: 'גִּיבּוֹר',
  מטבע: 'מַטְבֵּעַ',
  מטבעות: 'מַטְבְּעוֹת',
  חנות: 'חֲנוּת',
  משחק: 'מִשְׂחָק',
  קול: 'קוֹל',
  זכר: 'זָכָר',
  נקבה: 'נְקֵבָה',
};

const PHRASE_REPLACEMENTS: [RegExp, string][] = [
  [/א[׳']\s*[–-]\s*ת[׳']/g, 'מֵאָלֶף עַד תָּאו'],
  [/ממ["״]ד/g, 'מַמְלַכְתִּי דָּתִי'],
  [/ק["״]מ/g, 'קִילוֹמֶטֶר'],
  [/סמ["״]ר/g, 'סֶנְטִימֶטֶר רָבוּעַ'],
  [/מ["״]ר/g, 'מֶטֶר רָבוּעַ'],
  [/סמ["״]ק/g, 'סֶנְטִימֶטֶר מְעוּקָּב'],
  [/ס["״]מ/g, 'סֶנְטִימֶטֶר'],
  [/מ["״]מ/g, 'מִילִימֶטֶר'],
  [/ק["״]ג/g, 'קִילוֹגְרָם'],
  [/מ["״]ל/g, 'מִילִילִיטֶר'],
  [/ש["״]ח/g, 'שְׁקָלִים'],
  [/תרי["״]ג/g, 'תַּרְיַ״ג'],
  [/כיתה\s+ג[׳']/g, 'כִּיתָּה גִּימֶל'],
  [/כיתה\s+ד[׳']/g, 'כִּיתָּה דָּלֶת'],
  [/כיתה\s+ה[׳']/g, 'כִּיתָּה הֵא'],
  [/כיתה\s+ו[׳']/g, 'כִּיתָּה וָו'],
  [/כיתה\s+ז[׳']/g, 'כִּיתָּה זַיִן'],
  [/האות\s+בית\b/g, 'הָאוֹת בֵּת'],
  [/האות\s+דלת\b/g, 'הָאוֹת דָּאלֶת'],
  [/האות\s+הא\b/g, 'הָאוֹת הֵיי'],
  [/האות\s+וו\b/g, 'הָאוֹת וָאו'],
  [/האות\s+חית\b/g, 'הָאוֹת חֵת'],
  [/האות\s+טית\b/g, 'הָאוֹת טֵת'],
  [/האות\s+למד\b/g, 'הָאוֹת לָאמֶד'],
  [/האות\s+סמך\b/g, 'הָאוֹת סָאמֶךְ'],
  [/האות\s+פא\b/g, 'הָאוֹת פֵּיי'],
  [/האות\s+צדי\b/g, 'הָאוֹת צָאדִי'],
  [/האות\s+תו\b/g, 'הָאוֹת תָּאו'],
  [/כל הכבוד/g, 'כָּל הַכָּבוֹד'],
  [/אור לדעת/g, 'אוֹר לָדַעַת'],
  [/קנה מידה/g, 'קְנֵה מִידָּה'],
];

/** Converts written math expressions & fractions into natural spoken Hebrew */
function verbalizeMathForHebrew(text: string): string {
  let s = text;
  // Mixed numbers like "2 1/2" -> "2 וְחֵצִי"
  s = s.replace(/\b(\d+)\s+(\d+\/\d+)\b/g, (_m, whole: string, frac: string) => {
    const spokenFrac = COMMON_FRACTIONS_HE[frac] || frac.replace('/', ' חֶלְקֵי ');
    return `${whole} וְ${spokenFrac}`;
  });
  // Simple fractions (skip calendar dates like 15/05/2026)
  s = s.replace(/(?<!\/)\b(\d+)\/(\d+)\b(?!\/)/g, (_m, num: string, den: string) => {
    if (den.length === 4) return `${num}/${den}`;
    const key = `${num}/${den}`;
    return COMMON_FRACTIONS_HE[key] || `${num} חֶלְקֵי ${den}`;
  });
  // Math operators & symbols
  s = s
    .replace(/(\d+)\s*°/g, '$1 מַעֲלוֹת')
    .replace(/(\d+(?:\.\d+)?)\s*%/g, '$1 אָחוּז')
    .replace(/²/g, ' בָּרִיבּוּעַ')
    .replace(/³/g, ' בִּשְׁלִישִׁית')
    .replace(/π/g, 'פַּאי')
    .replace(/≈/g, ' בְּעֵרֶךְ שָׁוֶה לְ ')
    .replace(/\s*×\s*/g, ' כָּפוּל ')
    .replace(/\s*÷\s*/g, ' חֶלְקֵי ')
    .replace(/\s*\+\s*/g, ' וְעוֹד ')
    .replace(/\s*=\s*/g, ' שָׁוֶה ')
    .replace(/(\d)\s+-\s+(\d)/g, '$1 פָּחוֹת $2')
    .replace(/(\d)-(\d)(?=\s*(?:=|שָׁוֶה))/g, '$1 פָּחוֹת $2');
  return s;
}

/**
 * Prepares any Hebrew text (vocalized or unvocalized) for high-accuracy TTS playback:
 * 1. Strips emojis & UI arrows
 * 2. Preserves already-vocalized words (e.g. Kindergarten nikud!)
 * 3. Verbalizes fractions, math operators, and school abbreviations
 * 4. Adds precision niqqud to 180+ ambiguous unvocalized Hebrew words!
 */
export function prepareAccurateHebrewForTTS(raw: string): string {
  let clean = raw.replace(/\p{Extended_Pictographic}/gu, '').replace(/\uFE0F/g, '').trim();
  if (!clean) return '';

  // Single Hebrew letter readout (e.g. Kindergarten tracing)
  const bare = clean.replace(/[\u0591-\u05C7]/g, '');
  if (clean.length === 1 && SINGLE_LETTER_SPOKEN[clean]) {
    return `הָאוֹת ${SINGLE_LETTER_SPOKEN[clean]}`;
  }
  if (bare.length === 1 && clean.length > 1) {
    return clean;
  }

  for (const [pattern, replacement] of PHRASE_REPLACEMENTS) {
    clean = clean.replace(pattern, replacement);
  }

  // Standalone Hebrew letter with geresh like א׳ -> אָלֶף
  clean = clean.replace(/(^|\s)([א-ת])[׳'](?=\s|[.,!?]|$)/g, (_m, sp: string, ch: string) => {
    return `${sp}${SINGLE_LETTER_SPOKEN[ch] || ch}`;
  });

  clean = verbalizeMathForHebrew(clean);

  // Token-level dictionary niqqud enrichment ONLY on tokens without existing niqqud!
  clean = clean.replace(/[\u05D0-\u05EA]+/g, (word, offset: number, full: string) => {
    // Check if the character right after this match is already a Hebrew niqqud mark
    const nextChar = full.charCodeAt(offset + word.length);
    if (nextChar >= 0x0591 && nextChar <= 0x05c7) {
      return word;
    }
    if (HEBREW_WORD_NIQQUD[word]) {
      return HEBREW_WORD_NIQQUD[word];
    }
    // Check common single-letter prefixes (ה, ב, ל, מ, ו, כ, ש)
    if (word.length >= 3 && 'הבלמוכש'.includes(word[0])) {
      const stem = word.slice(1);
      if (HEBREW_WORD_NIQQUD[stem]) {
        const prefixMap: Record<string, string> = {
          ה: 'הַ',
          ב: 'בְּ',
          ל: 'לְ',
          מ: 'מִ',
          ו: 'וְ',
          כ: 'כְּ',
          ש: 'שֶׁ',
        };
        return `${prefixMap[word[0]]}${HEBREW_WORD_NIQQUD[stem]}`;
      }
    }
    return word;
  });

  return clean
    .replace(/[→←↓↑•·|]/g, ', ')
    .replace(/\s*—\s*/g, ', ')
    .replace(/["״]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
