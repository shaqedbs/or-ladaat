import type { GradeLevel, Question } from '../types';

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
  nameSpoken: string;
  wordNikud: string;
  wordPlain: string;
  emoji: string;
  isFinal?: boolean;
}

export const HEBREW_LETTERS: HebrewLetterDef[] = [
  { letter: 'א', name: 'אָלֶף', nameSpoken: 'אָלֶף', wordNikud: 'אַרְיֵה', wordPlain: 'אריה', emoji: '🦁' },
  { letter: 'ב', name: 'בֵּית', nameSpoken: 'בֵּית', wordNikud: 'בַּיִת', wordPlain: 'בית', emoji: '🏠' },
  { letter: 'ג', name: 'גִּימֶל', nameSpoken: 'גימל', wordNikud: 'גָּמָל', wordPlain: 'גמל', emoji: '🐪' },
  { letter: 'ד', name: 'דָּלֶת', nameSpoken: 'דלת', wordNikud: 'דָּג', wordPlain: 'דג', emoji: '🐟' },
  { letter: 'ה', name: 'הֵא', nameSpoken: 'הא', wordNikud: 'הַר', wordPlain: 'הר', emoji: '⛰️' },
  { letter: 'ו', name: 'וָו', nameSpoken: 'וו', wordNikud: 'וֶרֶד', wordPlain: 'ורד', emoji: '🌹' },
  { letter: 'ז', name: 'זַיִן', nameSpoken: 'זין', wordNikud: 'זַיִת', wordPlain: 'זית', emoji: '🫒' },
  { letter: 'ח', name: 'חֵית', nameSpoken: 'חית', wordNikud: 'חַלָּה', wordPlain: 'חלה', emoji: '🍞' },
  { letter: 'ט', name: 'טֵית', nameSpoken: 'טית', wordNikud: 'טַל', wordPlain: 'טל', emoji: '💧' },
  { letter: 'י', name: 'יוֹד', nameSpoken: 'יוד', wordNikud: 'יָד', wordPlain: 'יד', emoji: '✋' },
  { letter: 'כ', name: 'כַּף', nameSpoken: 'כף', wordNikud: 'כּוֹכָב', wordPlain: 'כוכב', emoji: '⭐' },
  { letter: 'ל', name: 'לָמֶד', nameSpoken: 'למד', wordNikud: 'לֵב', wordPlain: 'לב', emoji: '❤️' },
  { letter: 'מ', name: 'מֵם', nameSpoken: 'מם', wordNikud: 'מַיִם', wordPlain: 'מים', emoji: '🌊' },
  { letter: 'נ', name: 'נוּן', nameSpoken: 'נון', wordNikud: 'נֵר', wordPlain: 'נר', emoji: '🕯️' },
  { letter: 'ס', name: 'סָמֶךְ', nameSpoken: 'סמך', wordNikud: 'סֵפֶר', wordPlain: 'ספר', emoji: '📖' },
  { letter: 'ע', name: 'עַיִן', nameSpoken: 'עין', wordNikud: 'עֵץ', wordPlain: 'עץ', emoji: '🌳' },
  { letter: 'פ', name: 'פֵּא', nameSpoken: 'פא', wordNikud: 'פֶּרַח', wordPlain: 'פרח', emoji: '🌸' },
  { letter: 'צ', name: 'צָדִי', nameSpoken: 'צדי', wordNikud: 'צְבִי', wordPlain: 'צבי', emoji: '🦌' },
  { letter: 'ק', name: 'קוֹף', nameSpoken: 'קוף', wordNikud: 'קֶשֶׁת', wordPlain: 'קשת', emoji: '🌈' },
  { letter: 'ר', name: 'רֵישׁ', nameSpoken: 'ריש', wordNikud: 'רִמּוֹן', wordPlain: 'רימון', emoji: '🍎' },
  { letter: 'ש', name: 'שִׁין', nameSpoken: 'שין', wordNikud: 'שֶׁמֶשׁ', wordPlain: 'שמש', emoji: '☀️' },
  { letter: 'ת', name: 'תָּו', nameSpoken: 'תו', wordNikud: 'תַּפּוּחַ', wordPlain: 'תפוח', emoji: '🍏' },
  { letter: 'ך', name: 'כַּף סוֹפִית', nameSpoken: 'כף סופית', wordNikud: 'מֶלֶךְ', wordPlain: 'מלך', emoji: '👑', isFinal: true },
  { letter: 'ם', name: 'מֵם סוֹפִית', nameSpoken: 'מם סופית', wordNikud: 'שָׁלוֹם', wordPlain: 'שלום', emoji: '🕊️', isFinal: true },
  { letter: 'ן', name: 'נוּן סוֹפִית', nameSpoken: 'נון סופית', wordNikud: 'גַּן', wordPlain: 'גן', emoji: '🌻', isFinal: true },
  { letter: 'ף', name: 'פֵּא סוֹפִית', nameSpoken: 'פא סופית', wordNikud: 'כַּף', wordPlain: 'כף', emoji: '🥄', isFinal: true },
  { letter: 'ץ', name: 'צָדִי סוֹפִית', nameSpoken: 'צדי סופית', wordNikud: 'עֵץ', wordPlain: 'עץ', emoji: '🌳', isFinal: true },
];

