import type { GradeLevel, Question, QuestionDifficulty } from '../types';
import { pickNonRepeating } from '../utils/antiRepeat';
import { stripNikud } from '../utils/hebrew';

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

/**
 * Guaranteed non-identity shuffle so word tiles NEVER appear in the already-solved order
 * (especially critical for 2-tile words!).
 */
function derangedShuffle(tiles: string[]): string[] {
  if (tiles.length <= 1) return [...tiles];
  const targetJoined = tiles.join('');
  const allIdentical = tiles.every((t) => t === tiles[0]);
  if (allIdentical) return [...tiles];
  if (tiles.length === 2) return [tiles[1], tiles[0]];
  for (let attempt = 0; attempt < 20; attempt++) {
    const cand = shuffle(tiles);
    if (cand.join('') !== targetJoined) return cand;
  }
  // Deterministic rotation fallback
  for (let shift = 1; shift < tiles.length; shift++) {
    const rot = [...tiles.slice(shift), ...tiles.slice(0, shift)];
    if (rot.join('') !== targetJoined) return rot;
  }
  return [...tiles].reverse();
}

/** Split a vocalized Hebrew word into base-letter + diacritic clusters (graphemes). */
function splitHebrewClusters(wordNikud: string): string[] {
  const matches = wordNikud.match(/[\u05D0-\u05EA][\u0591-\u05C7]*/g);
  return matches && matches.length > 0 ? matches : Array.from(wordNikud);
}

/** Mask the first letter of a vocalized Hebrew word with "_" (e.g. אַרְיֵה -> _רְיֵה). */
function maskFirstLetter(wordNikud: string): string {
  const clusters = splitHebrewClusters(wordNikud);
  if (clusters.length <= 1) return '_';
  return `_${clusters.slice(1).join('')}`;
}

/** Mask the last letter of a vocalized Hebrew word with "_" (e.g. מֶלֶךְ -> מֶלֶ_). */
function maskLastLetter(wordNikud: string): string {
  const clusters = splitHebrewClusters(wordNikud);
  if (clusters.length <= 1) return '_';
  return `${clusters.slice(0, -1).join('')}_`;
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
  { letter: 'ר', name: 'רֵישׁ', nameSpoken: 'רֵישׁ', wordNikud: 'רַכֶּבֶת', wordPlain: 'רכבת', emoji: '🚂' },
  { letter: 'ש', name: 'שִׁין', nameSpoken: 'שִׁין', wordNikud: 'שֶׁמֶשׁ', wordPlain: 'שמש', emoji: '☀️' },
  { letter: 'ת', name: 'תָּו', nameSpoken: 'תָּאו', wordNikud: 'תַּפּוּחַ', wordPlain: 'תפוח', emoji: '🍏' },
  { letter: 'ך', name: 'כַּף סוֹפִית', nameSpoken: 'כַּף סוֹפִית', wordNikud: 'מֶלֶךְ', wordPlain: 'מלך', emoji: '👑', isFinal: true },
  { letter: 'ם', name: 'מֵם סוֹפִית', nameSpoken: 'מֵם סוֹפִית', wordNikud: 'שָׁלוֹם', wordPlain: 'שלום', emoji: '🕊️', isFinal: true },
  { letter: 'ן', name: 'נוּן סוֹפִית', nameSpoken: 'נוּן סוֹפִית', wordNikud: 'גַּן', wordPlain: 'גן', emoji: '🌻', isFinal: true },
  { letter: 'ף', name: 'פֵּא סוֹפִית', nameSpoken: 'פֵּיי סוֹפִית', wordNikud: 'כַּף', wordPlain: 'כף', emoji: '🥄', isFinal: true },
  { letter: 'ץ', name: 'צָדִי סוֹפִית', nameSpoken: 'צָאדִי סוֹפִית', wordNikud: 'עֵץ', wordPlain: 'עץ', emoji: '🌳', isFinal: true },
];

const FINAL_TO_REGULAR: Record<string, string> = {
  ך: 'כ',
  ם: 'מ',
  ן: 'נ',
  ף: 'פ',
  ץ: 'צ',
};

const FINAL_LETTERS_SET = new Set(Object.keys(FINAL_TO_REGULAR));
const REGULAR_WITH_FINAL_SET = new Set(Object.values(FINAL_TO_REGULAR));
/** Silent/non-consonantal word-final letters excluded from end-sound phonemic questions. */
const SILENT_ENDING_LETTERS = new Set(['א', 'ה', 'ו', 'י', 'ע']);

/** Visually or phonetically confusable Hebrew letter groups for challenge-level distractors. */
const CONFUSABLE_LETTER_GROUPS: string[][] = [
  ['ב', 'כ', 'פ'],
  ['ד', 'ר', 'ו'],
  ['ה', 'ח', 'ת'],
  ['ו', 'ז', 'י'],
  ['כ', 'ק', 'ח'],
  ['ט', 'ת', 'ס'],
  ['ס', 'ש', 'מ'],
  ['א', 'ה', 'ע'],
  ['ג', 'נ', 'ז'],
  ['ך', 'ם', 'ן', 'ף', 'ץ'],
];

const BASIC_FAMILIAR_LETTERS = new Set(['א', 'ב', 'ג', 'ד', 'ה', 'ח', 'י', 'כ', 'ל', 'מ', 'נ', 'ש', 'ת']);

