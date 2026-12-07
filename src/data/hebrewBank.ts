import type { GradeLevel, Question } from '../types';
import { pickNonRepeating } from '../utils/antiRepeat';

let hqSeq = 1;
const uid = (p: string) => `${p}_${Date.now().toString(36)}_${hqSeq++}`;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export interface HebrewLetterDef {
  letter: string;
  name: string;
  /** Unambiguous vocalized/phonetic spelling so Android & Windows he-IL TTS pronounces every letter accurately! */
  nameSpoken: string;
  wordNikud: string;
  wordPlain: string;
  emoji: string;
  isFinal?: boolean;
}

export const HEBREW_LETTERS: HebrewLetterDef[] = [
  { letter: 'א', name: 'אָלֶף', nameSpoken: 'אָלֶף', wordNikud: 'אַרְיֵה', wordPlain: 'אריה', emoji: '🦁' },
  { letter: 'ב', name: 'בֵּית', nameSpoken: 'בֵּת', wordNikud: 'בַּיִת', wordPlain: 'בית', emoji: '🏠' },
  { letter: 'ג', name: 'גִּימֶל', nameSpoken: 'גִּימֶל', wordNikud: 'גָּמָל', wordPlain: 'גמל', emoji: '🐪' },
  { letter: 'ד', name: 'דָּלֶת', nameSpoken: 'דָּאלֶת', wordNikud: 'דָּג', wordPlain: 'דג', emoji: '🐟' },
  { letter: 'ה', name: 'הֵא', nameSpoken: 'הֵיי', wordNikud: 'הַר', wordPlain: 'הר', emoji: '⛰️' },
  { letter: 'ו', name: 'וָו', nameSpoken: 'וָאו', wordNikud: 'וֶרֶד', wordPlain: 'ורד', emoji: '🌹' },
  { letter: 'ז', name: 'זַיִן', nameSpoken: 'זַיִן', wordNikud: 'זַיִת', wordPlain: 'זית', emoji: '🫒' },
  { letter: 'ח', name: 'חֵית', nameSpoken: 'חֵת', wordNikud: 'חַלָּה', wordPlain: 'חלה', emoji: '🍞' },
  { letter: 'ט', name: 'טֵית', nameSpoken: 'טֵת', wordNikud: 'טַל', wordPlain: 'טל', emoji: '💧' },
  { letter: 'י', name: 'יוֹד', nameSpoken: 'יוֹד', wordNikud: 'יָד', wordPlain: 'יד', emoji: '✋' },
  { letter: 'כ', name: 'כַּף', nameSpoken: 'כַּף', wordNikud: 'כּוֹכָב', wordPlain: 'כוכב', emoji: '⭐' },
  { letter: 'ל', name: 'לָמֶד', nameSpoken: 'לָאמֶד', wordNikud: 'לֵב', wordPlain: 'לב', emoji: '❤️' },
  { letter: 'מ', name: 'מֵם', nameSpoken: 'מֵם', wordNikud: 'מַיִם', wordPlain: 'מים', emoji: '🌊' },
  { letter: 'נ', name: 'נוּן', nameSpoken: 'נוּן', wordNikud: 'נֵר', wordPlain: 'נר', emoji: '🕯️' },
  { letter: 'ס', name: 'סָמֶךְ', nameSpoken: 'סָאמֶךְ', wordNikud: 'סֵפֶר', wordPlain: 'ספר', emoji: '📖' },
  { letter: 'ע', name: 'עַיִן', nameSpoken: 'עַיִן', wordNikud: 'עֵץ', wordPlain: 'עץ', emoji: '🌳' },
  { letter: 'פ', name: 'פֵּא', nameSpoken: 'פֵּיי', wordNikud: 'פֶּרַח', wordPlain: 'פרח', emoji: '🌸' },
  { letter: 'צ', name: 'צָדִי', nameSpoken: 'צָאדִי', wordNikud: 'צְבִי', wordPlain: 'צבי', emoji: '🦌' },
  { letter: 'ק', name: 'קוֹף', nameSpoken: 'קוֹף', wordNikud: 'קֶשֶׁת', wordPlain: 'קשת', emoji: '🌈' },
  { letter: 'ר', name: 'רֵישׁ', nameSpoken: 'רֵישׁ', wordNikud: 'רִמּוֹן', wordPlain: 'רימון', emoji: '🍎' },
  { letter: 'ש', name: 'שִׁין', nameSpoken: 'שִׁין', wordNikud: 'שֶׁמֶשׁ', wordPlain: 'שמש', emoji: '☀️' },
  { letter: 'ת', name: 'תָּו', nameSpoken: 'תָּאו', wordNikud: 'תַּפּוּחַ', wordPlain: 'תפוח', emoji: '🍏' },
  { letter: 'ך', name: 'כַּף סוֹפִית', nameSpoken: 'כַּף סוֹפִית', wordNikud: 'מֶלֶךְ', wordPlain: 'מלך', emoji: '👑', isFinal: true },
  { letter: 'ם', name: 'מֵם סוֹפִית', nameSpoken: 'מֵם סוֹפִית', wordNikud: 'שָׁלוֹם', wordPlain: 'שלום', emoji: '🕊️', isFinal: true },
  { letter: 'ן', name: 'נוּן סוֹפִית', nameSpoken: 'נוּן סוֹפִית', wordNikud: 'גַּן', wordPlain: 'גן', emoji: '🌻', isFinal: true },
  { letter: 'ף', name: 'פֵּא סוֹפִית', nameSpoken: 'פֵּיי סוֹפִית', wordNikud: 'כַּף', wordPlain: 'כף', emoji: '🥄', isFinal: true },
  { letter: 'ץ', name: 'צָדִי סוֹפִית', nameSpoken: 'צָאדִי סוֹפִית', wordNikud: 'עֵץ', wordPlain: 'עץ', emoji: '🌳', isFinal: true },
];

export interface HebrewWordEntry {
  nikud: string;
  plain: string;
  emoji: string;
  vowelGroup: 'a' | 'ie' | 'ou' | 'mixed';
  tiles: string[];
  spokenHint: string;
}