export interface HebrewWordEntry {
  nikud: string;
  plain: string;
  emoji: string;
  vowelGroup: 'a' | 'ie' | 'ou' | 'mixed';
  tiles: string[];
  spokenHint: string;
}

export const HEBREW_WORD_BANK: HebrewWordEntry[] = [
  // Beloved family & personal words + Kamatz/Patach (A)
  { nikud: 'אַבָּא', plain: 'אבא', emoji: '👨', vowelGroup: 'a', tiles: ['אַ', 'בָּ', 'א'], spokenHint: 'מתחיל ב-אַ ומסתיים ב-בָּא: אַבָּא!' },
  { nikud: 'תְּהִילָּה', plain: 'תהילה', emoji: '🌟', vowelGroup: 'ie', tiles: ['תְּ', 'הִי', 'לָּ', 'ה'], spokenHint: 'השם המיוחד והיפה שלך — תְּהִילָּה!' },
  { nikud: 'אִמָּא', plain: 'אמא', emoji: '👩', vowelGroup: 'ie', tiles: ['אִ', 'מָּ', 'א'], spokenHint: 'מתחיל בצליל אִי (חִירִיק): אִמָּא!' },
  { nikud: 'שַׁבָּת', plain: 'שבת', emoji: '🕯️', vowelGroup: 'a', tiles: ['שַׁ', 'בָּ', 'ת'], spokenHint: 'שַׁ + בָּ + ת = שַׁבָּת שָׁלוֹם!' },
  { nikud: 'חַלָּה', plain: 'חלה', emoji: '🍞', vowelGroup: 'a', tiles: ['חַ', 'לָּ', 'ה'], spokenHint: 'אוכלים אותה בסעודת שבת: חַלָּה!' },
  { nikud: 'דָּג', plain: 'דג', emoji: '🐟', vowelGroup: 'a', tiles: ['דָּ', 'ג'], spokenHint: 'שוחה במים: דָּ + ג = דָּג!' },
  { nikud: 'יָד', plain: 'יד', emoji: '✋', vowelGroup: 'a', tiles: ['יָ', 'ד'], spokenHint: 'יש לנו שתיים כאלה: יָ + ד = יָד!' },
  { nikud: 'גַּן', plain: 'גן', emoji: '🌻', vowelGroup: 'a', tiles: ['גַּ', 'ן'], spokenHint: 'המקום השמח שבו לומדים ומשחקים: גַּן!' },
  { nikud: 'הַר', plain: 'הר', emoji: '⛰️', vowelGroup: 'a', tiles: ['הַ', 'ר'], spokenHint: 'גבוה מאוד בטבע: הַ + ר = הַר!' },
  { nikud: 'בַּיִת', plain: 'בית', emoji: '🏠', vowelGroup: 'a', tiles: ['בַּ', 'יִ', 'ת'], spokenHint: 'המקום החם של המשפחה: בַּ + יִ + ת = בַּיִת!' },
  // Chirik / Tzere / Segol (I & E)
  { nikud: 'נֵר', plain: 'נר', emoji: '🕯️', vowelGroup: 'ie', tiles: ['נֵ', 'ר'], spokenHint: 'מדליקים בערב שבת וחנוכה: נֵ + ר = נֵר!' },
  { nikud: 'לֵב', plain: 'לב', emoji: '❤️', vowelGroup: 'ie', tiles: ['לֵ', 'ב'], spokenHint: 'פועם בחזה באהבה: לֵ + ב = לֵב!' },
  { nikud: 'עֵץ', plain: 'עץ', emoji: '🌳', vowelGroup: 'ie', tiles: ['עֵ', 'ץ'], spokenHint: 'צומח בגינה ונותן פירות וצל: עֵ + ץ = עֵץ!' },
  { nikud: 'סֵפֶר', plain: 'ספר', emoji: '📖', vowelGroup: 'ie', tiles: ['סֵ', 'פֶ', 'ר'], spokenHint: 'קוראים בו סיפורים: סֵ + פֶ + ר = סֵפֶר!' },
  { nikud: 'שֶׁמֶשׁ', plain: 'שמש', emoji: '☀️', vowelGroup: 'ie', tiles: ['שֶׁ', 'מֶ', 'שׁ'], spokenHint: 'מאירה בשמיים בבוקר: שֶׁ + מֶ + שׁ = שֶׁמֶשׁ!' },
  { nikud: 'פֶּרַח', plain: 'פרח', emoji: '🌸', vowelGroup: 'ie', tiles: ['פֶּ', 'רַ', 'ח'], spokenHint: 'פורח וצבעוני בגינה: פֶּ + רַ + ח = פֶּרַח!' },
  { nikud: 'שִׁיר', plain: 'שיר', emoji: '🎵', vowelGroup: 'ie', tiles: ['שִׁי', 'ר'], spokenHint: 'שרים ביחד בשמחה: שִׁי + ר = שִׁיר!' },
  { nikud: 'כֶּלֶב', plain: 'כלב', emoji: '🐶', vowelGroup: 'ie', tiles: ['כֶּ', 'לֶ', 'ב'], spokenHint: 'חיה חמודה שאוהבת לשחק: כֶּ + לֶ + ב = כֶּלֶב!' },
  // Cholam / Shuruk / Kubutz (O & U)
  { nikud: 'אוֹר', plain: 'אור', emoji: '✨', vowelGroup: 'ou', tiles: ['אוֹ', 'ר'], spokenHint: 'כמו בשם האפליקציה אור לדעת: אוֹ + ר = אוֹר!' },
  { nikud: 'שָׁלוֹם', plain: 'שלום', emoji: '🕊️', vowelGroup: 'ou', tiles: ['שָׁ', 'לוֹ', 'ם'], spokenHint: 'ברכה יפה בכל בוקר ובשבת: שָׁ + לוֹ + ם = שָׁלוֹם!' },
  { nikud: 'תּוֹרָה', plain: 'תורה', emoji: '📜', vowelGroup: 'ou', tiles: ['תּוֹ', 'רָ', 'ה'], spokenHint: 'תּוֹ + רָ + ה = תּוֹרָה!' },
  { nikud: 'סוּס', plain: 'סוס', emoji: '🐴', vowelGroup: 'ou', tiles: ['סוּ', 'ס'], spokenHint: 'דוהר מהר בשדה: סוּ + ס = סוּס!' },
  { nikud: 'תּוּת', plain: 'תות', emoji: '🍓', vowelGroup: 'ou', tiles: ['תּוּ', 'ת'], spokenHint: 'פרי אדום ומתוק: תּוּ + ת = תּוּת!' },
  { nikud: 'כּוֹכָב', plain: 'כוכב', emoji: '⭐', vowelGroup: 'ou', tiles: ['כּוֹ', 'כָ', 'ב'], spokenHint: 'נוצץ בלילה בשמיים: כּוֹ + כָ + ב = כּוֹכָב!' },
  { nikud: 'תַּפּוּחַ', plain: 'תפוח', emoji: '🍏', vowelGroup: 'ou', tiles: ['תַּ', 'פּוּ', 'חַ'], spokenHint: 'אוכלים עם דבש בראש השנה: תַּפּוּחַ!' },
];