function pickLetterDistractors(
  targetChar: string,
  pool: HebrewLetterDef[],
  difficulty: QuestionDifficulty,
  count = 3
): HebrewLetterDef[] {
  const candidates = pool.filter((l) => l.letter !== targetChar);
  const confusablePeers = new Set<string>();
  for (const grp of CONFUSABLE_LETTER_GROUPS) {
    if (grp.includes(targetChar)) {
      for (const ch of grp) {
        if (ch !== targetChar) confusablePeers.add(ch);
      }
    }
  }

  if (difficulty === 'basic') {
    const distinct = shuffle(candidates.filter((l) => !confusablePeers.has(l.letter)));
    if (distinct.length >= count) return distinct.slice(0, count);
    return [...distinct, ...shuffle(candidates.filter((l) => confusablePeers.has(l.letter)))].slice(0, count);
  }

  if (difficulty === 'challenge') {
    const close = shuffle(candidates.filter((l) => confusablePeers.has(l.letter)));
    const rest = shuffle(candidates.filter((l) => !confusablePeers.has(l.letter)));
    return [...close.slice(0, 2), ...rest].slice(0, count);
  }

  return shuffle(candidates).slice(0, count);
}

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
  // Kamatz / Patach (A) initial vowel words
  { nikud: 'אַבָּא', plain: 'אבא', emoji: '👨', vowelGroup: 'a', tiles: ['אַ', 'בָּ', 'א'], spokenHint: 'מַתְחִיל בַּצְּלִיל אַה: אַבָּא!' },
  { nikud: 'תְּהִילָּה', plain: 'תהילה', emoji: '🌟', vowelGroup: 'ie', tiles: ['תְּ', 'הִי', 'לָּ', 'ה'], spokenHint: 'שֵׁם מְיֻחָד וְיָפֶה שֶׁמַּתְחִיל בְּתָו: תְּהִילָּה!' },
  { nikud: 'אִמָּא', plain: 'אמא', emoji: '👩', vowelGroup: 'ie', tiles: ['אִ', 'מָּ', 'א'], spokenHint: 'מַתְחִיל בַּצְּלִיל אִי: אִמָּא!' },
  { nikud: 'אֱלִיאָב', plain: 'אליאב', emoji: '🔭', vowelGroup: 'ie', tiles: ['אֱ', 'לִי', 'אָ', 'ב'], spokenHint: 'שֵׁם שֶׁל אָח גָּדוֹל וְאַלּוּף: אֱלִיאָב!' },
  { nikud: 'הוֹדָיָה', plain: 'הודיה', emoji: '🌺', vowelGroup: 'ou', tiles: ['הוֹ', 'דָ', 'יָ', 'ה'], spokenHint: 'שֵׁם שֶׁל אָחוֹת נֶהֱדֶרֶת: הוֹדָיָה!' },
  { nikud: 'שַׁבָּת', plain: 'שבת', emoji: '🍷', vowelGroup: 'a', tiles: ['שַׁ', 'בָּ', 'ת'], spokenHint: 'יוֹם הַמְּנוּחָה הַמְּיֻחָד בְּסוֹף הַשָּׁבוּעַ: שַׁבָּת!' },
  { nikud: 'חַלָּה', plain: 'חלה', emoji: '🍞', vowelGroup: 'a', tiles: ['חַ', 'לָּ', 'ה'], spokenHint: 'אוֹכְלִים אוֹתָהּ בִּסְעוּדַת שַׁבָּת: חַלָּה!' },
  { nikud: 'דָּג', plain: 'דג', emoji: '🐟', vowelGroup: 'a', tiles: ['דָּ', 'ג'], spokenHint: 'שׁוֹחֶה בַּמַּיִם: דָּג!' },
  { nikud: 'יָד', plain: 'יד', emoji: '✋', vowelGroup: 'a', tiles: ['יָ', 'ד'], spokenHint: 'יֵשׁ לָנוּ שְׁתַּיִם כָּאֵלֶּה: יָד!' },
  { nikud: 'גַּן', plain: 'גן', emoji: '🌻', vowelGroup: 'a', tiles: ['גַּ', 'ן'], spokenHint: 'הַמָּקוֹם הַשָּׂמֵחַ שֶׁבּוֹ לוֹמְדִים וּמְשַׂחֲקִים: גַּן!' },
  { nikud: 'הַר', plain: 'הר', emoji: '⛰️', vowelGroup: 'a', tiles: ['הַ', 'ר'], spokenHint: 'גָּבוֹהַּ מְאוֹד בַּטֶּבַע: הַר!' },
  { nikud: 'בַּיִת', plain: 'בית', emoji: '🏠', vowelGroup: 'a', tiles: ['בַּ', 'יִ', 'ת'], spokenHint: 'הַמָּקוֹם הַחַם שֶׁל הַמִּשְׁפָּחָה: בַּיִת!' },
  { nikud: 'סַבָּא', plain: 'סבא', emoji: '👴', vowelGroup: 'a', tiles: ['סַ', 'בָּ', 'א'], spokenHint: 'אַבָּא שֶׁל אַבָּא אוֹ אִמָּא: סַבָּא!' },
  { nikud: 'סַבְתָּא', plain: 'סבתא', emoji: '👵', vowelGroup: 'a', tiles: ['סַבְ', 'תָּ', 'א'], spokenHint: 'אִמָּא שֶׁל אַבָּא אוֹ אִמָּא: סַבְתָּא!' },
  { nikud: 'יָם', plain: 'ים', emoji: '🌊', vowelGroup: 'a', tiles: ['יָ', 'ם'], spokenHint: 'גָּדוֹל וְכָחֹל עִם גַּלִּים: יָם!' },
  { nikud: 'כַּף', plain: 'כף', emoji: '🥄', vowelGroup: 'a', tiles: ['כַּ', 'ף'], spokenHint: 'אוֹכְלִים אִתָּהּ מָרָק: כַּף!' },
  { nikud: 'צַב', plain: 'צב', emoji: '🐢', vowelGroup: 'a', tiles: ['צַ', 'ב'], spokenHint: 'הוֹלֵךְ לְאַט עִם בַּיִת עַל הַגַּב: צַב!' },
  { nikud: 'גָּמָל', plain: 'גמל', emoji: '🐪', vowelGroup: 'a', tiles: ['גָּ', 'מָ', 'ל'], spokenHint: 'מְטַיֵּל בַּמִּדְבָּר עִם דַּבֶּשֶׁת: גָּמָל!' },
  { nikud: 'בָּנָנָה', plain: 'בננה', emoji: '🍌', vowelGroup: 'a', tiles: ['בָּ', 'נָ', 'נָ', 'ה'], spokenHint: 'פְּרִי צָהֹב וּמָתוֹק: בָּנָנָה!' },
  { nikud: 'מַתָּנָה', plain: 'מתנה', emoji: '🎁', vowelGroup: 'a', tiles: ['מַ', 'תָּ', 'נָ', 'ה'], spokenHint: 'מְקַבְּלִים בְּיוֹם הֻלֶּדֶת: מַתָּנָה!' },
  { nikud: 'פָּרָה', plain: 'פרה', emoji: '🐄', vowelGroup: 'a', tiles: ['פָּ', 'רָ', 'ה'], spokenHint: 'נוֹתֶנֶת לָנוּ חָלָב בָּרֶפֶת: פָּרָה!' },
  { nikud: 'חָלָב', plain: 'חלב', emoji: '🥛', vowelGroup: 'a', tiles: ['חָ', 'לָ', 'ב'], spokenHint: 'מַשְׁקֶה לָבָן וְטָעִים: חָלָב!' },
  { nikud: 'דְּבַשׁ', plain: 'דבש', emoji: '🍯', vowelGroup: 'a', tiles: ['דְּ', 'בַ', 'שׁ'], spokenHint: 'מָתוֹק מְאוֹד בְּרֹאשׁ הַשָּׁנָה: דְּבַשׁ!' },
  { nikud: 'פַּרְפַּר', plain: 'פרפר', emoji: '🦋', vowelGroup: 'a', tiles: ['פַּרְ', 'פַּ', 'ר'], spokenHint: 'עָף צִבְעוֹנִי מֵעַל הַפְּרָחִים: פַּרְפַּר!' },
  { nikud: 'זַיִת', plain: 'זית', emoji: '🫒', vowelGroup: 'a', tiles: ['זַ', 'יִ', 'ת'], spokenHint: 'פְּרִי מִשִּׁבְעַת הַמִּינִים שֶׁל אֶרֶץ יִשְׂרָאֵל: זַיִת!' },
  { nikud: 'מַיִם', plain: 'מים', emoji: '💧', vowelGroup: 'a', tiles: ['מַ', 'יִ', 'ם'], spokenHint: 'שׁוֹתִים כְּשֶׁצְּמֵאִים: מַיִם!' },
  { nikud: 'עָנָן', plain: 'ענן', emoji: '☁️', vowelGroup: 'a', tiles: ['עָ', 'נָ', 'ן'], spokenHint: 'שָׁט לָבָן בַּשָּׁמַיִם: עָנָן!' },
  { nikud: 'תָּמָר', plain: 'תמר', emoji: '🌴', vowelGroup: 'a', tiles: ['תָּ', 'מָ', 'ר'], spokenHint: 'פְּרִי מָתוֹק מִשִּׁבְעַת הַמִּינִים: תָּמָר!' },
  { nikud: 'חָתוּל', plain: 'חתול', emoji: '🐱', vowelGroup: 'a', tiles: ['חָ', 'תוּ', 'ל'], spokenHint: 'אוֹמֵר מְיָאוּ וּמְגַרְגֵּר: חָתוּל!' },
  { nikud: 'אַרְיֵה', plain: 'אריה', emoji: '🦁', vowelGroup: 'a', tiles: ['אַרְ', 'יֵ', 'ה'], spokenHint: 'מֶלֶךְ הַחַיּוֹת הָאַמִּיץ: אַרְיֵה!' },
  { nikud: 'אַרְנָב', plain: 'ארנב', emoji: '🐰', vowelGroup: 'a', tiles: ['אַרְ', 'נָ', 'ב'], spokenHint: 'קוֹפֵץ וְאוֹהֵב גֶּזֶר: אַרְנָב!' },
  { nikud: 'בַּרְוָז', plain: 'ברווז', emoji: '🦆', vowelGroup: 'a', tiles: ['בַּרְ', 'וָ', 'ז'], spokenHint: 'שׁוֹחֶה בָּאֲגַם וְאוֹמֵר גַּע גַּע: בַּרְוָז!' },

  // Chirik / Tzere / Segol (I & E) initial vowel words
  { nikud: 'נֵר', plain: 'נר', emoji: '🕯️', vowelGroup: 'ie', tiles: ['נֵ', 'ר'], spokenHint: 'מַדְלִיקִים בְּעֶרֶב שַׁבָּת וּבַחֲנֻכָּה: נֵר!' },
  { nikud: 'לֵב', plain: 'לב', emoji: '❤️', vowelGroup: 'ie', tiles: ['לֵ', 'ב'], spokenHint: 'פּוֹעֵם בֶּחָזֶה בְּאַהֲבָה: לֵב!' },
  { nikud: 'עֵץ', plain: 'עץ', emoji: '🌳', vowelGroup: 'ie', tiles: ['עֵ', 'ץ'], spokenHint: 'צוֹמֵחַ בַּגִּנָּה וְנוֹתֵן צֵל וּפֵרוֹת: עֵץ!' },
  { nikud: 'סֵפֶר', plain: 'ספר', emoji: '📖', vowelGroup: 'ie', tiles: ['סֵ', 'פֶ', 'ר'], spokenHint: 'קוֹרְאִים בּוֹ סִפּוּרִים יָפִים: סֵפֶר!' },
  { nikud: 'שֶׁמֶשׁ', plain: 'שמש', emoji: '☀️', vowelGroup: 'ie', tiles: ['שֶׁ', 'מֶ', 'שׁ'], spokenHint: 'מְאִירָה בַּשָּׁמַיִם בַּבֹּקֶר: שֶׁמֶשׁ!' },
  { nikud: 'פֶּרַח', plain: 'פרח', emoji: '🌸', vowelGroup: 'ie', tiles: ['פֶּ', 'רַ', 'ח'], spokenHint: 'פּוֹרֵחַ וְצִבְעוֹנִי בַּגִּנָּה: פֶּרַח!' },
  { nikud: 'שִׁיר', plain: 'שיר', emoji: '🎵', vowelGroup: 'ie', tiles: ['שִׁי', 'ר'], spokenHint: 'שָׁרִים בְּיַחַד בְּשִׂמְחָה: שִׁיר!' },
  { nikud: 'כֶּלֶב', plain: 'כלב', emoji: '🐶', vowelGroup: 'ie', tiles: ['כֶּ', 'לֶ', 'ב'], spokenHint: 'חַיָּה חֲמוּדָה שֶׁאוֹהֶבֶת לְשַׂחֵק: כֶּלֶב!' },
  { nikud: 'מֶלֶךְ', plain: 'מלך', emoji: '👑', vowelGroup: 'ie', tiles: ['מֶ', 'לֶ', 'ךְ'], spokenHint: 'חוֹבֵשׁ כֶּתֶר שֶׁל זָהָב: מֶלֶךְ!' },
  { nikud: 'קֶשֶׁת', plain: 'קשת', emoji: '🌈', vowelGroup: 'ie', tiles: ['קֶ', 'שֶׁ', 'ת'], spokenHint: 'צִבְעוֹנִית בַּשָּׁמַיִם אַחֲרֵי הַגֶּשֶׁם: קֶשֶׁת!' },
  { nikud: 'וֶרֶד', plain: 'ורד', emoji: '🌹', vowelGroup: 'ie', tiles: ['וֶ', 'רֶ', 'ד'], spokenHint: 'פֶּרַח אָדֹם וְרֵיחָנִי: וֶרֶד!' },
  { nikud: 'דֶּגֶל', plain: 'דגל', emoji: '🇮🇱', vowelGroup: 'ie', tiles: ['דֶּ', 'גֶ', 'ל'], spokenHint: 'כָּחֹל וְלָבָן שֶׁל מְדִינַת יִשְׂרָאֵל: דֶּגֶל!' },
  { nikud: 'גֶּשֶׁם', plain: 'גשם', emoji: '🌧️', vowelGroup: 'ie', tiles: ['גֶּ', 'שֶׁ', 'ם'], spokenHint: 'יוֹרֵד בַּחֹרֶף וּמַשְׁקֶה אֶת הָאֲדָמָה: גֶּשֶׁם!' },
  { nikud: 'שֶׁלֶג', plain: 'שלג', emoji: '❄️', vowelGroup: 'ie', tiles: ['שֶׁ', 'לֶ', 'ג'], spokenHint: 'לָבָן וְקַר שֶׁיּוֹרֵד בַּחֶרְמוֹן וּבִירוּשָׁלַיִם: שֶׁלֶג!' },
  { nikud: 'גֶּזֶר', plain: 'גזר', emoji: '🥕', vowelGroup: 'ie', tiles: ['גֶּ', 'זֶ', 'ר'], spokenHint: 'יֶרֶק כָּתֹם וְטָעִים: גֶּזֶר!' },
  { nikud: 'לֶחֶם', plain: 'לחם', emoji: '🥖', vowelGroup: 'ie', tiles: ['לֶ', 'חֶ', 'ם'], spokenHint: 'מְבָרְכִים עָלָיו הַמּוֹצִיא: לֶחֶם!' },
  { nikud: 'פִּיל', plain: 'פיל', emoji: '🐘', vowelGroup: 'ie', tiles: ['פִּי', 'ל'], spokenHint: 'חַיָּה גְּדוֹלָה עִם חֵדֶק אָרֹךְ: פִּיל!' },
  { nikud: 'קִיר', plain: 'קיר', emoji: '🧱', vowelGroup: 'ie', tiles: ['קִי', 'ר'], spokenHint: 'בּוֹנֶה אֶת הַחֲדָרִים בַּבַּיִת: קִיר!' },
  { nikud: 'תִּיק', plain: 'תיק', emoji: '🎒', vowelGroup: 'ie', tiles: ['תִּי', 'ק'], spokenHint: 'לוֹקְחִים אִתָּנוּ לַגַּן וּלְבֵית הַסֵּפֶר: תִּיק!' },
  { nikud: 'צְבִי', plain: 'צבי', emoji: '🦌', vowelGroup: 'ie', tiles: ['צְ', 'בִי'], spokenHint: 'רָץ מַהֵר מְאוֹד בְּאֶרֶץ יִשְׂרָאֵל: צְבִי!' },
  { nikud: 'רִמּוֹן', plain: 'רימון', emoji: '🍅', vowelGroup: 'ie', tiles: ['רִ', 'מּוֹ', 'ן'], spokenHint: 'פְּרִי אָדֹם מָלֵא גַּרְעִינִים לְרֹאשׁ הַשָּׁנָה: רִמּוֹן!' },
  { nikud: 'צִפּוֹר', plain: 'ציפור', emoji: '🐦', vowelGroup: 'ie', tiles: ['צִ', 'פּוֹ', 'ר'], spokenHint: 'עָפָה בַּשָּׁמַיִם וּמְצַיֶּצֶת בַּבֹּקֶר: צִפּוֹר!' },
  { nikud: 'כִּסֵּא', plain: 'כיסא', emoji: '🪑', vowelGroup: 'ie', tiles: ['כִּ', 'סֵּ', 'א'], spokenHint: 'יוֹשְׁבִים עָלָיו לְיַד הַשֻּׁלְחָן: כִּסֵּא!' },
  { nikud: 'יֶלֶד', plain: 'ילד', emoji: '👦', vowelGroup: 'ie', tiles: ['יֶ', 'לֶ', 'ד'], spokenHint: 'חָבֵר טוֹב מֵהַגַּן: יֶלֶד!' },
  { nikud: 'יַלְדָּה', plain: 'ילדה', emoji: '👧', vowelGroup: 'a', tiles: ['יַלְ', 'דָּ', 'ה'], spokenHint: 'חֲבֵרָה מְתוּקָה מֵהַגַּן: יַלְדָּה!' },
  { nikud: 'בֵּיצָה', plain: 'ביצה', emoji: '🥚', vowelGroup: 'ie', tiles: ['בֵּי', 'צָ', 'ה'], spokenHint: 'אוֹכְלִים בַּאֲרוּחַת בֹּקֶר: בֵּיצָה!' },

  // Cholam / Shuruk / Kubutz (O & U) + A-initial words containing O/U (classified accurately by FIRST vowel!)
  { nikud: 'אוֹר', plain: 'אור', emoji: '✨', vowelGroup: 'ou', tiles: ['אוֹ', 'ר'], spokenHint: 'מֵאִיר לָנוּ אֶת הַדֶּרֶךְ: אוֹר!' },
  { nikud: 'שָׁלוֹם', plain: 'שלום', emoji: '🤝', vowelGroup: 'a', tiles: ['שָׁ', 'לוֹ', 'ם'], spokenHint: 'בְּרָכָה יָפָה בְּכָל בֹּקֶר וּבְשַׁבָּת: שָׁלוֹם!' },
  { nikud: 'תּוֹרָה', plain: 'תורה', emoji: '📜', vowelGroup: 'ou', tiles: ['תּוֹ', 'רָ', 'ה'], spokenHint: 'הַמַּתָּנָה הַיְּקָרָה שֶׁל עַם יִשְׂרָאֵל: תּוֹרָה!' },
  { nikud: 'סוּס', plain: 'סוס', emoji: '🐴', vowelGroup: 'ou', tiles: ['סוּ', 'ס'], spokenHint: 'דּוֹהֵר מַהֵר בַּשָּׂדֶה: סוּס!' },
  { nikud: 'תּוּת', plain: 'תות', emoji: '🍓', vowelGroup: 'ou', tiles: ['תּוּ', 'ת'], spokenHint: 'פְּרִי אָדֹם וּמָתוֹק: תּוּת!' },
  { nikud: 'כּוֹכָב', plain: 'כוכב', emoji: '⭐', vowelGroup: 'ou', tiles: ['כּוֹ', 'כָ', 'ב'], spokenHint: 'נוֹצֵץ בַּלַּיְלָה בַּשָּׁמַיִם: כּוֹכָב!' },
  { nikud: 'תַּפּוּחַ', plain: 'תפוח', emoji: '🍏', vowelGroup: 'a', tiles: ['תַּ', 'פּוּ', 'חַ'], spokenHint: 'אוֹכְלִים עִם דְּבַשׁ בְּרֹאשׁ הַשָּׁנָה: תַּפּוּחַ!' },
  { nikud: 'דֹּב', plain: 'דוב', emoji: '🐻', vowelGroup: 'ou', tiles: ['דֹּ', 'ב'], spokenHint: 'חַיָּה גְּדוֹלָה שֶׁאוֹהֶבֶת דְּבַשׁ: דֹּב!' },
  { nikud: 'קוֹף', plain: 'קוף', emoji: '🐒', vowelGroup: 'ou', tiles: ['קוֹ', 'ף'], spokenHint: 'מְטַפֵּס עַל עֵצִים וְאוֹהֵב בָּנָנָה: קוֹף!' },
  { nikud: 'כּוֹס', plain: 'כוס', emoji: '🥤', vowelGroup: 'ou', tiles: ['כּוֹ', 'ס'], spokenHint: 'שׁוֹתִים מִמֶּנָּה מַיִם אוֹ מִיץ עֲנָבִים: כּוֹס!' },
  { nikud: 'יוֹנָה', plain: 'יונה', emoji: '🕊️', vowelGroup: 'ou', tiles: ['יוֹ', 'נָ', 'ה'], spokenHint: 'הַצִּפּוֹר הַלְּבָנָה שֶׁל הַשָּׁלוֹם: יוֹנָה!' },
  { nikud: 'שׁוֹפָר', plain: 'שופר', emoji: '📯', vowelGroup: 'ou', tiles: ['שׁוֹ', 'פָ', 'ר'], spokenHint: 'תּוֹקְעִים בּוֹ בְּרֹאשׁ הַשָּׁנָה: שׁוֹפָר!' },
  { nikud: 'כּוֹבַע', plain: 'כובע', emoji: '🧢', vowelGroup: 'ou', tiles: ['כּוֹ', 'בַ', 'ע'], spokenHint: 'חוֹבְשִׁים עַל הָרֹאשׁ בַּשֶּׁמֶשׁ: כּוֹבַע!' },
  { nikud: 'אוֹטוֹ', plain: 'אוטו', emoji: '🚗', vowelGroup: 'ou', tiles: ['אוֹ', 'טוֹ'], spokenHint: 'נוֹסְעִים בּוֹ לְטִיּוּל מִשְׁפַּחְתִּי: אוֹטוֹ!' },
  { nikud: 'בָּלוֹן', plain: 'בלון', emoji: '🎈', vowelGroup: 'a', tiles: ['בָּ', 'לוֹ', 'ן'], spokenHint: 'עָף גָּבוֹהַּ בְּיוֹם הֻלֶּדֶת: בָּלוֹן!' },
  { nikud: 'שָׁעוֹן', plain: 'שעון', emoji: '⏰', vowelGroup: 'a', tiles: ['שָׁ', 'עוֹ', 'ן'], spokenHint: 'מַרְאֶה לָנוּ מָה הַשָּׁעָה: שָׁעוֹן!' },
  { nikud: 'אַרְמוֹן', plain: 'ארמון', emoji: '🏰', vowelGroup: 'a', tiles: ['אַרְ', 'מוֹ', 'ן'], spokenHint: 'בּוֹנִים בַּחוֹל בַּיָּם אוֹ לְסִפּוּר עַל מֶלֶךְ: אַרְמוֹן!' },
  { nikud: 'עוּגָה', plain: 'עוגה', emoji: '🎂', vowelGroup: 'ou', tiles: ['עוּ', 'גָ', 'ה'], spokenHint: 'אוֹפִים לְשַׁבָּת וּלְיוֹם הֻלֶּדֶת: עוּגָה!' },
  { nikud: 'סֻכָּה', plain: 'סוכה', emoji: '🌿', vowelGroup: 'ou', tiles: ['סֻ', 'כָּ', 'ה'], spokenHint: 'יוֹשְׁבִים בָּהּ בְּחַג הַסֻּכּוֹת: סֻכָּה!' },
  { nikud: 'לוּלָב', plain: 'לולב', emoji: '🌾', vowelGroup: 'ou', tiles: ['לוּ', 'לָ', 'ב'], spokenHint: 'מֵאַרְבַּעַת הַמִּינִים בְּסֻכּוֹת: לוּלָב!' },
  { nikud: 'כַּדּוּר', plain: 'כדור', emoji: '⚽', vowelGroup: 'a', tiles: ['כַּ', 'דּוּ', 'ר'], spokenHint: 'מְשַׂחֲקִים וּמִתְמַסְּרִים אִתּוֹ בֶּחָצֵר: כַּדּוּר!' },
  { nikud: 'בֻּבָּה', plain: 'בובה', emoji: '🪆', vowelGroup: 'ou', tiles: ['בֻּ', 'בָּ', 'ה'], spokenHint: 'מִשְׂחָק אָהוּב בַּבַּיִת וּבַגַּן: בֻּבָּה!' },
  { nikud: 'שֻׁלְחָן', plain: 'שולחן', emoji: '🍽️', vowelGroup: 'ou', tiles: ['שֻׁלְ', 'חָ', 'ן'], spokenHint: 'יוֹשְׁבִים סְבִיבוֹ בִּסְעוּדַת שַׁבָּת: שֻׁלְחָן!' },
  { nikud: 'יַנְשׁוּף', plain: 'ינשוף', emoji: '🦉', vowelGroup: 'a', tiles: ['יַנְ', 'שׁוּ', 'ף'], spokenHint: 'צִפּוֹר חֲכָמָה שֶׁעֵרָה בַּלַּיְלָה: יַנְשׁוּף!' },
];