/** 82 rich nikud words for a full year of joyful Kindergarten & Grade 1 Hebrew reading! */
export const HEBREW_WORD_BANK: HebrewWordEntry[] = [
  // Beloved family, Shabbat & Kamatz/Patach (A) — 30 words
  { nikud: 'אַבָּא', plain: 'אבא', emoji: '👨', vowelGroup: 'a', tiles: ['אַ', 'בָּ', 'א'], spokenHint: 'מתחיל בצליל אַה: אַבָּא!' },
  { nikud: 'תְּהִילָּה', plain: 'תהילה', emoji: '🌟', vowelGroup: 'ie', tiles: ['תְּ', 'הִי', 'לָּ', 'ה'], spokenHint: 'השם המיוחד והיפה שלך — תְּהִילָּה!' },
  { nikud: 'אִמָּא', plain: 'אמא', emoji: '👩', vowelGroup: 'ie', tiles: ['אִ', 'מָּ', 'א'], spokenHint: 'מתחיל בצליל אִי: אִמָּא!' },
  { nikud: 'אֱלִיאָב', plain: 'אליאב', emoji: '🔭', vowelGroup: 'ie', tiles: ['אֱ', 'לִי', 'אָ', 'ב'], spokenHint: 'שם של אח גדול ואלוף: אֱלִיאָב!' },
  { nikud: 'הוֹדָיָה', plain: 'הודיה', emoji: '🌺', vowelGroup: 'ou', tiles: ['הוֹ', 'דָ', 'יָ', 'ה'], spokenHint: 'שם של אחות נהדרת: הוֹדָיָה!' },
  { nikud: 'שַׁבָּת', plain: 'שבת', emoji: '🍷', vowelGroup: 'a', tiles: ['שַׁ', 'בָּ', 'ת'], spokenHint: 'שַׁבָּת שָׁלוֹם!' },
  { nikud: 'חַלָּה', plain: 'חלה', emoji: '🍞', vowelGroup: 'a', tiles: ['חַ', 'לָּ', 'ה'], spokenHint: 'אוכלים אותה בסעודת שַׁבָּת: חַלָּה!' },
  { nikud: 'דָּג', plain: 'דג', emoji: '🐟', vowelGroup: 'a', tiles: ['דָּ', 'ג'], spokenHint: 'שוחה במים: דָּג!' },
  { nikud: 'יָד', plain: 'יד', emoji: '✋', vowelGroup: 'a', tiles: ['יָ', 'ד'], spokenHint: 'יש לנו שתיים כאלה: יָד!' },
  { nikud: 'גַּן', plain: 'גן', emoji: '🌻', vowelGroup: 'a', tiles: ['גַּ', 'ן'], spokenHint: 'המקום השמח שבו לומדים ומשחקים: גַּן!' },
  { nikud: 'הַר', plain: 'הר', emoji: '⛰️', vowelGroup: 'a', tiles: ['הַ', 'ר'], spokenHint: 'גבוה מאוד בטבע: הַר!' },
  { nikud: 'בַּיִת', plain: 'בית', emoji: '🏠', vowelGroup: 'a', tiles: ['בַּ', 'יִ', 'ת'], spokenHint: 'המקום החם של המשפחה: בַּיִת!' },
  { nikud: 'סַבָּא', plain: 'סבא', emoji: '👴', vowelGroup: 'a', tiles: ['סַ', 'בָּ', 'א'], spokenHint: 'אבא של אבא או אמא: סַבָּא!' },
  { nikud: 'סַבְתָּא', plain: 'סבתא', emoji: '👵', vowelGroup: 'a', tiles: ['סַבְ', 'תָּ', 'א'], spokenHint: 'אמא של אבא או אמא: סַבְתָּא!' },
  { nikud: 'יָם', plain: 'ים', emoji: '🌊', vowelGroup: 'a', tiles: ['יָ', 'ם'], spokenHint: 'גדול וכחול עם גלים: יָם!' },
  { nikud: 'כַּף', plain: 'כף', emoji: '🥄', vowelGroup: 'a', tiles: ['כַּ', 'ף'], spokenHint: 'אוכלים איתה מרק: כַּף!' },
  { nikud: 'צַב', plain: 'צב', emoji: '🐢', vowelGroup: 'a', tiles: ['צַ', 'ב'], spokenHint: 'הולך לאט עם בית על הגב: צַב!' },
  { nikud: 'גָּמָל', plain: 'גמל', emoji: '🐪', vowelGroup: 'a', tiles: ['גָּ', 'מָ', 'ל'], spokenHint: 'מטייל במדבר עם דבשת: גָּמָל!' },
  { nikud: 'בָּנָנָה', plain: 'בננה', emoji: '🍌', vowelGroup: 'a', tiles: ['בָּ', 'נָ', 'נָ', 'ה'], spokenHint: 'פרי צהוב ומתוק: בָּנָנָה!' },
  { nikud: 'מַתָּנָה', plain: 'מתנה', emoji: '🎁', vowelGroup: 'a', tiles: ['מַ', 'תָּ', 'נָ', 'ה'], spokenHint: 'מקבלים ביום הולדת: מַתָּנָה!' },
  { nikud: 'פָּרָה', plain: 'פרה', emoji: '🐄', vowelGroup: 'a', tiles: ['פָּ', 'רָ', 'ה'], spokenHint: 'נותנת לנו חלב ברפת: פָּרָה!' },
  { nikud: 'חָלָב', plain: 'חלב', emoji: '🥛', vowelGroup: 'a', tiles: ['חָ', 'לָ', 'ב'], spokenHint: 'משקה לבן וטעים: חָלָב!' },
  { nikud: 'דְּבַשׁ', plain: 'דבש', emoji: '🍯', vowelGroup: 'a', tiles: ['דְּ', 'בַ', 'שׁ'], spokenHint: 'מתוק מאוד בראש השנה: דְּבַשׁ!' },
  { nikud: 'פַּרְפַּר', plain: 'פרפר', emoji: '🦋', vowelGroup: 'a', tiles: ['פַּרְ', 'פַּ', 'ר'], spokenHint: 'עף צבעוני מעל הפרחים: פַּרְפַּר!' },
  { nikud: 'זַיִת', plain: 'זית', emoji: '🫒', vowelGroup: 'a', tiles: ['זַ', 'יִ', 'ת'], spokenHint: 'פרי משבעת המינים של ארץ ישראל: זַיִת!' },
  { nikud: 'מַיִם', plain: 'מים', emoji: '💧', vowelGroup: 'a', tiles: ['מַ', 'יִ', 'ם'], spokenHint: 'שותים כשצמאים: מַיִם!' },
  { nikud: 'עָנָן', plain: 'ענן', emoji: '☁️', vowelGroup: 'a', tiles: ['עָ', 'נָ', 'ן'], spokenHint: 'שט לבן בשמיים: עָנָן!' },
  { nikud: 'תָּמָר', plain: 'תמר', emoji: '🌴', vowelGroup: 'a', tiles: ['תָּ', 'מָ', 'ר'], spokenHint: 'פרי מתוק משבעת המינים: תָּמָר!' },
  { nikud: 'חָתוּל', plain: 'חתול', emoji: '🐱', vowelGroup: 'a', tiles: ['חָ', 'תוּ', 'ל'], spokenHint: 'אומר מיאו ומגרגר: חָתוּל!' },
  { nikud: 'אַרְיֵה', plain: 'אריה', emoji: '🦁', vowelGroup: 'a', tiles: ['אַרְ', 'יֵ', 'ה'], spokenHint: 'מלך החיות האמיץ: אַרְיֵה!' },
  { nikud: 'אָרְנָב', plain: 'ארנב', emoji: '🐰', vowelGroup: 'a', tiles: ['אָרְ', 'נָ', 'ב'], spokenHint: 'קופץ ואוהב גזר: אָרְנָב!' },
  { nikud: 'בַּרְוָז', plain: 'ברווז', emoji: '🦆', vowelGroup: 'a', tiles: ['בַּרְ', 'וָ', 'ז'], spokenHint: 'שוחה באגם ואומר גע גע: בַּרְוָז!' },

  // Chirik / Tzere / Segol (I & E) — 26 words
  { nikud: 'נֵר', plain: 'נר', emoji: '🕯️', vowelGroup: 'ie', tiles: ['נֵ', 'ר'], spokenHint: 'מדליקים בערב שַׁבָּת וחנוכה: נֵר!' },
  { nikud: 'לֵב', plain: 'לב', emoji: '❤️', vowelGroup: 'ie', tiles: ['לֵ', 'ב'], spokenHint: 'פועם בחזה באהבה: לֵב!' },
  { nikud: 'עֵץ', plain: 'עץ', emoji: '🌳', vowelGroup: 'ie', tiles: ['עֵ', 'ץ'], spokenHint: 'צומח בגינה ונותן צל ופירות: עֵץ!' },
  { nikud: 'סֵפֶר', plain: 'ספר', emoji: '📖', vowelGroup: 'ie', tiles: ['סֵ', 'פֶ', 'ר'], spokenHint: 'קוראים בו סיפורים יפים: סֵפֶר!' },
  { nikud: 'שֶׁמֶשׁ', plain: 'שמש', emoji: '☀️', vowelGroup: 'ie', tiles: ['שֶׁ', 'מֶ', 'שׁ'], spokenHint: 'מאירה בשמיים בבוקר: שֶׁמֶשׁ!' },
  { nikud: 'פֶּרַח', plain: 'פרח', emoji: '🌸', vowelGroup: 'ie', tiles: ['פֶּ', 'רַ', 'ח'], spokenHint: 'פורח וצבעוני בגינה: פֶּרַח!' },
  { nikud: 'שִׁיר', plain: 'שיר', emoji: '🎵', vowelGroup: 'ie', tiles: ['שִׁי', 'ר'], spokenHint: 'שרים ביחד בשמחה: שִׁיר!' },
  { nikud: 'כֶּלֶב', plain: 'כלב', emoji: '🐶', vowelGroup: 'ie', tiles: ['כֶּ', 'לֶ', 'ב'], spokenHint: 'חיה חמודה שאוהבת לשחק: כֶּלֶב!' },
  { nikud: 'מֶלֶךְ', plain: 'מלך', emoji: '👑', vowelGroup: 'ie', tiles: ['מֶ', 'לֶ', 'ךְ'], spokenHint: 'חובש כתר של זהב: מֶלֶךְ!' },
  { nikud: 'קֶשֶׁת', plain: 'קשת', emoji: '🌈', vowelGroup: 'ie', tiles: ['קֶ', 'שֶׁ', 'ת'], spokenHint: 'צבעונית בשמיים אחרי הגשם: קֶשֶׁת!' },
  { nikud: 'וֶרֶד', plain: 'ורד', emoji: '🌹', vowelGroup: 'ie', tiles: ['וֶ', 'רֶ', 'ד'], spokenHint: 'פרח אדום וריחני: וֶרֶד!' },
  { nikud: 'דֶּגֶל', plain: 'דגל', emoji: '🇮🇱', vowelGroup: 'ie', tiles: ['דֶּ', 'גֶ', 'ל'], spokenHint: 'כחול ולבן של מדינת ישראל: דֶּגֶל!' },
  { nikud: 'גֶּשֶׁם', plain: 'גשם', emoji: '🌧️', vowelGroup: 'ie', tiles: ['גֶּ', 'שֶׁ', 'ם'], spokenHint: 'יורד בחורף ומשקה את האדמה: גֶּשֶׁם!' },
  { nikud: 'שֶׁלֶג', plain: 'שלג', emoji: '❄️', vowelGroup: 'ie', tiles: ['שֶׁ', 'לֶ', 'ג'], spokenHint: 'לבן וקר שיורד בחרמון ובירושלים: שֶׁלֶג!' },
  { nikud: 'גֶּזֶר', plain: 'גזר', emoji: '🥕', vowelGroup: 'ie', tiles: ['גֶּ', 'זֶ', 'ר'], spokenHint: 'ירק כתום וטעים: גֶּזֶר!' },
  { nikud: 'לֶחֶם', plain: 'לחם', emoji: '🥖', vowelGroup: 'ie', tiles: ['לֶ', 'חֶ', 'ם'], spokenHint: 'מברכים עליו המוציא: לֶחֶם!' },
  { nikud: 'פִּיל', plain: 'פיל', emoji: '🐘', vowelGroup: 'ie', tiles: ['פִּי', 'ל'], spokenHint: 'חיה גדולה עם חדק ארוך: פִּיל!' },
  { nikud: 'קִיר', plain: 'קיר', emoji: '🧱', vowelGroup: 'ie', tiles: ['קִי', 'ר'], spokenHint: 'בונה את החדרים בבית: קִיר!' },
  { nikud: 'תִּיק', plain: 'תיק', emoji: '🎒', vowelGroup: 'ie', tiles: ['תִּי', 'ק'], spokenHint: 'לוקחים איתנו לגן ולבית הספר: תִּיק!' },
  { nikud: 'צְבִי', plain: 'צבי', emoji: '🦌', vowelGroup: 'ie', tiles: ['צְ', 'בִי'], spokenHint: 'רץ מהר מאוד בארץ ישראל: צְבִי!' },
  { nikud: 'רִמּוֹן', plain: 'רימון', emoji: '🍎', vowelGroup: 'ie', tiles: ['רִ', 'מּוֹ', 'ן'], spokenHint: 'פרי אדום מלא גרעינים לראש השנה: רִמּוֹן!' },
  { nikud: 'צִפּוֹר', plain: 'ציפור', emoji: '🐦', vowelGroup: 'ie', tiles: ['צִ', 'פּוֹ', 'ר'], spokenHint: 'עפה בשמיים ומצייצת בבוקר: צִפּוֹר!' },
  { nikud: 'כִּסֵּא', plain: 'כיסא', emoji: '🪑', vowelGroup: 'ie', tiles: ['כִּ', 'סֵּ', 'א'], spokenHint: 'יושבים עליו ליד השולחן: כִּסֵּא!' },
  { nikud: 'יֶלֶד', plain: 'ילד', emoji: '👦', vowelGroup: 'ie', tiles: ['יֶ', 'לֶ', 'ד'], spokenHint: 'חבר טוב מהגן: יֶלֶד!' },
  { nikud: 'יַלְדָּה', plain: 'ילדה', emoji: '👧', vowelGroup: 'a', tiles: ['יַלְ', 'דָּ', 'ה'], spokenHint: 'חברה מתוקה מהגן: יַלְדָּה!' },
  { nikud: 'בֵּיצָה', plain: 'ביצה', emoji: '🥚', vowelGroup: 'ie', tiles: ['בֵּי', 'צָ', 'ה'], spokenHint: 'אוכלים בארוחת בוקר: בֵּיצָה!' },

  // Cholam / Shuruk / Kubutz (O & U) — 24 words
  { nikud: 'אוֹר', plain: 'אור', emoji: '✨', vowelGroup: 'ou', tiles: ['אוֹ', 'ר'], spokenHint: 'מאיר לנו את הדרך: אוֹר!' },
  { nikud: 'שָׁלוֹם', plain: 'שלום', emoji: '🤝', vowelGroup: 'ou', tiles: ['שָׁ', 'לוֹ', 'ם'], spokenHint: 'ברכה יפה בכל בוקר ובשבת: שָׁלוֹם!' },
  { nikud: 'תּוֹרָה', plain: 'תורה', emoji: '📜', vowelGroup: 'ou', tiles: ['תּוֹ', 'רָ', 'ה'], spokenHint: 'המתנה היקרה של עם ישראל: תּוֹרָה!' },
  { nikud: 'סוּס', plain: 'סוס', emoji: '🐴', vowelGroup: 'ou', tiles: ['סוּ', 'ס'], spokenHint: 'דוהר מהר בשדה: סוּס!' },
  { nikud: 'תּוּת', plain: 'תות', emoji: '🍓', vowelGroup: 'ou', tiles: ['תּוּ', 'ת'], spokenHint: 'פרי אדום ומתוק: תּוּת!' },
  { nikud: 'כּוֹכָב', plain: 'כוכב', emoji: '⭐', vowelGroup: 'ou', tiles: ['כּוֹ', 'כָ', 'ב'], spokenHint: 'נוצץ בלילה בשמיים: כּוֹכָב!' },
  { nikud: 'תַּפּוּחַ', plain: 'תפוח', emoji: '🍏', vowelGroup: 'ou', tiles: ['תַּ', 'פּוּ', 'חַ'], spokenHint: 'אוכלים עם דבש בראש השנה: תַּפּוּחַ!' },
  { nikud: 'דֹּב', plain: 'דוב', emoji: '🐻', vowelGroup: 'ou', tiles: ['דֹּ', 'ב'], spokenHint: 'חיה גדולה שאוהבת דבש: דֹּב!' },
  { nikud: 'קוֹף', plain: 'קוף', emoji: '🐒', vowelGroup: 'ou', tiles: ['קוֹ', 'ף'], spokenHint: 'מטפס על עצים ואוהב בננה: קוֹף!' },
  { nikud: 'כּוֹס', plain: 'כוס', emoji: '🥤', vowelGroup: 'ou', tiles: ['כּוֹ', 'ס'], spokenHint: 'שותים ממנה מים או מיץ ענבים: כּוֹס!' },
  { nikud: 'יוֹנָה', plain: 'יונה', emoji: '🕊️', vowelGroup: 'ou', tiles: ['יוֹ', 'נָ', 'ה'], spokenHint: 'הציפור הלבנה של השלום: יוֹנָה!' },
  { nikud: 'שׁוֹפָר', plain: 'שופר', emoji: '📯', vowelGroup: 'ou', tiles: ['שׁוֹ', 'פָ', 'ר'], spokenHint: 'תוקעים בו בראש השנה: שׁוֹפָר!' },
  { nikud: 'כּוֹבַע', plain: 'כובע', emoji: '🧢', vowelGroup: 'ou', tiles: ['כּוֹ', 'בַ', 'ע'], spokenHint: 'חובשים על הראש בשמש: כּוֹבַע!' },
  { nikud: 'אוֹטוֹ', plain: 'אוטו', emoji: '🚗', vowelGroup: 'ou', tiles: ['אוֹ', 'טוֹ'], spokenHint: 'נוסעים בו לטיול משפחתי: אוֹטוֹ!' },
  { nikud: 'בָּלוֹן', plain: 'בלון', emoji: '🎈', vowelGroup: 'ou', tiles: ['בָּ', 'לוֹ', 'ן'], spokenHint: 'עף גבוה ביום הולדת: בָּלוֹן!' },
  { nikud: 'שָׁעוֹן', plain: 'שעון', emoji: '⏰', vowelGroup: 'ou', tiles: ['שָׁ', 'עוֹ', 'ן'], spokenHint: 'מראה לנו מה השעה: שָׁעוֹן!' },
  { nikud: 'אַרְמוֹן', plain: 'ארמון', emoji: '🏰', vowelGroup: 'ou', tiles: ['אַרְ', 'מוֹ', 'ן'], spokenHint: 'בונים בחול בים או לסיפור על מלך: אַרְמוֹן!' },
  { nikud: 'עוּגָה', plain: 'עוגה', emoji: '🎂', vowelGroup: 'ou', tiles: ['עוּ', 'גָ', 'ה'], spokenHint: 'אופים לשבת וליום הולדת: עוּגָה!' },
  { nikud: 'סֻכָּה', plain: 'סוכה', emoji: '🌿', vowelGroup: 'ou', tiles: ['סֻ', 'כָּ', 'ה'], spokenHint: 'יושבים בה בחג הסוכות: סֻכָּה!' },
  { nikud: 'לוּלָב', plain: 'לולב', emoji: '🌾', vowelGroup: 'ou', tiles: ['לוּ', 'לָ', 'ב'], spokenHint: 'מארבעת המינים בסוכות: לוּלָב!' },
  { nikud: 'כַּדּוּר', plain: 'כדור', emoji: '⚽', vowelGroup: 'ou', tiles: ['כַּ', 'דּוּ', 'ר'], spokenHint: 'משחקים ומתמסרים איתו בחצר: כַּדּוּר!' },
  { nikud: 'בֻּבָּה', plain: 'בובה', emoji: '🪆', vowelGroup: 'ou', tiles: ['בֻּ', 'בָּ', 'ה'], spokenHint: 'משחק אהוב בבית ובגן: בֻּבָּה!' },
  { nikud: 'שֻׁלְחָן', plain: 'שולחן', emoji: '🍽️', vowelGroup: 'ou', tiles: ['שֻׁלְ', 'חָ', 'ן'], spokenHint: 'יושבים סביבו בסעודת שבת: שֻׁלְחָן!' },
  { nikud: 'יַנְשׁוּף', plain: 'ינשוף', emoji: '🦉', vowelGroup: 'ou', tiles: ['יַנְ', 'שׁוּ', 'ף'], spokenHint: 'ציפור חכמה שערה בלילה: יַנְשׁוּף!' },
];