export const TRACING_SPECIAL_WORDS: { text: string; label: string; emoji: string; spoken: string }[] = [
  { text: 'תְּהִילָּה', label: 'תהילה (השם שלי!)', emoji: '🌟', spoken: 'תהילה' },
  { text: 'אַבָּא', label: 'אבא', emoji: '👨', spoken: 'אבא' },
  { text: 'אִמָּא', label: 'אמא', emoji: '👩', spoken: 'אמא' },
  { text: 'אֱלִיאָב', label: 'אליאב', emoji: '🔭', spoken: 'אליאב' },
  { text: 'הוֹדָיָה', label: 'הודיה', emoji: '🦋', spoken: 'הודיה' },
  { text: 'שַׁבָּת', label: 'שבת', emoji: '🕯️', spoken: 'שבת' },
  { text: 'אוֹר', label: 'אור', emoji: '✨', spoken: 'אור' },
  { text: 'שָׁלוֹם', label: 'שלום', emoji: '🕊️', spoken: 'שלום' },
  { text: 'בַּיִת', label: 'בית', emoji: '🏠', spoken: 'בית' },
  { text: 'לֵב', label: 'לב', emoji: '❤️', spoken: 'לב' },
  { text: 'פֶּרַח', label: 'פרח', emoji: '🌸', spoken: 'פרח' },
];