export const TRACING_SPECIAL_WORDS: { text: string; label: string; emoji: string; spoken: string }[] = [
  { text: 'תְּהִילָּה', label: 'תְּהִילָּה (שֵׁם מְיֻחָד!)', emoji: '🌟', spoken: 'תְּהִילָּה' },
  { text: 'אַבָּא', label: 'אַבָּא', emoji: '👨', spoken: 'אַבָּא' },
  { text: 'אִמָּא', label: 'אִמָּא', emoji: '👩', spoken: 'אִמָּא' },
  { text: 'אֱלִיאָב', label: 'אֱלִיאָב', emoji: '🔭', spoken: 'אֱלִיאָב' },
  { text: 'הוֹדָיָה', label: 'הוֹדָיָה', emoji: '🦋', spoken: 'הוֹדָיָה' },
  { text: 'סַבָּא', label: 'סַבָּא', emoji: '👴', spoken: 'סַבָּא' },
  { text: 'סַבְתָּא', label: 'סַבְתָּא', emoji: '👵', spoken: 'סַבְתָּא' },
  { text: 'שַׁבָּת', label: 'שַׁבָּת', emoji: '🕯️', spoken: 'שַׁבָּת' },
  { text: 'חַלָּה', label: 'חַלָּה', emoji: '🍞', spoken: 'חַלָּה' },
  { text: 'אוֹר', label: 'אוֹר', emoji: '✨', spoken: 'אוֹר' },
  { text: 'שָׁלוֹם', label: 'שָׁלוֹם', emoji: '🕊️', spoken: 'שָׁלוֹם' },
  { text: 'תּוֹרָה', label: 'תּוֹרָה', emoji: '📜', spoken: 'תּוֹרָה' },
  { text: 'בַּיִת', label: 'בַּיִת', emoji: '🏠', spoken: 'בַּיִת' },
  { text: 'לֵב', label: 'לֵב', emoji: '❤️', spoken: 'לֵב' },
  { text: 'פֶּרַח', label: 'פֶּרַח', emoji: '🌸', spoken: 'פֶּרַח' },
  { text: 'שֶׁמֶשׁ', label: 'שֶׁמֶשׁ', emoji: '☀️', spoken: 'שֶׁמֶשׁ' },
  { text: 'סֵפֶר', label: 'סֵפֶר', emoji: '📖', spoken: 'סֵפֶר' },
  { text: 'גַּן', label: 'גַּן', emoji: '🌻', spoken: 'גַּן' },
  { text: 'דָּג', label: 'דָּג', emoji: '🐟', spoken: 'דָּג' },
  { text: 'תּוּת', label: 'תּוּת', emoji: '🍓', spoken: 'תּוּת' },
  { text: 'עֵץ', label: 'עֵץ', emoji: '🌳', spoken: 'עֵץ' },
  { text: 'נֵר', label: 'נֵר', emoji: '🕯️', spoken: 'נֵר' },
  { text: 'שִׁיר', label: 'שִׁיר', emoji: '🎵', spoken: 'שִׁיר' },
  { text: 'כּוֹכָב', label: 'כּוֹכָב', emoji: '⭐', spoken: 'כּוֹכָב' },
  { text: 'קֶשֶׁת', label: 'קֶשֶׁת', emoji: '🌈', spoken: 'קֶשֶׁת' },
];

interface NikudSyllableDef {
  syl: string;
  /** Standard written Hebrew explanation (NO phonetic TTS hacks!) */
  sound: string;
  /** Dedicated phonetic string for TTS pronunciation only */
  spokenSyl: string;
  word: string;
  emoji: string;
}