export const TRACING_SPECIAL_WORDS: { text: string; label: string; emoji: string; spoken: string }[] = [
  { text: 'תְּהִילָּה', label: 'תהילה (השם שלי!)', emoji: '🌟', spoken: 'תְּהִילָּה' },
  { text: 'אַבָּא', label: 'אבא', emoji: '👨', spoken: 'אַבָּא' },
  { text: 'אִמָּא', label: 'אמא', emoji: '👩', spoken: 'אִמָּא' },
  { text: 'אֱלִיאָב', label: 'אליאב', emoji: '🔭', spoken: 'אֱלִיאָב' },
  { text: 'הוֹדָיָה', label: 'הודיה', emoji: '🦋', spoken: 'הוֹדָיָה' },
  { text: 'סַבָּא', label: 'סבא', emoji: '👴', spoken: 'סַבָּא' },
  { text: 'סַבְתָּא', label: 'סבתא', emoji: '👵', spoken: 'סַבְתָּא' },
  { text: 'שַׁבָּת', label: 'שבת', emoji: '🕯️', spoken: 'שַׁבָּת' },
  { text: 'חַלָּה', label: 'חלה', emoji: '🍞', spoken: 'חַלָּה' },
  { text: 'אוֹר', label: 'אור', emoji: '✨', spoken: 'אוֹר' },
  { text: 'שָׁלוֹם', label: 'שלום', emoji: '🕊️', spoken: 'שָׁלוֹם' },
  { text: 'תּוֹרָה', label: 'תורה', emoji: '📜', spoken: 'תּוֹרָה' },
  { text: 'בַּיִת', label: 'בית', emoji: '🏠', spoken: 'בַּיִת' },
  { text: 'לֵב', label: 'לב', emoji: '❤️', spoken: 'לֵב' },
  { text: 'פֶּרַח', label: 'פרח', emoji: '🌸', spoken: 'פֶּרַח' },
  { text: 'שֶׁמֶשׁ', label: 'שמש', emoji: '☀️', spoken: 'שֶׁמֶשׁ' },
  { text: 'סֵפֶר', label: 'ספר', emoji: '📖', spoken: 'סֵפֶר' },
  { text: 'גַּן', label: 'גן', emoji: '🌻', spoken: 'גַּן' },
  { text: 'דָּג', label: 'דג', emoji: '🐟', spoken: 'דָּג' },
  { text: 'תּוּת', label: 'תות', emoji: '🍓', spoken: 'תּוּת' },
  { text: 'עֵץ', label: 'עץ', emoji: '🌳', spoken: 'עֵץ' },
  { text: 'נֵר', label: 'נר', emoji: '🕯️', spoken: 'נֵר' },
  { text: 'שִׁיר', label: 'שיר', emoji: '🎵', spoken: 'שִׁיר' },
  { text: 'כּוֹכָב', label: 'כוכב', emoji: '⭐', spoken: 'כּוֹכָב' },
  { text: 'קֶשֶׁת', label: 'קשת', emoji: '🌈', spoken: 'קֶשֶׁת' },
];