const NIKUD_SYLLABLES = {
  a: [
    { syl: 'אָ', sound: 'אַה (א׳ עם קמץ)', word: 'אַבָּא', emoji: '👨' },
    { syl: 'בָּ', sound: 'בַּא (ב׳ עם קמץ)', word: 'בַּיִת', emoji: '🏠' },
    { syl: 'גָּ', sound: 'גַּא (ג׳ עם קמץ)', word: 'גַּן', emoji: '🌻' },
    { syl: 'דָּ', sound: 'דַּא (ד׳ עם קמץ)', word: 'דָּג', emoji: '🐟' },
    { syl: 'חַ', sound: 'חַא (ח׳ עם פתח)', word: 'חַלָּה', emoji: '🍞' },
    { syl: 'שַׁ', sound: 'שַׁא (ש׳ עם פתח)', word: 'שַׁבָּת', emoji: '🕯️' },
    { syl: 'תַּ', sound: 'תַּא (ת׳ עם פתח)', word: 'תַּפּוּחַ', emoji: '🍏' },
  ],
  ie: [
    { syl: 'אִ', sound: 'אִי (א׳ עם חיריק)', word: 'אִמָּא', emoji: '👩' },
    { syl: 'שִׁי', sound: 'שִׁי (ש׳ עם חיריק)', word: 'שִׁיר', emoji: '🎵' },
    { syl: 'נֵ', sound: 'נֵי (נ׳ עם צירי)', word: 'נֵר', emoji: '🕯️' },
    { syl: 'לֵ', sound: 'לֵי (ל׳ עם צירי)', word: 'לֵב', emoji: '❤️' },
    { syl: 'פֶּ', sound: 'פֶּה (פ׳ עם סגול)', word: 'פֶּרַח', emoji: '🌸' },
    { syl: 'שֶׁ', sound: 'שֶׁה (ש׳ עם סגול)', word: 'שֶׁמֶשׁ', emoji: '☀️' },
  ],
  ou: [
    { syl: 'אוֹ', sound: 'אוֹ (א׳ עם חולם)', word: 'אוֹר', emoji: '✨' },
    { syl: 'תּוֹ', sound: 'תּוֹ (ת׳ עם חולם)', word: 'תּוֹרָה', emoji: '📜' },
    { syl: 'כּוֹ', sound: 'כּוֹ (כ׳ עם חולם)', word: 'כּוֹכָב', emoji: '⭐' },
    { syl: 'סוּ', sound: 'סוּ (ס׳ עם שורוק)', word: 'סוּס', emoji: '🐴' },
    { syl: 'תּוּ', sound: 'תּוּ (ת׳ עם שורוק)', word: 'תּוּת', emoji: '🍓' },
  ],
};