const NIKUD_SYLLABLES: Record<'a' | 'ie' | 'ou', NikudSyllableDef[]> = {
  a: [
    { syl: 'אַ', sound: 'אָלֶף עִם פַּתַח', spokenSyl: 'אַה', word: 'אַבָּא', emoji: '👨' },
    { syl: 'בַּ', sound: 'בֵּית עִם פַּתַח', spokenSyl: 'בַּה', word: 'בַּיִת', emoji: '🏠' },
    { syl: 'גַּ', sound: 'גִּימֶל עִם פַּתַח', spokenSyl: 'גַּה', word: 'גַּן', emoji: '🌻' },
    { syl: 'דָּ', sound: 'דָּלֶת עִם קָמָץ', spokenSyl: 'דַּה', word: 'דָּג', emoji: '🐟' },
    { syl: 'חַ', sound: 'חֵית עִם פַּתַח', spokenSyl: 'חַה', word: 'חַלָּה', emoji: '🍞' },
    { syl: 'שַׁ', sound: 'שִׁין עִם פַּתַח', spokenSyl: 'שַׁה', word: 'שַׁבָּת', emoji: '🍷' },
    { syl: 'תַּ', sound: 'תָּו עִם פַּתַח', spokenSyl: 'תַּה', word: 'תַּפּוּחַ', emoji: '🍏' },
    { syl: 'מַ', sound: 'מֵם עִם פַּתַח', spokenSyl: 'מַה', word: 'מַיִם', emoji: '💧' },
    { syl: 'סַ', sound: 'סָמֶךְ עִם פַּתַח', spokenSyl: 'סַה', word: 'סַבָּא', emoji: '👴' },
  ],
  ie: [
    { syl: 'אִ', sound: 'אָלֶף עִם חִירִיק', spokenSyl: 'אִי', word: 'אִמָּא', emoji: '👩' },
    { syl: 'שִׁי', sound: 'שִׁין עִם חִירִיק', spokenSyl: 'שִׁי', word: 'שִׁיר', emoji: '🎵' },
    { syl: 'פִּי', sound: 'פֵּא עִם חִירִיק', spokenSyl: 'פִּי', word: 'פִּיל', emoji: '🐘' },
    { syl: 'נֵ', sound: 'נוּן עִם צֵירֵי', spokenSyl: 'נֵיי', word: 'נֵר', emoji: '🕯️' },
    { syl: 'לֵ', sound: 'לָמֶד עִם צֵירֵי', spokenSyl: 'לֵיי', word: 'לֵב', emoji: '❤️' },
    { syl: 'סֵ', sound: 'סָמֶךְ עִם צֵירֵי', spokenSyl: 'סֵיי', word: 'סֵפֶר', emoji: '📖' },
    { syl: 'פֶּ', sound: 'פֵּא עִם סֶגּוֹל', spokenSyl: 'פֶּה', word: 'פֶּרַח', emoji: '🌸' },
    { syl: 'שֶׁ', sound: 'שִׁין עִם סֶגּוֹל', spokenSyl: 'שֶׁה', word: 'שֶׁמֶשׁ', emoji: '☀️' },
    { syl: 'מֶ', sound: 'מֵם עִם סֶגּוֹל', spokenSyl: 'מֶה', word: 'מֶלֶךְ', emoji: '👑' },
  ],
  ou: [
    { syl: 'אוֹ', sound: 'אָלֶף עִם חוֹלָם', spokenSyl: 'אוֹ', word: 'אוֹר', emoji: '✨' },
    { syl: 'תּוֹ', sound: 'תָּו עִם חוֹלָם', spokenSyl: 'תּוֹ', word: 'תּוֹרָה', emoji: '📜' },
    { syl: 'כּוֹ', sound: 'כַּף עִם חוֹלָם', spokenSyl: 'כּוֹ', word: 'כּוֹכָב', emoji: '⭐' },
    { syl: 'יוֹ', sound: 'יוֹד עִם חוֹלָם', spokenSyl: 'יוֹ', word: 'יוֹנָה', emoji: '🕊️' },
    { syl: 'שׁוֹ', sound: 'שִׁין עִם חוֹלָם', spokenSyl: 'שׁוֹ', word: 'שׁוֹפָר', emoji: '📯' },
    { syl: 'סוּ', sound: 'סָמֶךְ עִם שׁוּרוּק', spokenSyl: 'סוּ', word: 'סוּס', emoji: '🐴' },
    { syl: 'תּוּ', sound: 'תָּו עִם שׁוּרוּק', spokenSyl: 'תּוּ', word: 'תּוּת', emoji: '🍓' },
    { syl: 'עוּ', sound: 'עַיִן עִם שׁוּרוּק', spokenSyl: 'עוּ', word: 'עוּגָה', emoji: '🎂' },
  ],
};

/** Rhyming pairs for joyful Kindergarten phonological awareness! */
const RHYME_SETS = [
  { word: 'גַּן', emoji: '🌻', rhyme: 'עָנָן', rhymeEmoji: '☁️', distractors: ['🐟 דָּג', '☀️ שֶׁמֶשׁ', '🐴 סוּס'] },
  { word: 'תּוּת', emoji: '🍓', rhyme: 'חוּט', rhymeEmoji: '🧵', distractors: ['📖 סֵפֶר', '🌳 עֵץ', '🏠 בַּיִת'] },
  { word: 'נֵר', emoji: '🕯️', rhyme: 'חָבֵר', rhymeEmoji: '🤝', distractors: ['🌸 פֶּרַח', '🍞 חַלָּה', '⭐ כּוֹכָב'] },
  { word: 'בַּיִת', emoji: '🏠', rhyme: 'זַיִת', rhymeEmoji: '🫒', distractors: ['🐶 כֶּלֶב', '🎈 בָּלוֹן', '🦁 אַרְיֵה'] },
  { word: 'שִׁיר', emoji: '🎵', rhyme: 'קִיר', rhymeEmoji: '🧱', distractors: ['🥕 גֶּזֶר', '🐄 פָּרָה', '👑 מֶלֶךְ'] },
  { word: 'רִמּוֹן', emoji: '🍅', rhyme: 'בָּלוֹן', rhymeEmoji: '🎈', distractors: ['❤️ לֵב', '🌊 יָם', '🐢 צַב'] },
  { word: 'חַלָּה', emoji: '🍞', rhyme: 'כַּלָּה', rhymeEmoji: '💐', distractors: ['💧 מַיִם', '🐒 קוֹף', '🎒 תִּיק'] },
  { word: 'יָד', emoji: '✋', rhyme: 'כַּד', rhymeEmoji: '🏺', distractors: ['☀️ שֶׁמֶשׁ', '🦋 פַּרְפַּר', '🍌 בָּנָנָה'] },
  { word: 'שָׁלוֹם', emoji: '🕊️', rhyme: 'חֲלוֹם', rhymeEmoji: '🌙', distractors: ['🌳 עֵץ', '📖 סֵפֶר', '🐘 פִּיל'] },
  { word: 'אוֹר', emoji: '✨', rhyme: 'צִפּוֹר', rhymeEmoji: '🐦', distractors: ['🍯 דְּבַשׁ', '🎂 עוּגָה', '⚽ כַּדּוּר'] },
];

interface SentenceGrade1Entry {
  sentence: string;
  questionHe: string;
  audioHe: string;
  /** Neutral context icon that NEVER spoils the correct answer option's emoji! */
  emoji: string;
  subSkill: 'sentence-what' | 'sentence-where' | 'sentence-who';
  options: string[];
  correct: string;
  hint1: string;
  hint2: string;
}