const NIKUD_SYLLABLES = {
  a: [
    { syl: 'אַ', sound: 'אַה (אָלֶף עִם פַּתַח)', spokenSyl: 'אַה', word: 'אַבָּא', emoji: '👨' },
    { syl: 'בַּ', sound: 'בַּה (בֵּת עִם פַּתַח)', spokenSyl: 'בַּה', word: 'בַּיִת', emoji: '🏠' },
    { syl: 'גַּ', sound: 'גַּה (גִּימֶל עִם פַּתַח)', spokenSyl: 'גַּה', word: 'גַּן', emoji: '🌻' },
    { syl: 'דָּ', sound: 'דַּה (דָּאלֶת עִם קָמַץ)', spokenSyl: 'דַּה', word: 'דָּג', emoji: '🐟' },
    { syl: 'חַ', sound: 'חַה (חֵת עִם פַּתַח)', spokenSyl: 'חַה', word: 'חַלָּה', emoji: '🍞' },
    { syl: 'שַׁ', sound: 'שַׁה (שִׁין עִם פַּתַח)', spokenSyl: 'שַׁה', word: 'שַׁבָּת', emoji: '🍷' },
    { syl: 'תַּ', sound: 'תַּה (תָּאו עִם פַּתַח)', spokenSyl: 'תַּה', word: 'תַּפּוּחַ', emoji: '🍏' },
    { syl: 'מַ', sound: 'מַה (מֵם עִם פַּתַח)', spokenSyl: 'מַה', word: 'מַיִם', emoji: '💧' },
    { syl: 'סַ', sound: 'סַה (סָאמֶךְ עִם פַּתַח)', spokenSyl: 'סַה', word: 'סַבָּא', emoji: '👴' },
  ],
  ie: [
    { syl: 'אִ', sound: 'אִי (אָלֶף עִם חִירִיק)', spokenSyl: 'אִי', word: 'אִמָּא', emoji: '👩' },
    { syl: 'שִׁי', sound: 'שִׁי (שִׁין עִם חִירִיק)', spokenSyl: 'שִׁי', word: 'שִׁיר', emoji: '🎵' },
    { syl: 'פִּי', sound: 'פִּי (פֵּיי עִם חִירִיק)', spokenSyl: 'פִּי', word: 'פִּיל', emoji: '🐘' },
    { syl: 'נֵ', sound: 'נֵיי (נוּן עִם צֵירֵי)', spokenSyl: 'נֵיי', word: 'נֵר', emoji: '🕯️' },
    { syl: 'לֵ', sound: 'לֵיי (לָאמֶד עִם צֵירֵי)', spokenSyl: 'לֵיי', word: 'לֵב', emoji: '❤️' },
    { syl: 'סֵ', sound: 'סֵיי (סָאמֶךְ עִם צֵירֵי)', spokenSyl: 'סֵיי', word: 'סֵפֶר', emoji: '📖' },
    { syl: 'פֶּ', sound: 'פֶּה (פֵּיי עִם סֶגּוֹל)', spokenSyl: 'פֶּה', word: 'פֶּרַח', emoji: '🌸' },
    { syl: 'שֶׁ', sound: 'שֶׁה (שִׁין עִם סֶגּוֹל)', spokenSyl: 'שֶׁה', word: 'שֶׁמֶשׁ', emoji: '☀️' },
    { syl: 'מֶ', sound: 'מֶה (מֵם עִם סֶגּוֹל)', spokenSyl: 'מֶה', word: 'מֶלֶךְ', emoji: '👑' },
  ],
  ou: [
    { syl: 'אוֹ', sound: 'אוֹ (אָלֶף עִם חוֹלָם)', spokenSyl: 'אוֹ', word: 'אוֹר', emoji: '✨' },
    { syl: 'תּוֹ', sound: 'תּוֹ (תָּאו עִם חוֹלָם)', spokenSyl: 'תּוֹ', word: 'תּוֹרָה', emoji: '📜' },
    { syl: 'כּוֹ', sound: 'כּוֹ (כַּף עִם חוֹלָם)', spokenSyl: 'כּוֹ', word: 'כּוֹכָב', emoji: '⭐' },
    { syl: 'יוֹ', sound: 'יוֹ (יוֹד עִם חוֹלָם)', spokenSyl: 'יוֹ', word: 'יוֹנָה', emoji: '🕊️' },
    { syl: 'שׁוֹ', sound: 'שׁוֹ (שִׁין עִם חוֹלָם)', spokenSyl: 'שׁוֹ', word: 'שׁוֹפָר', emoji: '📯' },
    { syl: 'סוּ', sound: 'סוּ (סָאמֶךְ עִם שׁוּרוּק)', spokenSyl: 'סוּ', word: 'סוּס', emoji: '🐴' },
    { syl: 'תּוּ', sound: 'תּוּ (תָּאו עִם שׁוּרוּק)', spokenSyl: 'תּוּ', word: 'תּוּת', emoji: '🍓' },
    { syl: 'עוּ', sound: 'עוּ (עַיִן עִם שׁוּרוּק)', spokenSyl: 'עוּ', word: 'עוּגָה', emoji: '🎂' },
  ],
};

/** Rhyming pairs for joyful Kindergarten phonological awareness! */
const RHYME_SETS = [
  { word: 'גַּן', emoji: '🌻', rhyme: 'עָנָן', rhymeEmoji: '☁️', distractors: ['🐟 דָּג', '☀️ שֶׁמֶשׁ', '🐴 סוּס'] },
  { word: 'תּוּת', emoji: '🍓', rhyme: 'חוּט', rhymeEmoji: '🧵', distractors: ['📖 סֵפֶר', '🌳 עֵץ', '🏠 בַּיִת'] },
  { word: 'נֵר', emoji: '🕯️', rhyme: 'חָבֵר', rhymeEmoji: '🤝', distractors: ['🌸 פֶּרַח', '🍞 חַלָּה', '⭐ כּוֹכָב'] },
  { word: 'בַּיִת', emoji: '🏠', rhyme: 'זַיִת', rhymeEmoji: '🫒', distractors: ['🐶 כֶּלֶב', '🎈 בָּלוֹן', '🦁 אַרְיֵה'] },
  { word: 'שִׁיר', emoji: '🎵', rhyme: 'קִיר', rhymeEmoji: '🧱', distractors: ['🥕 גֶּזֶר', '🐄 פָּרָה', '👑 מֶלֶךְ'] },
  { word: 'רִמּוֹן', emoji: '🍎', rhyme: 'בָּלוֹן', rhymeEmoji: '🎈', distractors: ['❤️ לֵב', '🌊 יָם', '🐢 צַב'] },
  { word: 'חַלָּה', emoji: '🍞', rhyme: 'כַּלָּה', rhymeEmoji: '💐', distractors: ['💧 מַיִם', '🐒 קוֹף', '🎒 תִּיק'] },
  { word: 'יָד', emoji: '✋', rhyme: 'כַּד', rhymeEmoji: '🏺', distractors: ['☀️ שֶׁמֶשׁ', '🦋 פַּרְפַּר', '🍌 בָּנָנָה'] },
  { word: 'שָׁלוֹם', emoji: '🕊️', rhyme: 'חֲלוֹם', rhymeEmoji: '🌙', distractors: ['🌳 עֵץ', '📖 סֵפֶר', '🐘 פִּיל'] },
  { word: 'אוֹר', emoji: '✨', rhyme: 'צִפּוֹר', rhymeEmoji: '🐦', distractors: ['🍯 דְּבַשׁ', '🎂 עוּגָה', '⚽ כַּדּוּר'] },
];