const SENTENCES_GRADE1 = [
  {
    sentence: 'אַבָּא בָּא הַבַּיְתָה עִם חַלָּה.',
    questionHe: 'מָה הֵבִיא אַבָּא הַבַּיְתָה?',
    audioHe: 'קראי את המשפט: אבא בא הביתה עם חלה. מה הביא אבא הביתה?',
    emoji: '🍞',
    options: ['🍞 חַלָּה', '🐟 דָּג', '🐴 סוּס', '🌈 קֶשֶׁת'],
    correct: '🍞 חַלָּה',
    hint1: 'חפשי את המילה האחרונה במשפט — היא מתחילה באות ח׳!',
    hint2: 'חַ + לָּ + ה = חַלָּה!',
  },
  {
    sentence: 'אִמָּא מַדְלִיקָה נֵרוֹת שַׁבָּת.',
    questionHe: 'מָה אִמָּא מַדְלִיקָה?',
    audioHe: 'אמא מדליקה נרות שבת. מה אמא מדליקה?',
    emoji: '🕯️',
    options: ['🕯️ נֵרוֹת שַׁבָּת', '🌳 עֵץ', '📖 סֵפֶר', '🍓 תּוּת'],
    correct: '🕯️ נֵרוֹת שַׁבָּת',
    hint1: 'חפשי מילה שמתחילה באות נ׳!',
    hint2: 'נֵרוֹת שַׁבָּת!',
  },
  {
    sentence: 'תְּהִילָּה קוֹטֶפֶת פֶּרַח יָפֶה בַּגָּן.',
    questionHe: 'אֵיפֹה תְּהִילָּה קוֹטֶפֶת פֶּרַח?',
    audioHe: 'תהילה קוטפת פרח יפה בגן. איפה תהילה קוטפת פרח?',
    emoji: '🌸',
    options: ['🌻 בַּגָּן', '⛰️ בָּהָר', '🌊 בַּיָּם', '🏠 בַּבַּיִת'],
    correct: '🌻 בַּגָּן',
    hint1: 'חפשי את המילה האחרונה במשפט!',
    hint2: 'בַּ + גָּ + ן = בַּגָּן!',
  },
  {
    sentence: 'הַשֶּׁמֶשׁ זוֹרַחַת בַּשָּׁמַיִם בַּבֹּקֶר.',
    questionHe: 'מָה זוֹרַחַת בַּשָּׁמַיִם?',
    audioHe: 'השמש זורחת בשמיים בבוקר. מה זורחת בשמיים?',
    emoji: '☀️',
    options: ['☀️ הַשֶּׁמֶשׁ', '🐟 הַדָּג', '🍎 הָרִמּוֹן', '🐶 הַכֶּלֶב'],
    correct: '☀️ הַשֶּׁמֶשׁ',
    hint1: 'המילה הראשונה במשפט מתחילה בה׳ וש׳!',
    hint2: 'הַשֶּׁמֶשׁ!',
  },
  {
    sentence: 'אֲנִי אוֹהֶבֶת לִקְרֹא סֵפֶר טוֹב.',
    questionHe: 'מָה אֲנִי אוֹהֶבֶת לִקְרֹא?',
    audioHe: 'אני אוהבת לקרוא ספר טוב. מה אני אוהבת לקרוא?',
    emoji: '📖',
    options: ['📖 סֵפֶר טוֹב', '🍏 תַּפּוּחַ', '🐪 גָּמָל', '⭐ כּוֹכָב'],
    correct: '📖 סֵפֶר טוֹב',
    hint1: 'חפשי מילה שמתחילה באות ס׳!',
    hint2: 'סֵ + פֶ + ר = סֵפֶר טוֹב!',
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
    const target = pick(finals);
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
      audioHe: `איזו אות היא ${target.nameSpoken}? כמו בסוף המילה ${target.wordPlain}.`,
      options: shuffle([target.letter, ...others.map((o) => o.letter)]),
      correctAnswer: target.letter,
      hints: [
        `הִסְתַּכְּלִי עַל הָאוֹת הָאַחֲרוֹנָה בַּמִּלָּה ${target.wordNikud}!`,
        `הָאוֹת ${target.name} הִיא "${target.letter}".`,
      ],
      explanationSteps: [
        `כָּל הַכָּבוֹד! זוֹ הָאוֹת ${target.name}: "${target.letter}".`,
        `הִיא מוֹפִיעָה בַּסּוֹף שֶׁל הַמִּלָּה ${target.wordNikud} ${target.emoji}!`,
      ],
    };
  }

  const target = pick(regularLetters);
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
      audioHe: `איזו תמונה מתחילה באות ${target.nameSpoken}?`,
      options: shuffle([
        `${target.emoji} ${target.wordNikud}`,
        ...others.map((o) => `${o.emoji} ${o.wordNikud}`),
      ]),
      correctAnswer: `${target.emoji} ${target.wordNikud}`,
      hints: [
        `אַמְרִי בְּקוֹל אֶת שֵׁם כָּל תְּמוּנָה וְהַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן!`,
        `${target.letter} כְּמוֹ ${target.wordNikud} ${target.emoji}!`,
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
    audioHe: `מצאי את האות ${target.nameSpoken}, כמו ${target.wordPlain}!`,
    options: shuffle([target.letter, ...others.map((o) => o.letter)]),
    correctAnswer: target.letter,
    hints: [
      `חַפְּשִׂי אֶת הָאוֹת שֶׁמַּתְחִילָה אֶת הַמִּלָּה ${target.wordNikud}!`,
      `הָאוֹת ${target.name} נִרְאֵית כָּךְ: ${target.letter}`,
    ],
    explanationSteps: [
      `זוֹ הָאוֹת ${target.name}: "${target.letter}" — כְּמוֹ ${target.wordNikud} ${target.emoji}!`,
    ],
  };
}