const SENTENCES_GRADE1: SentenceGrade1Entry[] = [
  {
    sentence: 'אַבָּא בָּא הַבַּיְתָה עִם חַלָּה.',
    questionHe: 'מָה הֵבִיא אַבָּא הַבַּיְתָה?',
    audioHe: 'קִרְאִי אֶת הַמִּשְׁפָּט: אַבָּא בָּא הַבַּיְתָה עִם חַלָּה. מָה הֵבִיא אַבָּא הַבַּיְתָה?',
    emoji: '📖',
    subSkill: 'sentence-what',
    options: ['🍞 חַלָּה', '🐟 דָּג', '🐴 סוּס', '🌈 קֶשֶׁת'],
    correct: '🍞 חַלָּה',
    hint1: 'חַפְּשִׂי אֶת הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט — הִיא מַתְחִילָה בָּאוֹת חֵית!',
    hint2: 'אוֹכְלִים אֶת זֶה בִּסְעוּדַת שַׁבָּת — הִסְתַּכְּלִי בַּתְּמוּנוֹת!',
  },
  {
    sentence: 'אִמָּא מַדְלִיקָה נֵרוֹת שַׁבָּת.',
    questionHe: 'מָה אִמָּא מַדְלִיקָה?',
    audioHe: 'אִמָּא מַדְלִיקָה נֵרוֹת שַׁבָּת. מָה אִמָּא מַדְלִיקָה?',
    emoji: '✨',
    subSkill: 'sentence-what',
    options: ['🕯️ נֵרוֹת שַׁבָּת', '🌳 עֵץ', '📖 סֵפֶר', '🍓 תּוּת'],
    correct: '🕯️ נֵרוֹת שַׁבָּת',
    hint1: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת נוּן!',
    hint2: 'זֶה מֵאִיר אֶת הַבַּיִת בְּעֶרֶב שַׁבָּת!',
  },
  {
    sentence: 'תְּהִילָּה קוֹטֶפֶת פֶּרַח יָפֶה בַּגָּן.',
    questionHe: 'אֵיפֹה תְּהִילָּה קוֹטֶפֶת פֶּרַח?',
    audioHe: 'תְּהִילָּה קוֹטֶפֶת פֶּרַח יָפֶה בַּגָּן. אֵיפֹה תְּהִילָּה קוֹטֶפֶת פֶּרַח?',
    emoji: '🗣️',
    subSkill: 'sentence-where',
    options: ['🌻 בַּגָּן', '⛰️ בָּהָר', '🌊 בַּיָּם', '🏠 בַּבַּיִת'],
    correct: '🌻 בַּגָּן',
    hint1: 'חַפְּשִׂי אֶת הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'יֵשׁ בַּמָּקוֹם הַזֶּה הַרְבֵּה פְּרָחִים וּמַתְחִיל בְּבֵית וְגִימֶל!',
  },
  {
    sentence: 'הַשֶּׁמֶשׁ זוֹרַחַת בַּשָּׁמַיִם בַּבֹּקֶר.',
    questionHe: 'מָה זוֹרַחַת בַּשָּׁמַיִם?',
    audioHe: 'הַשֶּׁמֶשׁ זוֹרַחַת בַּשָּׁמַיִם בַּבֹּקֶר. מָה זוֹרַחַת בַּשָּׁמַיִם?',
    emoji: '📖',
    subSkill: 'sentence-what',
    options: ['☀️ הַשֶּׁמֶשׁ', '🐟 הַדָּג', '🚂 הָרַכֶּבֶת', '🐶 הַכֶּלֶב'],
    correct: '☀️ הַשֶּׁמֶשׁ',
    hint1: 'הַמִּלָּה הָרִאשׁוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'הִיא צְהֻבָּה וְחַמָּה בַּשָּׁמַיִם בַּבֹּקֶר!',
  },
  {
    sentence: 'אֲנִי אוֹהֶבֶת לִקְרֹא סֵפֶר טוֹב.',
    questionHe: 'מָה אֲנִי אוֹהֶבֶת לִקְרֹא?',
    audioHe: 'אֲנִי אוֹהֶבֶת לִקְרֹא סֵפֶר טוֹב. מָה אֲנִי אוֹהֶבֶת לִקְרֹא?',
    emoji: '🗣️',
    subSkill: 'sentence-what',
    options: ['📖 סֵפֶר טוֹב', '🍏 תַּפּוּחַ', '🐪 גָּמָל', '⭐ כּוֹכָב'],
    correct: '📖 סֵפֶר טוֹב',
    hint1: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת סָמֶךְ!',
    hint2: 'יֵשׁ בּוֹ דַּפִּים וְסִפּוּרִים יָפִים!',
  },
  {
    sentence: 'סַבָּא וְסַבְתָּא בָּאוּ לְבַקֵּר עִם עוּגָה.',
    questionHe: 'מָה הֵבִיאוּ סַבָּא וְסַבְתָּא?',
    audioHe: 'סַבָּא וְסַבְתָּא בָּאוּ לְבַקֵּר עִם עוּגָה. מָה הֵבִיאוּ סַבָּא וְסַבְתָּא?',
    emoji: '✨',
    subSkill: 'sentence-what',
    options: ['🎂 עוּגָה', '⚽ כַּדּוּר', '🎒 תִּיק', '☂️ מִטְרִיָּה'],
    correct: '🎂 עוּגָה',
    hint1: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט מַתְחִילָה בָּאוֹת עַיִן!',
    hint2: 'מַשֶּׁהוּ מָתוֹק שֶׁאוֹפִים בַּתַּנּוּר לְיוֹם הֻלֶּדֶת!',
  },
  {
    sentence: 'הַפַּרְפַּר הַצִּבְעוֹנִי עָף עַל הַוֶּרֶד.',
    questionHe: 'מִי עָף עַל הַוֶּרֶד?',
    audioHe: 'הַפַּרְפַּר הַצִּבְעוֹנִי עָף עַל הַוֶּרֶד. מִי עָף עַל הַוֶּרֶד?',
    emoji: '📖',
    subSkill: 'sentence-who',
    options: ['🦋 הַפַּרְפַּר', '🐢 הַצַּב', '🐘 הַפִּיל', '🐻 הַדֹּב'],
    correct: '🦋 הַפַּרְפַּר',
    hint1: 'הַמִּלָּה הָרִאשׁוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'יֵשׁ לוֹ כְּנָפַיִם צִבְעוֹנִיּוֹת וְהוּא עָף מֵעַל הַפְּרָחִים!',
  },
  {
    sentence: 'אֱלִיאָב וְהוֹדָיָה שָׁרִים שִׁיר שָׂמֵחַ.',
    questionHe: 'מָה עוֹשִׂים אֱלִיאָב וְהוֹדָיָה?',
    audioHe: 'אֱלִיאָב וְהוֹדָיָה שָׁרִים שִׁיר שָׂמֵחַ. מָה עוֹשִׂים אֱלִיאָב וְהוֹדָיָה?',
    emoji: '🗣️',
    subSkill: 'sentence-what',
    options: ['🎵 שָׁרִים שִׁיר', '🏊 שׁוֹחִים בַּיָּם', '🛏️ יְשֵׁנִים', '🚗 נוֹסְעִים'],
    correct: '🎵 שָׁרִים שִׁיר',
    hint1: 'חַפְּשִׂי מִלָּה עִם הָאוֹת שִׁין!',
    hint2: 'הַקְשִׁיבִי לַמּוּזִיקָה — בִּחֲרִי בַּתְּשׁוּבָה עִם הַתָּוִים!',
  },
  {
    sentence: 'הַדָּג הַקָּטָן שׁוֹחֶה בַּמַּיִם הַכְּחֻלִּים.',
    questionHe: 'אֵיפֹה שׁוֹחֶה הַדָּג הַקָּטָן?',
    audioHe: 'הַדָּג הַקָּטָן שׁוֹחֶה בַּמַּיִם הַכְּחֻלִּים. אֵיפֹה שׁוֹחֶה הַדָּג הַקָּטָן?',
    emoji: '📖',
    subSkill: 'sentence-where',
    options: ['💧 בַּמַּיִם', '🌳 עַל הָעֵץ', '⛰️ עַל הָהָר', '☁️ בֶּעָנָן'],
    correct: '💧 בַּמַּיִם',
    hint1: 'חַפְּשִׂי בַּמִּשְׁפָּט מִלָּה עִם הָאוֹת מֵם!',
    hint2: 'הַדָּג שׁוֹחֶה בְּמַשֶּׁהוּ כָּחֹל וְרָטֹב!',
  },
  {
    sentence: 'אֲנַחְנוּ אוֹכְלִים תַּפּוּחַ בִּדְבַשׁ בְּרֹאשׁ הַשָּׁנָה.',
    questionHe: 'מָה אוֹכְלִים בְּרֹאשׁ הַשָּׁנָה?',
    audioHe: 'אֲנַחְנוּ אוֹכְלִים תַּפּוּחַ בִּדְבַשׁ בְּרֹאשׁ הַשָּׁנָה. מָה אוֹכְלִים בְּרֹאשׁ הַשָּׁנָה?',
    emoji: '✨',
    subSkill: 'sentence-what',
    options: ['🍏 תַּפּוּחַ בִּדְבַשׁ', '🥕 גֶּזֶר', '🍌 בָּנָנָה', '🥖 לֶחֶם'],
    correct: '🍏 תַּפּוּחַ בִּדְבַשׁ',
    hint1: 'חַפְּשִׂי פְּרִי מָתוֹק שֶׁמַּתְחִיל בָּאוֹת תָּו!',
    hint2: 'טוֹבְלִים אֶת הַפְּרִי הַזֶּה בְּמַשֶּׁהוּ מָתוֹק שֶׁל דְּבוֹרִים!',
  },
  {
    sentence: 'הַיּוֹנָה הַלְּבָנָה מְבִיאָה עֲלֵה זַיִת.',
    questionHe: 'מָה מְבִיאָה הַיּוֹנָה הַלְּבָנָה?',
    audioHe: 'הַיּוֹנָה הַלְּבָנָה מְבִיאָה עֲלֵה זַיִת. מָה מְבִיאָה הַיּוֹנָה הַלְּבָנָה?',
    emoji: '📖',
    subSkill: 'sentence-what',
    options: ['🫒 עֲלֵה זַיִת', '🍓 תּוּת', '🎈 בָּלוֹן', '⏰ שָׁעוֹן'],
    correct: '🫒 עֲלֵה זַיִת',
    hint1: 'הַמִּלִּים הָאַחֲרוֹנוֹת בַּמִּשְׁפָּט!',
    hint2: 'זֶה עָלֶה יָרֹק מֵעֵץ מְיֻחָד שֶׁל אֶרֶץ יִשְׂרָאֵל!',
  },
  {
    sentence: 'בַּלַּיְלָה נוֹצֵץ כּוֹכָב זָהָב בַּשָּׁמַיִם.',
    questionHe: 'מָה נוֹצֵץ בַּלַּיְלָה בַּשָּׁמַיִם?',
    audioHe: 'בַּלַּיְלָה נוֹצֵץ כּוֹכָב זָהָב בַּשָּׁמַיִם. מָה נוֹצֵץ בַּלַּיְלָה בַּשָּׁמַיִם?',
    emoji: '📖',
    subSkill: 'sentence-what',
    options: ['⭐ כּוֹכָב', '🐴 סוּס', '🪑 כִּסֵּא', '🥄 כַּף'],
    correct: '⭐ כּוֹכָב',
    hint1: 'הַמִּלָּה מַתְחִילָה בָּאוֹת כַּף!',
    hint2: 'רוֹאִים אוֹתוֹ נוֹצֵץ לְמַעְלָה בַּלַּיְלָה!',
  },
  {
    sentence: 'הָאַרְנָב הַלָּבָן אוֹהֵב לֶאֱכֹל גֶּזֶר.',
    questionHe: 'מָה אוֹהֵב הָאַרְנָב לֶאֱכֹל?',
    audioHe: 'הָאַרְנָב הַלָּבָן אוֹהֵב לֶאֱכֹל גֶּזֶר. מָה אוֹהֵב הָאַרְנָב לֶאֱכֹל?',
    emoji: '🗣️',
    subSkill: 'sentence-what',
    options: ['🥕 גֶּזֶר', '📖 סֵפֶר', '🧢 כּוֹבַע', '🚗 אוֹטוֹ'],
    correct: '🥕 גֶּזֶר',
    hint1: 'יֶרֶק כָּתֹם וְטָעִים שֶׁמַּתְחִיל בְּגִימֶל!',
    hint2: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט — חַפְּשִׂי אֶת הַיֶּרֶק הַכָּתֹם!',
  },
  {
    sentence: 'בְּחַג הַסֻּכּוֹת יוֹשְׁבִים בַּסֻּכָּה הַמְּקֻשֶּׁטֶת.',
    questionHe: 'אֵיפֹה יוֹשְׁבִים בְּחַג הַסֻּכּוֹת?',
    audioHe: 'בְּחַג הַסֻּכּוֹת יוֹשְׁבִים בַּסֻּכָּה הַמְּקֻשֶּׁטֶת. אֵיפֹה יוֹשְׁבִים בְּחַג הַסֻּכּוֹת?',
    emoji: '✨',
    subSkill: 'sentence-where',
    options: ['🌿 בַּסֻּכָּה', '🌊 בַּיָּם', '⛰️ בָּהָר', '🚗 בָּאוֹטוֹ'],
    correct: '🌿 בַּסֻּכָּה',
    hint1: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בְּבֵית וְסָמֶךְ!',
    hint2: 'יֵשׁ לָהּ סְכָךְ יָרֹק מֵעֲנָפִים לְמַעְלָה!',
  },
  {
    sentence: 'אַחֲרֵי הַגֶּשֶׁם הוֹפִיעָה קֶשֶׁת בַּשָּׁמַיִם.',
    questionHe: 'מָה הוֹפִיעָה אַחֲרֵי הַגֶּשֶׁם?',
    audioHe: 'אַחֲרֵי הַגֶּשֶׁם הוֹפִיעָה קֶשֶׁת בַּשָּׁמַיִם. מָה הוֹפִיעָה אַחֲרֵי הַגֶּשֶׁם?',
    emoji: '📖',
    subSkill: 'sentence-what',
    options: ['🌈 קֶשֶׁת', '🐪 גָּמָל', '🎒 תִּיק', '🥛 חָלָב'],
    correct: '🌈 קֶשֶׁת',
    hint1: 'יֵשׁ לָהּ שִׁבְעָה צְבָעִים יָפִים בַּשָּׁמַיִם!',
    hint2: 'הַמִּלָּה מַתְחִילָה בָּאוֹת קוֹף!',
  },
  {
    sentence: 'הַצְּבִי רָץ מַהֵר עַל הָהָר.',
    questionHe: 'מִי רָץ מַהֵר עַל הָהָר?',
    audioHe: 'הַצְּבִי רָץ מַהֵר עַל הָהָר. מִי רָץ מַהֵר עַל הָהָר?',
    emoji: '🗣️',
    subSkill: 'sentence-who',
    options: ['🦌 הַצְּבִי', '🐢 הַצַּב', '🐟 הַדָּג', '🥚 הַבֵּיצָה'],
    correct: '🦌 הַצְּבִי',
    hint1: 'הַמִּלָּה הָרִאשׁוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'זוֹ חַיָּה מְהִירָה עִם קַרְנַיִם יָפוֹת (לֹא הַצַּב הָאִטִּי)!',
  },
  {
    sentence: 'יֵשׁ לָנוּ תּוּת אָדֹם וְתָמָר מָתוֹק.',
    questionHe: 'אֵיזֶה צֶבַע יֵשׁ לַתּוּת?',
    audioHe: 'יֵשׁ לָנוּ תּוּת אָדֹם וְתָמָר מָתוֹק. אֵיזֶה צֶבַע יֵשׁ לַתּוּת?',
    emoji: '📖',
    subSkill: 'sentence-what',
    options: ['🔴 אָדֹם', '🔵 כָּחֹל', '⚫ שָׁחֹר', '⚪ לָבָן'],
    correct: '🔴 אָדֹם',
    hint1: 'הַמִּלָּה שֶׁאַחֲרֵי "תּוּת" בַּמִּשְׁפָּט!',
    hint2: 'הַצֶּבַע שֶׁל תּוּת מַתְחִיל בָּאוֹת אָלֶף!',
  },
  {
    sentence: 'הַיַּלְדָּה שָׂמָה תִּיק עַל הַגַּב וְהוֹלֶכֶת לַגַּן.',
    questionHe: 'לְאָן הוֹלֶכֶת הַיַּלְדָּה?',
    audioHe: 'הַיַּלְדָּה שָׂמָה תִּיק עַל הַגַּב וְהוֹלֶכֶת לַגַּן. לְאָן הוֹלֶכֶת הַיַּלְדָּה?',
    emoji: '🗣️',
    subSkill: 'sentence-where',
    options: ['🌻 לַגַּן', '🌊 לַיָּם', '🏰 לָאַרְמוֹן', '☁️ לֶעָנָן'],
    correct: '🌻 לַגַּן',
    hint1: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'מָקוֹם שָׂמֵחַ עִם חֲבֵרִים שֶׁלּוֹמְדִים וּמְשַׂחֲקִים בּוֹ!',
  },
  {
    sentence: 'הַכֶּלֶב הַשָּׂמֵחַ מְשַׂחֵק עִם כַּדּוּר.',
    questionHe: 'עִם מָה מְשַׂחֵק הַכֶּלֶב?',
    audioHe: 'הַכֶּלֶב הַשָּׂמֵחַ מְשַׂחֵק עִם כַּדּוּר. עִם מָה מְשַׂחֵק הַכֶּלֶב?',
    emoji: '📖',
    subSkill: 'sentence-what',
    options: ['⚽ כַּדּוּר', '🕯️ נֵר', '📜 תּוֹרָה', '🥄 כַּף'],
    correct: '⚽ כַּדּוּר',
    hint1: 'הַמִּלָּה הָאַחֲרוֹנָה בַּמִּשְׁפָּט!',
    hint2: 'הוּא עָגֹל וּמִתְגַּלְגֵּל עַל הַדֶּשֶׁא!',
  },
  {
    sentence: 'בַּחֹרֶף יוֹרֵד שֶׁלֶג לָבָן עַל הָהָר.',
    questionHe: 'מָה יוֹרֵד עַל הָהָר בַּחֹרֶף?',
    audioHe: 'בַּחֹרֶף יוֹרֵד שֶׁלֶג לָבָן עַל הָהָר. מָה יוֹרֵד עַל הָהָר בַּחֹרֶף?',
    emoji: '✨',
    subSkill: 'sentence-what',
    options: ['❄️ שֶׁלֶג', '🍌 בָּנָנָה', '🦁 אַרְיֵה', '🎈 בָּלוֹן'],
    correct: '❄️ שֶׁלֶג',
    hint1: 'לָבָן וְקַר מְאוֹד בַּחֹרֶף!',
    hint2: 'חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת שִׁין!',
  },
];