const SENTENCES_GRADE1 = [
  {
    sentence: 'אַבָּא בָּא הַבַּיְתָה עִם חַלָּה.',
    questionHe: 'מָה הֵבִיא אַבָּא הַבַּיְתָה?',
    audioHe: 'קִרְאִי אֶת הַמִּשְׁפָּט: אַבָּא בָּא הַבַּיְתָה עִם חַלָּה. מָה הֵבִיא אַבָּא הַבַּיְתָה?',
    emoji: '🍞',
    options: ['🍞 חַלָּה', '🐟 דָּג', '🐴 סוּס', '🌈 קֶשֶׁת'],
    correct: '🍞 חַלָּה',
    hint1: 'חַפְּשִׂי אֶת הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט — הִיא מַתְחִילָה בָּאוֹת חֵת!',
    hint2: 'אוֹכְלִים אֶת זֶה בִּסְעוּדַת שַׁבָּת — הִסְתַּכְּלִי בַּתְּמוּנוֹת!',
  },
  {
    sentence: 'אִמָּא מַדְלִיקָה נֵרוֹת שַׁבָּת.',
    questionHe: 'מָה אִמָּא מַדְלִיקָה?',
    audioHe: 'אִמָּא מַדְלִיקָה נֵרוֹת שַׁבָּת. מָה אִמָּא מַדְלִיקָה?',
    emoji: '🕯️',
    options: ['🕯️ נֵרוֹת שַׁבָּת', '🌳 עֵץ', '📖 סֵפֶר', '🍓 תּוּת'],
    correct: '🕯️ נֵרוֹת שַׁבָּת',
    hint1: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת נוּן!',
    hint2: 'זֶה מֵאִיר אֶת הַבַּיִת בְּעֶרֶב שַׁבָּת!',
  },
  {
    sentence: 'תְּהִילָּה קוֹטֶפֶת פֶּרַח יָפֶה בַּגָּן.',
    questionHe: 'אֵיפֹה תְּהִילָּה קוֹטֶפֶת פֶּרַח?',
    audioHe: 'תְּהִילָּה קוֹטֶפֶת פֶּרַח יָפֶה בַּגָּן. אֵיפֹה תְּהִילָּה קוֹטֶפֶת פֶּרַח?',
    emoji: '🌸',
    options: ['🌻 בַּגָּן', '⛰️ בָּהָר', '🌊 בַּיָּם', '🏠 בַּבַּיִת'],
    correct: '🌻 בַּגָּן',
    hint1: 'חַפְּשִׂי אֶת הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'יֵשׁ בַּמָּקוֹם הַזֶּה הַרְבֵּה פְּרָחִים וּמַתְחִיל בְּבֵית וְגִּימֶל!',
  },
  {
    sentence: 'הַשֶּׁמֶשׁ זוֹרַחַת בַּשָּׁמַיִם בַּבֹּקֶר.',
    questionHe: 'מָה זוֹרַחַת בַּשָּׁמַיִם?',
    audioHe: 'הַשֶּׁמֶשׁ זוֹרַחַת בַּשָּׁמַיִם בַּבֹּקֶר. מָה זוֹרַחַת בַּשָּׁמַיִם?',
    emoji: '☀️',
    options: ['☀️ הַשֶּׁמֶשׁ', '🐟 הַדָּג', '🍎 הָרִמּוֹן', '🐶 הַכֶּלֶב'],
    correct: '☀️ הַשֶּׁמֶשׁ',
    hint1: 'הַמִּלָּה הָרִאשׁוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'הִיא צְהֻבָּה וְחַמָּה בַּשָּׁמַיִם בַּבֹּקֶר!',
  },
  {
    sentence: 'אֲנִי אוֹהֶבֶת לִקְרֹא סֵפֶר טוֹב.',
    questionHe: 'מָה אֲנִי אוֹהֶבֶת לִקְרֹא?',
    audioHe: 'אֲנִי אוֹהֶבֶת לִקְרֹא סֵפֶר טוֹב. מָה אֲנִי אוֹהֶבֶת לִקְרֹא?',
    emoji: '📖',
    options: ['📖 סֵפֶר טוֹב', '🍏 תַּפּוּחַ', '🐪 גָּמָל', '⭐ כּוֹכָב'],
    correct: '📖 סֵפֶר טוֹב',
    hint1: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת סָאמֶךְ!',
    hint2: 'יֵשׁ בּוֹ דַּפִּים וְסִפּוּרִים יָפִים!',
  },
  {
    sentence: 'סַבָּא וְסַבְתָּא בָּאוּ לְבַקֵּר עִם עוּגָה.',
    questionHe: 'מָה הֵבִיאוּ סַבָּא וְסַבְתָּא?',
    audioHe: 'סַבָּא וְסַבְתָּא בָּאוּ לְבַקֵּר עִם עוּגָה. מָה הֵבִיאוּ סַבָּא וְסַבְתָּא?',
    emoji: '🎂',
    options: ['🎂 עוּגָה', '⚽ כַּדּוּר', '🎒 תִּיק', '☂️ מִטְרִיָּה'],
    correct: '🎂 עוּגָה',
    hint1: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט מַתְחִילָה בָּאוֹת עַיִן!',
    hint2: 'מַשֶּׁהוּ מָתוֹק שֶׁאוֹפִים בַּתַּנּוּר לְיוֹם הֻלֶּדֶת!',
  },
  {
    sentence: 'הַפַּרְפַּר הַצִּבְעוֹנִי עָף עַל הַוֶּרֶד.',
    questionHe: 'מִי עָף עַל הַוֶּרֶד?',
    audioHe: 'הַפַּרְפַּר הַצִּבְעוֹנִי עָף עַל הַוֶּרֶד. מִי עָף עַל הַוֶּרֶד?',
    emoji: '🦋',
    options: ['🦋 הַפַּרְפַּר', '🐢 הַצַּב', '🐘 הַפִּיל', '🐻 הַדֹּב'],
    correct: '🦋 הַפַּרְפַּר',
    hint1: 'הַמִּלָּה הָרִאשׁוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'יֵשׁ לוֹ כְּנָפַיִם צִבְעוֹנִיּוֹת וְהוּא עָף מֵעַל הַפְּרָחִים!',
  },
  {
    sentence: 'אֱלִיאָב וְהוֹדָיָה שָׁרִים שִׁיר שָׂמֵחַ.',
    questionHe: 'מָה עוֹשִׂים אֱלִיאָב וְהוֹדָיָה?',
    audioHe: 'אֱלִיאָב וְהוֹדָיָה שָׁרִים שִׁיר שָׂמֵחַ. מָה עוֹשִׂים אֱלִיאָב וְהוֹדָיָה?',
    emoji: '🎵',
    options: ['🎵 שָׁרִים שִׁיר', '🏊 שׁוֹחִים בַּיָּם', '🛏️ יְשֵׁנִים', '🚗 נוֹסְעִים'],
    correct: '🎵 שָׁרִים שִׁיר',
    hint1: 'חַפְּשִׂי מִלָּה עִם הָאוֹת שִׁין!',
    hint2: 'הַקְשִׁיבִי לַמּוּזִיקָה — בַּחֲרִי בַּתְּשׁוּבָה עִם הַתָּוִים!',
  },
  {
    sentence: 'הַדָּג הַקָּטָן שׁוֹחֶה בַּמַּיִם הַכְּחֻלִּים.',
    questionHe: 'אֵיפֹה שׁוֹחֶה הַדָּג הַקָּטָן?',
    audioHe: 'הַדָּג הַקָּטָן שׁוֹחֶה בַּמַּיִם הַכְּחֻלִּים. אֵיפֹה שׁוֹחֶה הַדָּג הַקָּטָן?',
    emoji: '🐟',
    options: ['💧 בַּמַּיִם', '🌳 עַל הָעֵץ', '⛰️ עַל הָהָר', '☁️ בֶּעָנָן'],
    correct: '💧 בַּמַּיִם',
    hint1: 'חַפְּשִׂי בַּמִּשְׁפָּט מִלָּה עִם הָאוֹת מֵם!',
    hint2: 'הַדָּג שׁוֹחֶה בְּמַשֶּׁהוּ כָּחֹל וְרָטֹב!',
  },
  {
    sentence: 'אֲנַחְנוּ אוֹכְלִים תַּפּוּחַ בִּדְבַשׁ בְּרֹאשׁ הַשָּׁנָה.',
    questionHe: 'מָה אוֹכְלִים בְּרֹאשׁ הַשָּׁנָה?',
    audioHe: 'אֲנַחְנוּ אוֹכְלִים תַּפּוּחַ בִּדְבַשׁ בְּרֹאשׁ הַשָּׁנָה. מָה אוֹכְלִים בְּרֹאשׁ הַשָּׁנָה?',
    emoji: '🍯',
    options: ['🍏 תַּפּוּחַ בִּדְבַשׁ', '🥕 גֶּזֶר', '🍌 בָּנָנָה', '🥖 לֶחֶם'],
    correct: '🍏 תַּפּוּחַ בִּדְבַשׁ',
    hint1: 'חַפְּשִׂי פְּרִי מָתוֹק שֶׁמַּתְחִיל בָּאוֹת תָּו!',
    hint2: 'טוֹבְלִים אֶת הַפְּרִי הַזֶּה בְּמַשֶּׁהוּ מָתוֹק שֶׁל דְּבוֹרִים!',
  },
  {
    sentence: 'הַיּוֹנָה הַלְּבָנָה מְבִיאָה עֲלֵה זַיִת.',
    questionHe: 'מָה מְבִיאָה הַיּוֹנָה הַלְּבָנָה?',
    audioHe: 'הַיּוֹנָה הַלְּבָנָה מְבִיאָה עֲלֵה זַיִת. מָה מְבִיאָה הַיּוֹנָה הַלְּבָנָה?',
    emoji: '🕊️',
    options: ['🫒 עֲלֵה זַיִת', '🍓 תּוּת', '🎈 בָּלוֹן', '⏰ שָׁעוֹן'],
    correct: '🫒 עֲלֵה זַיִת',
    hint1: 'הַמִּלִּים הָאַחֲרוֹנוֹת בַּמִּשְׁפָּט!',
    hint2: 'זֶה עָלֶה יָרֹק מֵעֵץ מְיֻחָד שֶׁל אֶרֶץ יִשְׂרָאֵל!',
  },
  {
    sentence: 'בַּלַּיְלָה נוֹצֵץ כּוֹכָב זָהָב בַּשָּׁמַיִם.',
    questionHe: 'מָה נוֹצֵץ בַּלַּיְלָה בַּשָּׁמַיִם?',
    audioHe: 'בַּלַּיְלָה נוֹצֵץ כּוֹכָב זָהָב בַּשָּׁמַיִם. מָה נוֹצֵץ בַּלַּיְלָה בַּשָּׁמַיִם?',
    emoji: '⭐',
    options: ['⭐ כּוֹכָב', '🐴 סוּס', '🪑 כִּסֵּא', '🥄 כַּף'],
    correct: '⭐ כּוֹכָב',
    hint1: 'הַמִּלָּה מַתְחִילָה בָּאוֹת כַּף!',
    hint2: 'רוֹאִים אוֹתוֹ נוֹצֵץ לְמַעְלָה בַּלַּיְלָה!',
  },
  {
    sentence: 'הָאָרְנָב הַלָּבָן אוֹהֵב לֶאֱכֹל גֶּזֶר.',
    questionHe: 'מָה אוֹהֵב הָאָרְנָב לֶאֱכֹל?',
    audioHe: 'הָאָרְנָב הַלָּבָן אוֹהֵב לֶאֱכֹל גֶּזֶר. מָה אוֹהֵב הָאָרְנָב לֶאֱכֹל?',
    emoji: '🥕',
    options: ['🥕 גֶּזֶר', '📖 סֵפֶר', '🧢 כּוֹבַע', '🚗 אוֹטוֹ'],
    correct: '🥕 גֶּזֶר',
    hint1: 'יֶרֶק כָּתֹם וְטָעִים שֶׁמַּתְחִיל בְּגִּימֶל!',
    hint2: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט — חַפְּשִׂי אֶת הַיֶּרֶק הַכָּתֹם!',
  },
  {
    sentence: 'בְּחַג הַסֻּכּוֹת יוֹשְׁבִים בַּסֻּכָּה הַמְּקֻשֶּׁטֶת.',
    questionHe: 'אֵיפֹה יוֹשְׁבִים בְּחַג הַסֻּכּוֹת?',
    audioHe: 'בְּחַג הַסֻּכּוֹת יוֹשְׁבִים בַּסֻּכָּה הַמְּקֻשֶּׁטֶת. אֵיפֹה יוֹשְׁבִים בְּחַג הַסֻּכּוֹת?',
    emoji: '🌿',
    options: ['🌿 בַּסֻּכָּה', '🌊 בַּיָּם', '⛰️ בָּהָר', '🚗 בָּאוֹטוֹ'],
    correct: '🌿 בַּסֻּכָּה',
    hint1: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בְּבֵית וְסָאמֶךְ!',
    hint2: 'יֵשׁ לָהּ סְכָךְ יָרֹק מֵעָנָפִים לְמַעְלָה!',
  },
  {
    sentence: 'אַחֲרֵי הַגֶּשֶׁם הוֹפִיעָה קֶשֶׁת בַּשָּׁמַיִם.',
    questionHe: 'מָה הוֹפִיעָה אַחֲרֵי הַגֶּשֶׁם?',
    audioHe: 'אַחֲרֵי הַגֶּשֶׁם הוֹפִיעָה קֶשֶׁת בַּשָּׁמַיִם. מָה הוֹפִיעָה אַחֲרֵי הַגֶּשֶׁם?',
    emoji: '🌈',
    options: ['🌈 קֶשֶׁת', '🐪 גָּמָל', '🎒 תִּיק', '🥛 חָלָב'],
    correct: '🌈 קֶשֶׁת',
    hint1: 'יֵשׁ לָהּ שִׁבְעָה צְבָעִים יָפִים בַּשָּׁמַיִם!',
    hint2: 'הַמִּלָּה מַתְחִילָה בָּאוֹת קוֹף!',
  },
  {
    sentence: 'הַצְּבִי רָץ מַהֵר עַל הָהָר.',
    questionHe: 'מִי רָץ מַהֵר עַל הָהָר?',
    audioHe: 'הַצְּבִי רָץ מַהֵר עַל הָהָר. מִי רָץ מַהֵר עַל הָהָר?',
    emoji: '🦌',
    options: ['🦌 הַצְּבִי', '🐢 הַצַּב', '🐟 הַדָּג', '🥚 הַבֵּיצָה'],
    correct: '🦌 הַצְּבִי',
    hint1: 'הַמִּלָּה הָרִאשׁוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'זוֹ חַיָּה מְהִירָה עִם קַרְנַיִם יָפוֹת (לֹא הַצַּב הָאִטִּי)!',
  },
  {
    sentence: 'יֵשׁ לָנוּ תּוּת אָדֹם וְתָמָר מָתוֹק.',
    questionHe: 'אֵיזֶה צֶבַע יֵשׁ לַתּוּת?',
    audioHe: 'יֵשׁ לָנוּ תּוּת אָדֹם וְתָמָר מָתוֹק. אֵיזֶה צֶבַע יֵשׁ לַתּוּת?',
    emoji: '🍓',
    options: ['🔴 אָדֹם', '🔵 כָּחֹל', '⚫ שָׁחֹר', '⚪ לָבָן'],
    correct: '🔴 אָדֹם',
    hint1: 'הַמִּלָּה שֶׁאַחֲרֵי "תּוּת" בַּמִּשְׁפָּט!',
    hint2: 'הַצֶּבַע שֶׁל תּוּת מַתְחִיל בָּאוֹת אָלֶף!',
  },
  {
    sentence: 'הַיַּלְדָּה שָׂמָה תִּיק עַל הַגַּב וְהוֹלֶכֶת לַגַּן.',
    questionHe: 'לְאָן הוֹלֶכֶת הַיַּלְדָּה?',
    audioHe: 'הַיַּלְדָּה שָׂמָה תִּיק עַל הַגַּב וְהוֹלֶכֶת לַגַּן. לְאָן הוֹלֶכֶת הַיַּלְדָּה?',
    emoji: '🎒',
    options: ['🌻 לַגַּן', '🌊 לַיָּם', '🏰 לָאַרְמוֹן', '☁️ לֶעָנָן'],
    correct: '🌻 לַגַּן',
    hint1: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'מָקוֹם שָׂמֵחַ עִם חֲבֵרִים שֶׁלּוֹמְדִים וּמְשַׂחֲקִים בּוֹ!',
  },
  {
    sentence: 'הַכֶּלֶב הַשָּׂמֵחַ מְשַׂחֵק עִם כַּדּוּר.',
    questionHe: 'עִם מָה מְשַׂחֵק הַכֶּלֶב?',
    audioHe: 'הַכֶּלֶב הַשָּׂמֵחַ מְשַׂחֵק עִם כַּדּוּר. עִם מָה מְשַׂחֵק הַכֶּלֶב?',
    emoji: '🐶',
    options: ['⚽ כַּדּוּר', '🕯️ נֵר', '📜 תּוֹרָה', '🥄 כַּף'],
    correct: '⚽ כַּדּוּר',
    hint1: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'הוּא עָגֹל וּמִתְגַּלְגֵּל עַל הַדֶּשֶׁא!',
  },
  {
    sentence: 'בַּחֹרֶף יוֹרֵד שֶׁלֶג לָבָן עַל הָהָר.',
    questionHe: 'מָה יוֹרֵד עַל הָהָר בַּחֹרֶף?',
    audioHe: 'בַּחֹרֶף יוֹרֵד שֶׁלֶג לָבָן עַל הָהָר. מָה יוֹרֵד עַל הָהָר בַּחֹרֶף?',
    emoji: '❄️',
    options: ['❄️ שֶׁלֶג', '🍌 בָּנָנָה', '🦁 אַרְיֵה', '🎈 בָּלוֹן'],
    correct: '❄️ שֶׁלֶג',
    hint1: 'לָבָן וְקַר מְאוֹד בַּחֹרֶף!',
    hint2: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת שִׁין!',
  },
];