function genPhonemic(subSkill?: string): Question {
  const regular = HEBREW_LETTERS.filter((l) => !l.isFinal);
  const target = pick(regular);
  const others = shuffle(regular.filter((l) => l.letter !== target.letter)).slice(0, 3);
  return {
    id: uid('hph'),
    topicId: 'heb-phonemic-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'phonemic',
    kind: 'multiple-choice',
    subSkill: subSkill || 'start-sound',
    visualEmoji: target.emoji,
    promptHe: `בְּאֵיזוֹ אוֹת מַתְחִילָה הַמִּלָּה "${target.wordNikud}"?`,
    audioHe: `הקשיבי לצליל הראשון: באיזו אות מתחילה המילה ${target.wordPlain}?`,
    options: shuffle([target.letter, ...others.map((o) => o.letter)]),
    correctAnswer: target.letter,
    hints: [
      `אַמְרִי לְאַט: "${target.wordNikud}"... מַה הַצְּלִיל הָרִאשׁוֹן שֶׁשּׁוֹמְעִים?`,
      `הַמִּלָּה ${target.wordNikud} מַתְחִילָה בָּאוֹת ${target.name}!`,
    ],
    explanationSteps: [
      `הַמִּלָּה ${target.wordNikud} ${target.emoji} מַתְחִילָה בָּאוֹת "${target.letter}" (${target.name})!`,
    ],
  };
}

function genNikud(group: 'a' | 'ie' | 'ou', topicId: string): Question {
  const mode = pick(['word', 'syllable']);
  if (mode === 'syllable') {
    const list = NIKUD_SYLLABLES[group];
    const target = pick(list);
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
      audioHe: `איזה צליל פותח את המילה ${target.word}?`,
      options: shuffle([target.syl, ...others.map((o) => o.syl)]),
      correctAnswer: target.syl,
      hints: [
        `הַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן שֶׁל ${target.word} ${target.emoji}!`,
        `זֶהוּ הַצְּלִיל ${target.sound}: "${target.syl}"!`,
      ],
      explanationSteps: [
        `הַמִּלָּה ${target.word} ${target.emoji} מַתְחִילָה בַּהֲבָרָה "${target.syl}" (${target.sound})!`,
      ],
    };
  }

  const words = HEBREW_WORD_BANK.filter((w) => w.vowelGroup === group);
  const target = pick(words.length ? words : HEBREW_WORD_BANK);
  const others = shuffle(HEBREW_WORD_BANK.filter((w) => w.plain !== target.plain)).slice(0, 3);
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
    audioHe: `קראי את המילה שעל המסך ובחרי את התמונה המתאימה!`,
    options: shuffle([`${target.emoji} ${target.nikud}`, ...others.map((o) => `${o.emoji} ${o.nikud}`)]),
    correctAnswer: `${target.emoji} ${target.nikud}`,
    hints: [
      `הַמִּלָּה מַתְחִילָה בָּאוֹת "${target.plain[0]}".`,
      target.spokenHint,
    ],
    explanationSteps: [
      `הַמִּלָּה הִיא ${target.nikud} ${target.emoji}!`,
      target.spokenHint,
    ],
  };
}