export function generateHebrewQuestion(
  topicId: string,
  subSkill?: string,
  difficulty: QuestionDifficulty = 'standard'
): Question {
  switch (topicId) {
    case 'heb-letters-0':
      return genLetters(subSkill, difficulty);
    case 'heb-phonemic-0':
      return genPhonemic(subSkill, difficulty);
    case 'heb-nikud-a-0':
      return genNikud('a', topicId, subSkill, difficulty);
    case 'heb-nikud-i-e-0':
      return genNikud('ie', topicId, subSkill, difficulty);
    case 'heb-nikud-o-u-0':
      return genNikud('ou', topicId, subSkill, difficulty);
    case 'heb-syllables-0':
      return genWordTiles(subSkill, difficulty);
    case 'heb-words-0':
      return genReadWord(subSkill, difficulty);
    case 'heb-writing-0':
      return genLetterTrace(subSkill, difficulty);
    case 'heb-sentences-1':
      return genSentence1(subSkill, difficulty);
    default:
      return genLetters(subSkill, difficulty);
  }
}

function genLetters(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const modePool =
    difficulty === 'basic'
      ? ['find-letter', 'letter-to-pic', 'find-letter']
      : difficulty === 'challenge'
        ? ['find-letter', 'final-letter', 'final-letter', 'letter-to-pic']
        : ['find-letter', 'final-letter', 'letter-to-pic'];
  const mode = subSkill || pick(modePool);
  const regularLetters = HEBREW_LETTERS.filter((l) => !l.isFinal);

  if (mode === 'final-letter') {
    const finals = HEBREW_LETTERS.filter((l) => l.isFinal);
    const target = pickNonRepeating('heb-final', finals, (x) => x.letter);
    const regularPairChar = FINAL_TO_REGULAR[target.letter];
    const regularPair = HEBREW_LETTERS.find((l) => l.letter === regularPairChar);
    const otherFinals = shuffle(finals.filter((l) => l.letter !== target.letter));

    // Include the matching regular letter + 2 other final letters so final-letter is never a trivial guess!
    const distractorLetters: string[] = [];
    if (regularPair) distractorLetters.push(regularPair.letter);
    for (const f of otherFinals) {
      if (distractorLetters.length < 3) distractorLetters.push(f.letter);
    }

    const maskedWord = maskLastLetter(target.wordNikud);
    return {
      id: uid('hlf'),
      topicId: 'heb-letters-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'letters',
      kind: 'multiple-choice',
      subSkill: 'final-letter',
      difficulty,
      visualEmoji: target.emoji,
      promptHe: `אֵיזוֹ אוֹת הִיא ${target.name}? (בַּסּוֹף שֶׁל "${maskedWord}")`,
      audioHe: `אֵיזוֹ אוֹת הִיא הָאוֹת ${target.nameSpoken}? כְּמוֹ בַּסּוֹף שֶׁל הַמִּלָּה ${target.wordNikud}.`,
      options: shuffle([target.letter, ...distractorLetters]),
      correctAnswer: target.letter,
      hints: [
        `זוֹ אוֹת סוֹפִית שֶׁנִּכְתֶּבֶת רַק בְּסוֹף מִלָּה (בְּצַד שְׂמֹאל שֶׁל "${maskedWord}")!`,
        `הַקְשִׁיבִי לַשֵּׁם "${target.name}" וְחַפְּשִׂי אֶת הַצּוּרָה הַסּוֹפִית שֶׁלָּהּ!`,
      ],
      explanationSteps: [
        `כָּל הַכָּבוֹד! זוֹ הָאוֹת ${target.name}: "${target.letter}".`,
        `הִיא מוֹפִיעָה בַּסּוֹף שֶׁל הַמִּלָּה ${target.wordNikud} ${target.emoji}!`,
      ],
    };
  }

  const letterPool =
    difficulty === 'basic'
      ? regularLetters.filter((l) => BASIC_FAMILIAR_LETTERS.has(l.letter))
      : regularLetters;
  const target = pickNonRepeating(`heb-let-${mode}-${difficulty}`, letterPool, (x) => x.letter);
  const others = pickLetterDistractors(target.letter, regularLetters, difficulty, 3);

  if (mode === 'letter-to-pic') {
    return {
      id: uid('hlp'),
      topicId: 'heb-letters-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'letters',
      kind: 'multiple-choice',
      subSkill: 'letter-to-pic',
      difficulty,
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
        `אִמְרִי בְּקוֹל אֶת שֵׁם כָּל תְּמוּנָה וְהַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן!`,
        `חַפְּשִׂי מִלָּה שֶׁהָאוֹת הָרִאשׁוֹנָה שֶׁלָּהּ בְּצַד יָמִין הִיא "${target.letter}"!`,
      ],
      explanationSteps: [
        `הַמִּלָּה ${target.wordNikud} ${target.emoji} מַתְחִילָה בָּאוֹת ${target.name} (${target.letter})!`,
      ],
    };
  }

  const maskedWord = maskFirstLetter(target.wordNikud);
  return {
    id: uid('hl1'),
    topicId: 'heb-letters-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'letters',
    kind: 'multiple-choice',
    subSkill: 'find-letter',
    difficulty,
    visualEmoji: target.emoji,
    promptHe: `מִצְאִי אֶת הָאוֹת ${target.name}! (בַּתְּחִלָּה שֶׁל "${maskedWord}")`,
    audioHe: `מִצְאִי אֶת הָאוֹת ${target.nameSpoken}, כְּמוֹ הַמִּלָּה ${target.wordNikud}!`,
    options: shuffle([target.letter, ...others.map((o) => o.letter)]),
    correctAnswer: target.letter,
    hints: [
      `הַקְשִׁיבִי לִשְׁם הָאוֹת: ${target.name}, שֶׁמַּתְחִילָה אֶת הַמִּלָּה בַּתְּמוּנָה ${target.emoji}!`,
      `הָאוֹת הַחֲסֵרָה בְּצַד יָמִין שֶׁל "${maskedWord}" הִיא הָאוֹת ${target.name}!`,
    ],
    explanationSteps: [
      `זוֹ הָאוֹת ${target.name}: "${target.letter}" — כְּמוֹ ${target.wordNikud} ${target.emoji}!`,
    ],
  };
}

function pickWordsByDifficulty(
  pool: HebrewWordEntry[],
  difficulty: QuestionDifficulty
): HebrewWordEntry[] {
  if (difficulty === 'basic') {
    const short = pool.filter((w) => stripNikud(w.nikud).length <= 3);
    return short.length >= 6 ? short : pool;
  }
  if (difficulty === 'challenge') {
    const longer = pool.filter((w) => stripNikud(w.nikud).length >= 3);
    return longer.length >= 6 ? longer : pool;
  }
  return pool;
}

function genPhonemic(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const modePool =
    difficulty === 'basic'
      ? ['start-sound', 'start-sound', 'rhyme']
      : difficulty === 'challenge'
        ? ['end-sound', 'end-sound', 'start-sound', 'rhyme']
        : ['start-sound', 'start-sound', 'rhyme', 'end-sound'];
  const mode = subSkill || pick(modePool);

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
      difficulty,
      visualEmoji: r.emoji,
      promptHe: `אֵיזוֹ מִלָּה מִתְחָרֶזֶת עִם "${r.word}"?`,
      audioHe: `מִשְׂחַק חֲרוּזִים! אֵיזוֹ מִלָּה מִתְחָרֶזֶת עִם הַמִּלָּה ${r.word}?`,
      options: shuffle([correctOpt, ...r.distractors]),
      correctAnswer: correctOpt,
      hints: [
        `חֲרוּזִים נִגְמָרִים בְּאוֹתוֹ הַצְּלִיל בַּסּוֹף!`,
        `אִמְרִי בְּקוֹל "${r.word}" וּבִדְקִי אֵיזוֹ תְּשׁוּבָה מִסְתַּיֶּמֶת בְּאוֹתָהּ הַסִּיֹּמֶת!`,
      ],
      explanationSteps: [`כָּל הַכָּבוֹד! ${r.word} ${r.emoji} וְ-${r.rhyme} ${r.rhymeEmoji} הֵם חֲרוּזִים!`],
    };
  }

  if (mode === 'end-sound') {
    // Only words ending with a genuinely pronounced consonant (NO silent matres lectionis א/ה/ו/י/ע)
    const audibleEndingWords = HEBREW_WORD_BANK.filter((w) => {
      const letters = stripNikud(w.nikud);
      const last = letters[letters.length - 1];
      return letters.length >= 2 && letters.length <= 5 && !SILENT_ENDING_LETTERS.has(last);
    });
    const pool = pickWordsByDifficulty(audibleEndingWords, difficulty);
    const target = pickNonRepeating(`heb-endsound-${difficulty}`, pool, (w) => w.plain);
    const letters = stripNikud(target.nikud);
    const lastChar = letters[letters.length - 1];
    const lastDef = HEBREW_LETTERS.find((l) => l.letter === lastChar);
    const isFinalEnd = FINAL_LETTERS_SET.has(lastChar);

    // Keep distractors strictly in the same letter category (final-only for final endings,
    // regular valid-ending consonants for regular endings — never confusingly mixed!)
    const distractorPool = isFinalEnd
      ? HEBREW_LETTERS.filter((l) => l.isFinal)
      : HEBREW_LETTERS.filter(
          (l) => !l.isFinal && !SILENT_ENDING_LETTERS.has(l.letter) && !REGULAR_WITH_FINAL_SET.has(l.letter)
        );
    const otherLetters = pickLetterDistractors(lastChar, distractorPool, difficulty, 3);
    const maskedWord = maskLastLetter(target.nikud);
    return {
      id: uid('hes'),
      topicId: 'heb-phonemic-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'phonemic',
      kind: 'multiple-choice',
      subSkill: 'end-sound',
      difficulty,
      visualEmoji: target.emoji,
      promptHe: `בְּאֵיזוֹ אוֹת מִסְתַּיֶּמֶת הַמִּלָּה בַּתְּמוּנָה? (${maskedWord})`,
      audioHe: `הַקְשִׁיבִי לַצְּלִיל הָאַחֲרוֹן: בְּאֵיזוֹ אוֹת מִסְתַּיֶּמֶת הַמִּלָּה ${target.nikud}?`,
      options: shuffle([lastChar, ...otherLetters.map((o) => o.letter)]),
      correctAnswer: lastChar,
      hints: [
        `אִמְרִי לְאַט אֶת שֵׁם הַתְּמוּנָה ${target.emoji} וְשִׂימִי לֵב לַצְּלִיל הָאַחֲרוֹן!`,
        `חַפְּשִׂי אֶת הָאוֹת הַחֲסֵרָה בְּצַד שְׂמֹאל שֶׁל "${maskedWord}"!`,
      ],
      explanationSteps: [
        `מְצֻיָּן! הַמִּלָּה ${target.nikud} ${target.emoji} מִסְתַּיֶּמֶת בָּאוֹת "${lastChar}"${lastDef ? ` (${lastDef.name})` : ''}!`,
      ],
    };
  }

  const pool = pickWordsByDifficulty(HEBREW_WORD_BANK, difficulty);
  const target = pickNonRepeating(`heb-startsound-${difficulty}`, pool, (w) => w.plain);
  const letters = stripNikud(target.nikud);
  const firstChar = letters[0];
  const firstDef = HEBREW_LETTERS.find((l) => l.letter === firstChar);
  const regular = HEBREW_LETTERS.filter((l) => !l.isFinal);
  const others = pickLetterDistractors(firstChar, regular, difficulty, 3);
  const maskedWord = maskFirstLetter(target.nikud);
  return {
    id: uid('hph'),
    topicId: 'heb-phonemic-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'phonemic',
    kind: 'multiple-choice',
    subSkill: 'start-sound',
    difficulty,
    visualEmoji: target.emoji,
    promptHe: `בְּאֵיזוֹ אוֹת מַתְחִילָה הַמִּלָּה בַּתְּמוּנָה? (${maskedWord})`,
    audioHe: `הַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן: בְּאֵיזוֹ אוֹת מַתְחִילָה הַמִּלָּה ${target.nikud}?`,
    options: shuffle([firstChar, ...others.map((o) => o.letter)]),
    correctAnswer: firstChar,
    hints: [
      `אִמְרִי לְאַט אֶת שֵׁם הַתְּמוּנָה ${target.emoji}... מָה הַצְּלִיל הָרִאשׁוֹן שֶׁשּׁוֹמְעִים?`,
      `חַפְּשִׂי אֶת הָאוֹת הַחֲסֵרָה בְּצַד יָמִין שֶׁל "${maskedWord}"!`,
    ],
    explanationSteps: [
      `הַמִּלָּה ${target.nikud} ${target.emoji} מַתְחִילָה בָּאוֹת "${firstChar}"${firstDef ? ` (${firstDef.name})` : ''}!`,
    ],
  };
}