export function generateHebrewQuestion(topicId: string, subSkill?: string): Question {
  switch (topicId) {
    case 'heb-letters-0':
      return genLetters(subSkill);
    case 'heb-phonemic-0':
      return genPhonemic(subSkill);
    case 'heb-nikud-a-0':
      return genNikud('a', topicId);
    case 'heb-nikud-i-e-0':
      return genNikud('ie', topicId);
    case 'heb-nikud-o-u-0':
      return genNikud('ou', topicId);
    case 'heb-syllables-0':
      return genWordTiles();
    case 'heb-words-0':
      return genReadWord();
    case 'heb-writing-0':
      return genLetterTrace();
    case 'heb-sentences-1':
      return genSentence1();
    default:
      return genLetters();
  }
}

function genLetters(subSkill?: string): Question {
  const mode = subSkill || pick(['find-letter', 'final-letter', 'letter-to-pic']);
  const regularLetters = HEBREW_LETTERS.filter((l) => !l.isFinal);

  if (mode === 'final-letter') {
    const finals = HEBREW_LETTERS.filter((l) => l.isFinal);
    const target = pickNonRepeating('heb-final', finals, (x) => x.letter);
    const others = shuffle(HEBREW_LETTERS.filter((l) => l.letter !== target.letter)).slice(0, 3);
    return {
      id: uid('hlf'),
      topicId: 'heb-letters-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'letters',
      kind: 'multiple-choice',
      subSkill: 'final-letter',
      visualEmoji: target.emoji,
      promptHe: `אֵיזוֹ אוֹת הִיא ${target.name}? (כְּמוֹ בַּסּוֹף שֶׁל "${target.wordNikud}")`,
      audioHe: `אֵיזוֹ אוֹת הִיא הָאוֹת ${target.nameSpoken}? כְּמוֹ בַּסּוֹף שֶׁל הַמִּלָּה ${target.wordNikud}.`,
      options: shuffle([target.letter, ...others.map((o) => o.letter)]),
      correctAnswer: target.letter,
      hints: [
        `הִסְתַּכְּלִי עַל הָאוֹת הָאַחֲרוֹנָה בְּצַד שְׂמֹאל שֶׁל "${target.wordNikud}"!`,
        `חַפְּשִׂי אֶת הָאוֹת שֶׁנִּרְאֵית בְּדִיּוּק כְּמוֹ סוֹף הַמִּלָּה ${target.wordNikud}!`,
      ],
      explanationSteps: [
        `כָּל הַכָּבוֹד! זוֹ הָאוֹת ${target.name}: "${target.letter}".`,
        `הִיא מוֹפִיעָה בַּסּוֹף שֶׁל הַמִּלָּה ${target.wordNikud} ${target.emoji}!`,
      ],
    };
  }

  const target = pickNonRepeating(`heb-let-${mode}`, regularLetters, (x) => x.letter);
  const others = shuffle(regularLetters.filter((l) => l.letter !== target.letter)).slice(0, 3);

  if (mode === 'letter-to-pic') {
    return {
      id: uid('hlp'),
      topicId: 'heb-letters-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'letters',
      kind: 'multiple-choice',
      subSkill: 'letter-to-pic',
      stimulus: target.letter,
      stimulusDir: 'rtl',
      promptHe: `אֵיזוֹ תְּמוּנָה מַתְחִילָה בָּאוֹת ${target.name} (${target.letter})?`,
      audioHe: `אֵיזוֹ תְּמוּנָה מַתְחִילָה בָּאוֹת ${target.nameSpoken}?`,
      options: shuffle([
        `${target.emoji} ${target.wordNikud}`,
        ...others.map((o) => `${o.emoji} ${o.wordNikud}`),
      ]),
      correctAnswer: `${target.emoji} ${target.wordNikud}`,
      hints: [
        `אַמְרִי בְּקוֹל אֶת שֵׁם כָּל תְּמוּנָה וְהַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן!`,
        `חַפְּשִׂי מִלָּה שֶׁהָאוֹת הָרִאשׁוֹנָה שֶׁלָּהּ בְּצַד יָמִין הִיא "${target.letter}"!`,
      ],
      explanationSteps: [
        `הַמִּלָּה ${target.wordNikud} ${target.emoji} מַתְחִילָה בָּאוֹת ${target.name} (${target.letter})!`,
      ],
    };
  }

  return {
    id: uid('hl1'),
    topicId: 'heb-letters-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'letters',
    kind: 'multiple-choice',
    subSkill: 'find-letter',
    visualEmoji: target.emoji,
    promptHe: `מִצְאִי אֶת הָאוֹת ${target.name}! (כְּמוֹ ${target.wordNikud})`,
    audioHe: `מִצְאִי אֶת הָאוֹת ${target.nameSpoken}, כְּמוֹ הַמִּלָּה ${target.wordNikud}!`,
    options: shuffle([target.letter, ...others.map((o) => o.letter)]),
    correctAnswer: target.letter,
    hints: [
      `חַפְּשִׂי אֶת הָאוֹת שֶׁמַּתְחִילָה אֶת הַמִּלָּה ${target.wordNikud}!`,
      `הִסְתַּכְּלִי עַל הָאוֹת הָרִאשׁוֹנָה מִיָּמִין בַּמִּלָּה "${target.wordNikud}"!`,
    ],
    explanationSteps: [
      `זוֹ הָאוֹת ${target.name}: "${target.letter}" — כְּמוֹ ${target.wordNikud} ${target.emoji}!`,
    ],
  };
}