function genWordTiles(): Question {
  const target = pick(HEBREW_WORD_BANK);
  const correctJoined = target.tiles.join('');
  return {
    id: uid('hwt'),
    topicId: 'heb-syllables-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'reading',
    kind: 'word-tiles',
    tileJoin: '',
    visualEmoji: target.emoji,
    promptHe: `חַבְּרִי אֶת הָאוֹתִיּוֹת וּבְנִי אֶת הַמִּלָּה: ${target.plain}!`,
    audioHe: `בואי נבנה יחד את המילה ${target.plain}! לחצי על האותיות לפי הסדר.`,
    tiles: shuffle(target.tiles),
    correctAnswer: correctJoined,
    acceptedAnswers: [target.nikud, target.plain],
    hints: [
      `הָאוֹת הָרִאשׁוֹנָה הִיא "${target.tiles[0]}"!`,
      target.spokenHint,
    ],
    explanationSteps: [
      `מְצֻיָּן! כְּשֶׁמְּחַבְּרִים: ${target.tiles.join(' + ')} = ${target.nikud} ${target.emoji}!`,
    ],
  };
}

function genReadWord(): Question {
  const target = pick(HEBREW_WORD_BANK);
  const others = shuffle(HEBREW_WORD_BANK.filter((w) => w.plain !== target.plain)).slice(0, 3);
  const picToWord = Math.random() > 0.5;

  if (picToWord) {
    return {
      id: uid('hrw1'),
      topicId: 'heb-words-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'reading',
      kind: 'multiple-choice',
      visualEmoji: target.emoji,
      promptHe: `אֵיפֹה כָּתוּב "${target.plain}"?`,
      audioHe: `הסתכלי בתמונה! איפה כתוב ${target.plain}?`,
      options: shuffle([target.nikud, ...others.map((o) => o.nikud)]),
      correctAnswer: target.nikud,
      hints: [
        `חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת "${target.plain[0]}"!`,
        target.spokenHint,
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
    audioHe: `נסי לקרוא את המילה ובחרי את התמונה המתאימה!`,
    options: shuffle([target.emoji, ...others.map((o) => o.emoji)]),
    correctAnswer: target.emoji,
    hints: [
      `הַמִּלָּה מַתְחִילָה בָּאוֹת "${target.plain[0]}"!`,
      target.spokenHint,
    ],
    explanationSteps: [`הַמִּלָּה ${target.nikud} הִיא ${target.emoji}!`],
  };
}

function genLetterTrace(): Question {
  const useWord = Math.random() > 0.65;
  if (useWord) {
    const w = pick(TRACING_SPECIAL_WORDS.slice(0, 8));
    return {
      id: uid('htrw'),
      topicId: 'heb-writing-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'writing',
      kind: 'letter-trace',
      visualEmoji: w.emoji,
      promptHe: `בּוֹאִי נִכְתֹּב בְּיַחַד אֶת הַמִּלָּה: ${w.text}!`,
      audioHe: `בואי נעבור עם האצבע או העכבר ונכתוב את המילה ${w.spoken}!`,
      traceTarget: {
        text: w.text,
        letterName: w.spoken,
        emoji: w.emoji,
        wordExample: w.label,
      },
      correctAnswer: w.text,
      hints: [
        'עִבְרִי בַּעֲדִינוּת עַל הַקַּוִּים הַמְּקֻוְקָוִים מִיָּמִין לִשְׂמֹאל!',
        'אֶפְשָׁר לִבְחֹר צֶבַע קֶשֶׁת שֶׁאַתְּ אוֹהֶבֶת!',
      ],
      explanationSteps: [`כָּל הַכָּבוֹד! כָּתַבְתְּ בְּעַצְמֵךְ אֶת הַמִּלָּה ${w.text} ${w.emoji}!`],
    };
  }

  const l = pick(HEBREW_LETTERS.filter((x) => !x.isFinal));
  return {
    id: uid('htrl'),
    topicId: 'heb-writing-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'writing',
    kind: 'letter-trace',
    visualEmoji: l.emoji,
    promptHe: `בּוֹאִי נִכְתֹּב אֶת הָאוֹת ${l.name} (${l.letter}) — כְּמוֹ ${l.wordNikud}!`,
    audioHe: `בואי נכתוב את האות ${l.nameSpoken}, כמו ${l.wordPlain}! עברי על האות עם האצבע או העכבר.`,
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
  const s = pick(SENTENCES_GRADE1);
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
    explanationSteps: [`הַמִּשְׁפָּט אוֹמֵר: "${s.sentence}" → הַתְּשׁוּבָה הִיא ${s.correct}!`],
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