function pickWordDistractors(
  target: HebrewWordEntry,
  pool: HebrewWordEntry[],
  difficulty: QuestionDifficulty,
  count = 3
): HebrewWordEntry[] {
  const targetLetters = stripNikud(target.nikud);
  const targetFirst = targetLetters[0];
  const seenEmojis = new Set<string>([target.emoji]);
  const seenWords = new Set<string>([target.nikud]);
  const isConflictFruit = (a: HebrewWordEntry, b: HebrewWordEntry) =>
    (a.plain === 'רימון' && b.plain === 'תפוח') || (a.plain === 'תפוח' && b.plain === 'רימון');

  const eligible = pool.filter(
    (w) => w.plain !== target.plain && w.nikud !== target.nikud && w.emoji !== target.emoji && !isConflictFruit(target, w)
  );

  let ordered: HebrewWordEntry[];
  if (difficulty === 'basic') {
    const diffStart = shuffle(eligible.filter((w) => stripNikud(w.nikud)[0] !== targetFirst));
    const sameStart = shuffle(eligible.filter((w) => stripNikud(w.nikud)[0] === targetFirst));
    ordered = [...diffStart, ...sameStart];
  } else if (difficulty === 'challenge') {
    const close = shuffle(
      eligible.filter(
        (w) =>
          stripNikud(w.nikud)[0] === targetFirst ||
          Math.abs(stripNikud(w.nikud).length - targetLetters.length) <= 1
      )
    );
    const rest = shuffle(eligible.filter((w) => !close.includes(w)));
    ordered = [...close, ...rest];
  } else {
    ordered = shuffle(eligible);
  }

  const picked: HebrewWordEntry[] = [];
  for (const cand of ordered) {
    if (seenEmojis.has(cand.emoji) || seenWords.has(cand.nikud)) continue;
    seenEmojis.add(cand.emoji);
    seenWords.add(cand.nikud);
    picked.push(cand);
    if (picked.length >= count) break;
  }
  return picked;
}

function genNikud(
  group: 'a' | 'ie' | 'ou',
  topicId: string,
  subSkill?: string,
  difficulty: QuestionDifficulty = 'standard'
): Question {
  const sylSkill = `nikud-${group}-syllable`;
  const wordSkill = `nikud-${group}-word`;
  const soundSkill = `nikud-${group}-sound`;

  let mode: 'syllable' | 'word' | 'sound';
  if (subSkill === sylSkill || subSkill === 'syllable') {
    mode = 'syllable';
  } else if (subSkill === wordSkill || subSkill === 'word') {
    mode = 'word';
  } else if (subSkill === soundSkill || subSkill === 'sound') {
    mode = 'sound';
  } else {
    mode = pick(
      difficulty === 'basic'
        ? ['word', 'syllable', 'sound']
        : difficulty === 'challenge'
          ? ['syllable', 'word', 'sound', 'syllable']
          : ['word', 'syllable', 'sound']
    );
  }

  if (mode === 'syllable') {
    const list = NIKUD_SYLLABLES[group];
    const target = pickNonRepeating(`heb-syl-${group}-${difficulty}`, list, (s) => s.syl);
    const allSyls = [...NIKUD_SYLLABLES.a, ...NIKUD_SYLLABLES.ie, ...NIKUD_SYLLABLES.ou];
    const targetBaseLetter = stripNikud(target.syl)[0];
    const otherPool =
      difficulty === 'challenge'
        ? [
            ...shuffle(allSyls.filter((s) => s.syl !== target.syl && stripNikud(s.syl)[0] === targetBaseLetter)),
            ...shuffle(allSyls.filter((s) => s.syl !== target.syl && stripNikud(s.syl)[0] !== targetBaseLetter)),
          ]
        : difficulty === 'basic'
          ? shuffle(allSyls.filter((s) => s.syl !== target.syl && stripNikud(s.syl)[0] !== targetBaseLetter))
          : shuffle(allSyls.filter((s) => s.syl !== target.syl));
    const others: NikudSyllableDef[] = [];
    const seenSyls = new Set<string>([target.syl]);
    for (const s of otherPool) {
      if (seenSyls.has(s.syl)) continue;
      seenSyls.add(s.syl);
      others.push(s);
      if (others.length >= 3) break;
    }
    return {
      id: uid('hnk'),
      topicId,
      subject: 'hebrew',
      grade: 0,
      strand: 'nikud',
      kind: 'multiple-choice',
      subSkill: sylSkill,
      difficulty,
      visualEmoji: target.emoji,
      promptHe: `הִסְתַּכְּלִי בַּתְּמוּנָה וְהַקְשִׁיבִי! אֵיזוֹ הֲבָרָה מַתְחִילָה אֶת הַמִּלָּה?`,
      audioHe: `אֵיזֶה צְלִיל פּוֹתֵחַ אֶת הַמִּלָּה ${target.word}? הַקְשִׁיבִי לַהֲבָרָה הָרִאשׁוֹנָה!`,
      options: shuffle([target.syl, ...others.map((o) => o.syl)]),
      correctAnswer: target.syl,
      hints: [
        `הַקְשִׁיבִי לַצְּלִיל הָרִאשׁוֹן שֶׁל הַתְּמוּנָה ${target.emoji}!`,
        `בִּדְקִי אֵיזוֹ אוֹת וְאֵיזֶה נִקּוּד יוֹצְרִים אֶת הַצְּלִיל בִּתְחִלַּת הַמִּלָּה!`,
      ],
      explanationSteps: [
        `הַמִּלָּה ${target.word} ${target.emoji} מַתְחִילָה בַּהֲבָרָה "${target.syl}" (${target.sound})!`,
      ],
    };
  }

  if (mode === 'sound') {
    const list = NIKUD_SYLLABLES[group];
    const target = pickNonRepeating(`heb-sylsound-${group}-${difficulty}`, list, (s) => s.syl);
    const allSyls = [...NIKUD_SYLLABLES.a, ...NIKUD_SYLLABLES.ie, ...NIKUD_SYLLABLES.ou];
    const seenEmojis = new Set<string>([target.emoji]);
    const others: NikudSyllableDef[] = [];
    for (const s of shuffle(allSyls)) {
      if (s.syl === target.syl || seenEmojis.has(s.emoji)) continue;
      if (difficulty === 'basic' && stripNikud(s.syl)[0] === stripNikud(target.syl)[0]) continue;
      seenEmojis.add(s.emoji);
      others.push(s);
      if (others.length >= 3) break;
    }
    return {
      id: uid('hns'),
      topicId,
      subject: 'hebrew',
      grade: 0,
      strand: 'nikud',
      kind: 'multiple-choice',
      subSkill: soundSkill,
      difficulty,
      stimulus: target.syl,
      stimulusDir: 'rtl',
      promptHe: `אֵיזוֹ תְּמוּנָה מַתְחִילָה בַּהֲבָרָה הַזּוֹ?`,
      audioHe: `הַקְשִׁיבִי לַהֲבָרָה ${target.spokenSyl}! אֵיזוֹ תְּמוּנָה מַתְחִילָה בַּצְּלִיל ${target.spokenSyl}?`,
      options: shuffle([target.emoji, ...others.map((o) => o.emoji)]),
      correctAnswer: target.emoji,
      hints: [
        `קִרְאִי בְּקוֹל אֶת הַהֲבָרָה "${target.syl}" (${target.sound})!`,
        `אִמְרִי אֶת שֵׁם כָּל תְּמוּנָה וּבִדְקִי אֵיזוֹ מַתְחִילָה בַּצְּלִיל הַזֶּה!`,
      ],
      explanationSteps: [
        `כָּל הַכָּבוֹד! הַמִּלָּה ${target.word} ${target.emoji} מַתְחִילָה בַּהֲבָרָה "${target.syl}" (${target.sound})!`,
      ],
    };
  }

  const groupWords = HEBREW_WORD_BANK.filter((w) => w.vowelGroup === group);
  const pool = pickWordsByDifficulty(groupWords.length ? groupWords : HEBREW_WORD_BANK, difficulty);
  const target = pickNonRepeating(`heb-nk-${group}-${difficulty}`, pool, (w) => w.plain);
  const others = pickWordDistractors(target, HEBREW_WORD_BANK, difficulty, 3);
  const targetLetters = stripNikud(target.nikud);
  const clueWithoutAnswer = target.spokenHint.split(':')[0].trim();
  return {
    id: uid('hnw'),
    topicId,
    subject: 'hebrew',
    grade: 0,
    strand: 'nikud',
    kind: 'multiple-choice',
    subSkill: wordSkill,
    difficulty,
    stimulus: target.nikud,
    stimulusDir: 'rtl',
    promptHe: `קִרְאִי אֶת הַמִּלָּה וּבִחֲרִי אֶת הַתְּמוּנָה הַמַּתְאִימָה!`,
    audioHe: `קִרְאִי אֶת הַמִּלָּה שֶׁעַל הַמָּסָךְ וּבִחֲרִי אֶת הַתְּמוּנָה הַמַּתְאִימָה!`,
    // Emoji-only options so the child genuinely decodes the nikud word instead of matching identical text!
    options: shuffle([target.emoji, ...others.map((o) => o.emoji)]),
    correctAnswer: target.emoji,
    hints: [
      `הַמִּלָּה מַתְחִילָה בָּאוֹת "${targetLetters[0]}" וּמִסְתַּיֶּמֶת בָּאוֹת "${targetLetters[targetLetters.length - 1]}".`,
      clueWithoutAnswer ? `רֶמֶז קָטָן: ${clueWithoutAnswer}!` : `קִרְאִי אֶת הַהֲבָרוֹת לְאַט וּבִחֲרִי אֶת הַתְּמוּנָה הַמַּתְאִימָה!`,
    ],
    explanationSteps: [
      `הַמִּלָּה הִיא ${target.nikud} ${target.emoji}!`,
      target.spokenHint,
    ],
  };
}