function genPhonemic(subSkill?: string): Question {
  const mode = subSkill || pick(['start-sound', 'start-sound', 'rhyme', 'end-sound']);

  if (mode === 'rhyme') {
    const r = pickNonRepeating('heb-rhyme', RHYME_SETS, (x) => x.word);
    const correctOpt = `${r.rhymeEmoji} ${r.rhyme}`;
    return {
      id: uid('hrm'),
      topicId: 'heb-phonemic-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'phonemic',
      kind: 'multiple-choice',
      subSkill: 'rhyme',
      visualEmoji: r.emoji,
      promptHe: `אֵיזוֹ מִלָּה מִתְחָרֶזֶת עִם "${r.word}"?`,
      audioHe: `מִשְׂחַק חֲרוּזִים! אֵיזוֹ מִלָּה מִתְחָרֶזֶת עִם הַמִּלָּה ${r.word}?`,
      options: shuffle([correctOpt, ...r.distractors]),
      correctAnswer: correctOpt,
      hints: [
        `חֲרוּזִים נִגְמָרִים בְּאוֹתוֹ הַצְּלִיל בַּסּוֹף!`,
        `אַמְרִי בְּקוֹל "${r.word}" וּבִדְקִי אֵיזוֹ תְּשׁוּבָה מִסְתַּיֶּמֶת בְּאוֹתָהּ הַסִּיֹּמֶת!`,
      ],
      explanationSteps: [`כָּל הַכָּבוֹד! ${r.word} ${r.emoji} וְ-${r.rhyme} ${r.rhymeEmoji} הֵם חֲרוּזִים!`],
    };
  }

  if (mode === 'end-sound') {
    const pool = HEBREW_WORD_BANK.filter((w) => w.plain.length >= 2 && w.plain.length <= 4);
    const target = pickNonRepeating('heb-endsound', pool, (w) => w.plain);
    const lastChar = target.plain[target.plain.length - 1];
    const lastDef = HEBREW_LETTERS.find((l) => l.letter === lastChar);
    const otherLetters = shuffle(HEBREW_LETTERS.filter((l) => l.letter !== lastChar)).slice(0, 3);
    return {
      id: uid('hes'),
      topicId: 'heb-phonemic-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'phonemic',
      kind: 'multiple-choice',
      subSkill: 'end-sound',
      visualEmoji: target.emoji,
      promptHe: `בְּאֵיזוֹ אוֹת מִסְתַּיֶּמֶת הַמִּלָּה "${target.nikud}"?`,
      audioHe: `הַקְשִׁיבִי לַצְּלִיל הָאַחֲרוֹן: בְּאֵיזוֹ אוֹת מִסְתַּיֶּמֶת הַמִּלָּה ${target.nikud}?`,
      options: shuffle([lastChar, ...otherLetters.map((o) => o.letter)]),
      correctAnswer: lastChar,
      hints: [
        `הִסְתַּכְּלִי עַל הָאוֹת הָאַחֲרוֹנָה בְּצַד שְׂמֹאל שֶׁל "${target.nikud}"!`,
        `אַמְרִי לְאַט אֶת הַמִּלָּה וְשִׂימִי לֵב לַצְּלִיל הַסּוֹפִי שֶׁלָּהּ!`,
      ],
      explanationSteps: [
        `מְצֻיָּן! הַמִּלָּה ${target.nikud} ${target.emoji} מִסְתַּיֶּמֶת בָּאוֹת "${lastChar}"${lastDef ? ` (${lastDef.name})` : ''}!`,
      ],
    };
  }

  const target = pickNonRepeating('heb-startsound', HEBREW_WORD_BANK, (w) => w.plain);
  const firstChar = target.plain[0];
  const firstDef = HEBREW_LETTERS.find((l) => l.letter === firstChar);
  const regular = HEBREW_LETTERS.filter((l) => !l.isFinal && l.letter !== firstChar);
  const others = shuffle(regular).slice(0, 3);
  return {
    id: uid('hph'),
    topicId: 'heb-phonemic-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'phonemic',
    kind: 'multiple-choice',
    subSkill: 'start-sound',
    visualEmoji: target.emoji,
    promptHe: `בְּאֵיזוֹ אוֹת מַתְחִילָה הַמִּלָּה "${target.nikud}"?`,
    audioHe: `הַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן: בְּאֵיזוֹ אוֹת מַתְחִילָה הַמִּלָּה ${target.nikud}?`,
    options: shuffle([firstChar, ...others.map((o) => o.letter)]),
    correctAnswer: firstChar,
    hints: [
      `אַמְרִי לְאַט: "${target.nikud}"... מָה הַצְּלִיל הָרִאשׁוֹן שֶׁשּׁוֹמְעִים?`,
      `הִסְתַּכְּלִי עַל הָאוֹת הָרִאשׁוֹנָה בְּצַד יָמִין שֶׁל "${target.nikud}"!`,
    ],
    explanationSteps: [
      `הַמִּלָּה ${target.nikud} ${target.emoji} מַתְחִילָה בָּאוֹת "${firstChar}"${firstDef ? ` (${firstDef.name})` : ''}!`,
    ],
  };
}

function genNikud(group: 'a' | 'ie' | 'ou', topicId: string): Question {
  const mode = pick(['word', 'word', 'syllable']);
  if (mode === 'syllable') {
    const list = NIKUD_SYLLABLES[group];
    const target = pickNonRepeating(`heb-syl-${group}`, list, (s) => s.syl);
    const allSyls = [...NIKUD_SYLLABLES.a, ...NIKUD_SYLLABLES.ie, ...NIKUD_SYLLABLES.ou];
    const others = shuffle(allSyls.filter((s) => s.syl !== target.syl)).slice(0, 3);
    return {
      id: uid('hnk'),
      topicId,
      subject: 'hebrew',
      grade: 0,
      strand: 'nikud',
      kind: 'multiple-choice',
      visualEmoji: target.emoji,
      promptHe: `אֵיזוֹ הֲבָרָה מַתְחִילָה אֶת הַמִּלָּה "${target.word}"?`,
      audioHe: `אֵיזֶה צְלִיל פּוֹתֵחַ אֶת הַמִּלָּה ${target.word}? הַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן!`,
      options: shuffle([target.syl, ...others.map((o) => o.syl)]),
      correctAnswer: target.syl,
      hints: [
        `הַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן שֶׁל ${target.word} ${target.emoji}!`,
        `הִסְתַּכְּלִי עַל הָאוֹת הָרִאשׁוֹנָה וְהַנִּקּוּד שֶׁלָּהּ בְּתַחִלַּת הַמִּלָּה "${target.word}"!`,
      ],
      explanationSteps: [
        `הַמִּלָּה ${target.word} ${target.emoji} מַתְחִילָה בַּהֲבָרָה "${target.syl}" (${target.sound})!`,
      ],
    };
  }

  const words = HEBREW_WORD_BANK.filter((w) => w.vowelGroup === group);
  const target = pickNonRepeating(`heb-nk-${group}`, words.length ? words : HEBREW_WORD_BANK, (w) => w.plain);
  const others = shuffle(HEBREW_WORD_BANK.filter((w) => w.plain !== target.plain && w.emoji !== target.emoji)).slice(0, 3);
  const clueWithoutAnswer = target.spokenHint.split(':')[0].trim();
  return {
    id: uid('hnw'),
    topicId,
    subject: 'hebrew',
    grade: 0,
    strand: 'nikud',
    kind: 'multiple-choice',
    stimulus: target.nikud,
    stimulusDir: 'rtl',
    promptHe: `קִרְאִי אֶת הַמִּלָּה וּבַחֲרִי אֶת הַתְּמוּנָה הַמַּתְאִימָה!`,
    audioHe: `קִרְאִי אֶת הַמִּלָּה שֶׁעַל הַמָּסָךְ וּבַחֲרִי אֶת הַתְּמוּנָה הַמַּתְאִימָה!`,
    options: shuffle([`${target.emoji} ${target.nikud}`, ...others.map((o) => `${o.emoji} ${o.nikud}`)]),
    correctAnswer: `${target.emoji} ${target.nikud}`,
    hints: [
      `הַמִּלָּה מַתְחִילָה בָּאוֹת "${target.plain[0]}" וּמִסְתַּיֶּמֶת בָּאוֹת "${target.plain[target.plain.length - 1]}".`,
      clueWithoutAnswer ? `רֶמֶז קָטָן: ${clueWithoutAnswer}!` : `חַפְּשִׂי בֵּין הַתְּשׁוּבוֹת מִלָּה זֵהָה לְזוֹ שֶׁלְּמַעְלָה!`,
    ],
    explanationSteps: [
      `הַמִּלָּה הִיא ${target.nikud} ${target.emoji}!`,
      target.spokenHint,
    ],
  };
}

function genWordTiles(): Question {
  const target = pickNonRepeating('heb-tiles', HEBREW_WORD_BANK, (w) => w.plain);
  const correctJoined = target.tiles.join('');
  const clueWithoutAnswer = target.spokenHint.split(':')[0].trim();
  return {
    id: uid('hwt'),
    topicId: 'heb-syllables-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'reading',
    kind: 'word-tiles',
    tileJoin: '',
    visualEmoji: target.emoji,
    promptHe: `חַבְּרִי אֶת הָאוֹתִיּוֹת וּבְנִי אֶת הַמִּלָּה: ${target.nikud}!`,
    audioHe: `בּוֹאִי נִבְנֶה יַחַד אֶת הַמִּלָּה ${target.nikud}! לַחֲצִי עַל הָאוֹתִיּוֹת לְפִי הַסֵּדֶר.`,
    tiles: shuffle(target.tiles),
    correctAnswer: correctJoined,
    acceptedAnswers: [target.nikud, target.plain],
    hints: [
      `הָאוֹת הָרִאשׁוֹנָה מִיָּמִין הִיא "${target.tiles[0]}"!`,
      clueWithoutAnswer ? `חַבְּרִי אֶת הָאוֹתִיּוֹת לְפִי הַסֵּדֶר — ${clueWithoutAnswer}!` : 'סַדְּרִי אֶת הַלְּבֵנִים מִיָּמִין לִשְׂמֹאל!',
    ],
    explanationSteps: [
      `מְצֻיָּן! כְּשֶׁמְּחַבְּרִים: ${target.tiles.join(' + ')} = ${target.nikud} ${target.emoji}!`,
    ],
  };
}

function genReadWord(): Question {
  const target = pickNonRepeating('heb-read', HEBREW_WORD_BANK, (w) => w.plain);
  const seenEmojis = new Set<string>([target.emoji]);
  const others: HebrewWordEntry[] = [];
  for (const cand of shuffle(HEBREW_WORD_BANK)) {
    if (cand.plain === target.plain || seenEmojis.has(cand.emoji)) continue;
    seenEmojis.add(cand.emoji);
    others.push(cand);
    if (others.length >= 3) break;
  }
  const picToWord = Math.random() > 0.5;
  const clueWithoutAnswer = target.spokenHint.split(':')[0].trim();

  if (picToWord) {
    return {
      id: uid('hrw1'),
      topicId: 'heb-words-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'reading',
      kind: 'multiple-choice',
      visualEmoji: target.emoji,
      promptHe: `אֵיפֹה כָּתוּב "${target.nikud}"?`,
      audioHe: `הִסְתַּכְּלִי בַּתְּמוּנָה! אֵיפֹה כָּתוּב הַמִּלָּה ${target.nikud}?`,
      options: shuffle([target.nikud, ...others.map((o) => o.nikud)]),
      correctAnswer: target.nikud,
      hints: [
        `חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת "${target.plain[0]}"!`,
        `בַּמִּלָּה הַזּוֹ יֵשׁ ${target.plain.length} אוֹתִיּוֹת וְהִיא מִסְתַּיֶּמֶת בָּאוֹת "${target.plain[target.plain.length - 1]}".`,
      ],
      explanationSteps: [`כָּאן כָּתוּב ${target.nikud} ${target.emoji}! ${target.spokenHint}`],
    };
  }

  return {
    id: uid('hrw2'),
    topicId: 'heb-words-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'reading',
    kind: 'multiple-choice',
    stimulus: target.nikud,
    stimulusDir: 'rtl',
    promptHe: `אֵיזוֹ תְּמוּנָה מַתְאִימָה לַמִּלָּה הַזּוֹ?`,
    audioHe: `נַסִּי לִקְרֹא אֶת הַמִּלָּה שֶׁעַל הַמָּסָךְ וּבַחֲרִי אֶת הַתְּמוּנָה הַמַּתְאִימָה!`,
    options: shuffle([target.emoji, ...others.map((o) => o.emoji)]),
    correctAnswer: target.emoji,
    hints: [
      `הַמִּלָּה מַתְחִילָה בָּאוֹת "${target.plain[0]}"!`,
      clueWithoutAnswer ? `רֶמֶז: ${clueWithoutAnswer}!` : 'נַסִּי לִקְרֹא אֶת הַהֲבָרוֹת לְאַט לְאַט!',
    ],
    explanationSteps: [`הַמִּלָּה ${target.nikud} הִיא ${target.emoji}!`],
  };
}

function genLetterTrace(): Question {
  const useWord = Math.random() > 0.6;
  if (useWord) {
    const w = pickNonRepeating('heb-trace-word', TRACING_SPECIAL_WORDS, (x) => x.text);
    return {
      id: uid('htrw'),
      topicId: 'heb-writing-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'writing',
      kind: 'letter-trace',
      visualEmoji: w.emoji,
      promptHe: `בּוֹאִי נִכְתֹּב בְּיַחַד אֶת הַמִּלָּה: ${w.text}!`,
      audioHe: `בּוֹאִי נַעֲבֹר עִם הָאֶצְבַּע אוֹ הָעַכְבָּר וְנִכְתֹּב אֶת הַמִּלָּה ${w.spoken}!`,
      traceTarget: {
        text: w.text,
        letterName: w.spoken,
        emoji: w.emoji,
        wordExample: w.label,
      },
      correctAnswer: w.text,
      hints: [
        'עִבְרִי בַּעֲדִינוּת עַל הַקַּוִּים מִיָּמִין לִשְׂמֹאל!',
        'אֶפְשָׁר לִבְחֹר צֶבַע קֶשֶׁת שֶׁאַתְּ אוֹהֶבֶת!',
      ],
      explanationSteps: [`כָּל הַכָּבוֹד! כָּתַבְתְּ בְּעַצְמֵךְ אֶת הַמִּלָּה ${w.text} ${w.emoji}!`],
    };
  }

  const l = pickNonRepeating('heb-trace-letter', HEBREW_LETTERS.filter((x) => !x.isFinal), (x) => x.letter);
  return {
    id: uid('htrl'),
    topicId: 'heb-writing-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'writing',
    kind: 'letter-trace',
    visualEmoji: l.emoji,
    promptHe: `בּוֹאִי נִכְתֹּב אֶת הָאוֹת ${l.name} (${l.letter}) — כְּמוֹ ${l.wordNikud}!`,
    audioHe: `בּוֹאִי נִכְתֹּב אֶת הָאוֹת ${l.nameSpoken}, כְּמוֹ הַמִּלָּה ${l.wordNikud}! עִבְרִי עַל הָאוֹת עִם הָאֶצְבַּע אוֹ הָעַכְבָּר.`,
    traceTarget: {
      text: l.letter,
      letterName: l.nameSpoken,
      emoji: l.emoji,
      wordExample: l.wordNikud,
    },
    correctAnswer: l.letter,
    hints: [
      'הַתְחִילִי מֵהַחֵלֶק הָעֶלְיוֹן שֶׁל הָאוֹת וְעִבְרִי עַל הַקַּו הַבָּהִיר!',
      `זוֹ הָאוֹת ${l.name} כְּמוֹ ${l.wordNikud} ${l.emoji}!`,
    ],
    explanationSteps: [`אַלּוּפָה! כָּתַבְתְּ יָפֶה מְאוֹד אֶת הָאוֹת ${l.name} (${l.letter}) ${l.emoji}!`],
  };
}

function genSentence1(): Question {
  const s = pickNonRepeating('heb-sent1', SENTENCES_GRADE1, (x) => x.sentence);
  return {
    id: uid('hs1'),
    topicId: 'heb-sentences-1',
    subject: 'hebrew',
    grade: 1,
    strand: 'reading',
    kind: 'multiple-choice',
    visualEmoji: s.emoji,
    stimulus: s.sentence,
    stimulusDir: 'rtl',
    promptHe: s.questionHe,
    audioHe: s.audioHe,
    options: shuffle(s.options),
    correctAnswer: s.correct,
    hints: [s.hint1, s.hint2],
    explanationSteps: [`הַמִּשְׁפָּט אוֹמֵר: "${s.sentence}" ← הַתְּשׁוּבָה הִיא ${s.correct}!`],
  };
}

export function generateHebrewByLevelStrand(estLevel: number, strand: string): Question {
  const grade: GradeLevel = estLevel >= 0.8 ? 1 : 0;
  if (strand === 'letters') return { ...genLetters(), grade, strand };
  if (strand === 'phonemic') return { ...genPhonemic(), grade, strand };
  if (strand === 'nikud') {
    const topicId = estLevel >= 0.6 ? 'heb-nikud-o-u-0' : estLevel >= 0.3 ? 'heb-nikud-i-e-0' : 'heb-nikud-a-0';
    return { ...generateHebrewQuestion(topicId), grade, strand };
  }
  if (strand === 'reading') {
    const topicId = estLevel >= 0.75 ? 'heb-sentences-1' : estLevel >= 0.35 ? 'heb-words-0' : 'heb-syllables-0';
    return { ...generateHebrewQuestion(topicId), grade, strand };
  }
  return { ...genReadWord(), grade, strand };
}