function genWordTiles(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  let pool: HebrewWordEntry[];
  let resolvedSubSkill: string;

  if (subSkill === 'tiles-short' || (!subSkill && difficulty === 'basic')) {
    pool = HEBREW_WORD_BANK.filter((w) => w.tiles.length <= 2);
    resolvedSubSkill = 'tiles-short';
  } else if (subSkill === 'tiles-long' || (!subSkill && difficulty === 'challenge')) {
    pool = HEBREW_WORD_BANK.filter((w) => w.tiles.length >= 3);
    resolvedSubSkill = 'tiles-long';
  } else if (subSkill === 'tiles-medium') {
    pool = HEBREW_WORD_BANK.filter((w) => w.tiles.length === 3);
    resolvedSubSkill = 'tiles-medium';
  } else {
    const mode = pick(['tiles-short', 'tiles-medium', 'tiles-long'] as const);
    pool =
      mode === 'tiles-short'
        ? HEBREW_WORD_BANK.filter((w) => w.tiles.length === 2)
        : mode === 'tiles-medium'
          ? HEBREW_WORD_BANK.filter((w) => w.tiles.length === 3)
          : HEBREW_WORD_BANK.filter((w) => w.tiles.length >= 3);
    resolvedSubSkill = mode;
  }

  const target = pickNonRepeating(`heb-tiles-${resolvedSubSkill}`, pool.length ? pool : HEBREW_WORD_BANK, (w) => w.plain);
  const correctJoined = target.tiles.join('');
  const clueWithoutAnswer = target.spokenHint.split(':')[0].trim();
  const shuffledTiles = derangedShuffle(target.tiles);

  return {
    id: uid('hwt'),
    topicId: 'heb-syllables-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'reading',
    kind: 'word-tiles',
    subSkill: resolvedSubSkill,
    difficulty,
    tileJoin: '',
    visualEmoji: target.emoji,
    // Do NOT print target.nikud in promptHe — rely on picture + audio so the child truly builds the word!
    promptHe: `הִסְתַּכְּלִי בַּתְּמוּנָה וְהַקְשִׁיבִי! חַבְּרִי אֶת הַהֲבָרוֹת וּבְנִי אֶת הַמִּלָּה!`,
    audioHe: `בּוֹאִי נִבְנֶה יַחַד אֶת הַמִּלָּה ${target.nikud}! לַחֲצִי עַל הַהֲבָרוֹת לְפִי הַסֵּדֶר.`,
    tiles: shuffledTiles,
    correctAnswer: correctJoined,
    acceptedAnswers: [target.nikud, target.plain],
    hints: [
      `הַהֲבָרָה הָרִאשׁוֹנָה מִיָּמִין הִיא "${target.tiles[0]}"!`,
      clueWithoutAnswer ? `חַבְּרִי אֶת הַהֲבָרוֹת לְפִי הַסֵּדֶר — ${clueWithoutAnswer}!` : 'סַדְּרִי אֶת הַלְּבֵנִים מִיָּמִין לִשְׂמֹאל!',
    ],
    explanationSteps: [
      `מְצֻיָּן! כְּשֶׁמְּחַבְּרִים: ${target.tiles.join(' + ')} = ${target.nikud} ${target.emoji}!`,
    ],
  };
}

function genReadWord(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const pool = pickWordsByDifficulty(HEBREW_WORD_BANK, difficulty);
  const target = pickNonRepeating(`heb-read-${difficulty}`, pool, (w) => w.plain);
  const others = pickWordDistractors(target, HEBREW_WORD_BANK, difficulty, 3);
  const picToWord =
    subSkill === 'pic-to-word' ? true : subSkill === 'word-to-pic' ? false : Math.random() > 0.5;
  const targetLetters = stripNikud(target.nikud);
  const clueWithoutAnswer = target.spokenHint.split(':')[0].trim();

  if (picToWord) {
    return {
      id: uid('hrw1'),
      topicId: 'heb-words-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'reading',
      kind: 'multiple-choice',
      subSkill: 'pic-to-word',
      difficulty,
      visualEmoji: target.emoji,
      // Never print target.nikud in promptHe — picture + audio only!
      promptHe: `אֵיזוֹ מִלָּה מַתְאִימָה לַתְּמוּנָה?`,
      audioHe: `הִסְתַּכְּלִי בַּתְּמוּנָה! אֵיפֹה כְּתוּבָה הַמִּלָּה ${target.nikud}?`,
      options: shuffle([target.nikud, ...others.map((o) => o.nikud)]),
      correctAnswer: target.nikud,
      hints: [
        `חַפְּשִׂי מִלָּה שֶׁמַּתְחִילָה בָּאוֹת "${targetLetters[0]}"!`,
        `בַּמִּלָּה הַזּוֹ יֵשׁ ${targetLetters.length} אוֹתִיּוֹת וְהִיא מִסְתַּיֶּמֶת בָּאוֹת "${targetLetters[targetLetters.length - 1]}".`,
      ],
      explanationSteps: [`כָּאן כְּתוּבָה הַמִּלָּה ${target.nikud} ${target.emoji}! ${target.spokenHint}`],
    };
  }

  return {
    id: uid('hrw2'),
    topicId: 'heb-words-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'reading',
    kind: 'multiple-choice',
    subSkill: 'word-to-pic',
    difficulty,
    stimulus: target.nikud,
    stimulusDir: 'rtl',
    promptHe: `אֵיזוֹ תְּמוּנָה מַתְאִימָה לַמִּלָּה הַזּוֹ?`,
    audioHe: `נַסִּי לִקְרֹא אֶת הַמִּלָּה שֶׁעַל הַמָּסָךְ וּבִחֲרִי אֶת הַתְּמוּנָה הַמַּתְאִימָה!`,
    options: shuffle([target.emoji, ...others.map((o) => o.emoji)]),
    correctAnswer: target.emoji,
    hints: [
      `הַמִּלָּה מַתְחִילָה בָּאוֹת "${targetLetters[0]}" וְיֵשׁ בָּהּ ${targetLetters.length} אוֹתִיּוֹת!`,
      clueWithoutAnswer ? `רֶמֶז: ${clueWithoutAnswer}!` : 'נַסִּי לִקְרֹא אֶת הַהֲבָרוֹת לְאַט לְאַט!',
    ],
    explanationSteps: [`הַמִּלָּה ${target.nikud} הִיא ${target.emoji}!`],
  };
}

function genLetterTrace(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  let mode: 'trace-letter' | 'trace-final-letter' | 'trace-word';
  if (subSkill === 'trace-word') {
    mode = 'trace-word';
  } else if (subSkill === 'trace-final-letter') {
    mode = 'trace-final-letter';
  } else if (subSkill === 'trace-letter') {
    mode = 'trace-letter';
  } else if (difficulty === 'basic') {
    mode = Math.random() < 0.25 ? 'trace-word' : 'trace-letter';
  } else if (difficulty === 'challenge') {
    const r = Math.random();
    mode = r < 0.45 ? 'trace-word' : r < 0.8 ? 'trace-final-letter' : 'trace-letter';
  } else {
    const r = Math.random();
    mode = r < 0.35 ? 'trace-word' : r < 0.55 ? 'trace-final-letter' : 'trace-letter';
  }

  if (mode === 'trace-word') {
    const wordPool =
      difficulty === 'basic'
        ? TRACING_SPECIAL_WORDS.filter((w) => stripNikud(w.text).length <= 3)
        : difficulty === 'challenge'
          ? TRACING_SPECIAL_WORDS.filter((w) => stripNikud(w.text).length >= 3)
          : TRACING_SPECIAL_WORDS;
    const w = pickNonRepeating(`heb-trace-word-${difficulty}`, wordPool.length ? wordPool : TRACING_SPECIAL_WORDS, (x) => x.text);
    return {
      id: uid('htrw'),
      topicId: 'heb-writing-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'writing',
      kind: 'letter-trace',
      subSkill: 'trace-word',
      difficulty,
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

  if (mode === 'trace-final-letter') {
    const finals = HEBREW_LETTERS.filter((x) => x.isFinal);
    const l = pickNonRepeating('heb-trace-final', finals, (x) => x.letter);
    return {
      id: uid('htrf'),
      topicId: 'heb-writing-0',
      subject: 'hebrew',
      grade: 0,
      strand: 'writing',
      kind: 'letter-trace',
      subSkill: 'trace-final-letter',
      difficulty,
      visualEmoji: l.emoji,
      promptHe: `בּוֹאִי נִכְתֹּב אֶת הָאוֹת הַסּוֹפִית ${l.name} (${l.letter}) — כְּמוֹ בַּסּוֹף שֶׁל ${l.wordNikud}!`,
      audioHe: `בּוֹאִי נִכְתֹּב אֶת הָאוֹת ${l.nameSpoken}, כְּמוֹ בַּסּוֹף שֶׁל הַמִּלָּה ${l.wordNikud}! עִבְרִי עַל הָאוֹת עִם הָאֶצְבַּע אוֹ הָעַכְבָּר.`,
      traceTarget: {
        text: l.letter,
        letterName: l.nameSpoken,
        emoji: l.emoji,
        wordExample: `${l.name} — כְּמוֹ ${l.wordNikud}`,
      },
      correctAnswer: l.letter,
      hints: [
        'הַתְחִילִי מֵהַנְּקֻדָּה הַיְּרֻקָּה לְמַעְלָה וְעִקְבִי אַחֲרֵי הַחֵץ!',
        `זוֹ הָאוֹת ${l.name} כְּמוֹ בַּסּוֹף שֶׁל ${l.wordNikud} ${l.emoji}!`,
      ],
      explanationSteps: [`אַלּוּפָה! כָּתַבְתְּ יָפֶה מְאוֹד אֶת הָאוֹת ${l.name} (${l.letter}) ${l.emoji}!`],
    };
  }

  const regularPool =
    difficulty === 'basic'
      ? HEBREW_LETTERS.filter((x) => !x.isFinal && BASIC_FAMILIAR_LETTERS.has(x.letter))
      : HEBREW_LETTERS.filter((x) => !x.isFinal);
  const l = pickNonRepeating(`heb-trace-letter-${difficulty}`, regularPool, (x) => x.letter);
  return {
    id: uid('htrl'),
    topicId: 'heb-writing-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'writing',
    kind: 'letter-trace',
    subSkill: 'trace-letter',
    difficulty,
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
      'הַתְחִילִי מֵהַנְּקֻדָּה הַיְּרֻקָּה לְמַעְלָה וְעִקְבִי אַחֲרֵי הַחֵץ!',
      `זוֹ הָאוֹת ${l.name} כְּמוֹ ${l.wordNikud} ${l.emoji}!`,
    ],
    explanationSteps: [`אַלּוּפָה! כָּתַבְתְּ יָפֶה מְאוֹד אֶת הָאוֹת ${l.name} (${l.letter}) ${l.emoji}!`],
  };
}

function genSentence1(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  let pool = SENTENCES_GRADE1;
  if (subSkill === 'sentence-what' || subSkill === 'sentence-where' || subSkill === 'sentence-who') {
    const bySub = pool.filter((s) => s.subSkill === subSkill);
    if (bySub.length > 0) pool = bySub;
  }
  if (difficulty === 'basic') {
    const shorter = pool.filter((s) => s.sentence.split(/\s+/).length <= 5);
    if (shorter.length >= 2) pool = shorter;
  } else if (difficulty === 'challenge') {
    const longer = pool.filter((s) => s.sentence.split(/\s+/).length >= 6);
    if (longer.length >= 2) pool = longer;
  }

  const s = pickNonRepeating(`heb-sent1-${subSkill || difficulty}`, pool, (x) => x.sentence);
  return {
    id: uid('hs1'),
    topicId: 'heb-sentences-1',
    subject: 'hebrew',
    grade: 1,
    strand: 'reading',
    kind: 'multiple-choice',
    subSkill: s.subSkill,
    difficulty,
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
  const difficulty: QuestionDifficulty =
    estLevel < 0.35 ? 'basic' : estLevel >= 0.7 ? 'challenge' : 'standard';
  if (strand === 'letters') return { ...genLetters(undefined, difficulty), grade, strand };
  if (strand === 'phonemic') return { ...genPhonemic(undefined, difficulty), grade, strand };
  if (strand === 'nikud') {
    const topicId = estLevel >= 0.6 ? 'heb-nikud-o-u-0' : estLevel >= 0.3 ? 'heb-nikud-i-e-0' : 'heb-nikud-a-0';
    return { ...generateHebrewQuestion(topicId, undefined, difficulty), grade, strand };
  }
  if (strand === 'reading') {
    const topicId = estLevel >= 0.75 ? 'heb-sentences-1' : estLevel >= 0.35 ? 'heb-words-0' : 'heb-syllables-0';
    return { ...generateHebrewQuestion(topicId, undefined, difficulty), grade, strand };
  }
  return { ...genReadWord(undefined, difficulty), grade, strand };
}
