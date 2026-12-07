import type { GradeLevel, Question } from '../types';
import { pickNonRepeating } from '../utils/antiRepeat';
import {
  EXTRA_ENGLISH_VOCAB,
  EXTRA_READING_SETS,
  EXTRA_SENTENCE_TILES,
  EXTRA_SPEAKING_PROMPTS,
  generateCustomVocabQuestion,
  generateDynamicEnglishGrammar,
} from './englishExpansion';

export { generateCustomVocabQuestion };

let eqSeq = 1;
const uid = (p: string) => `${p}_${Date.now().toString(36)}_${eqSeq++}`;

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

interface VocabEntry {
  en: string;
  he: string;
  sentence: string;
  grade: GradeLevel;
  category: string;
}

const BASE_ENGLISH_VOCAB_LIST: VocabEntry[] = [
  // Grade 3–4
  { en: 'family', he: 'משפחה', sentence: 'My family eats together on Shabbat.', grade: 4, category: 'משפחה' },
  { en: 'candle', he: 'נר', sentence: 'Mom lights the Shabbat candles.', grade: 4, category: 'שבת' },
  { en: 'table', he: 'שולחן', sentence: 'The challah is on the table.', grade: 4, category: 'בית' },
  { en: 'book', he: 'ספר', sentence: 'I read an interesting book.', grade: 4, category: 'בית ספר' },
  { en: 'teacher', he: 'מורה', sentence: 'Our teacher helps us learn.', grade: 4, category: 'בית ספר' },
  { en: 'notebook', he: 'מחברת', sentence: 'Write the new words in your notebook.', grade: 4, category: 'בית ספר' },
  { en: 'apple', he: 'תפוח', sentence: 'We eat apples and honey on Rosh Hashanah.', grade: 4, category: 'אוכל' },
  { en: 'honey', he: 'דבש', sentence: 'Honey is sweet and golden.', grade: 4, category: 'אוכל' },
  { en: 'morning', he: 'בוקר', sentence: 'Good morning! Time for school.', grade: 4, category: 'זמן' },
  { en: 'friend', he: 'חבר / חברה', sentence: 'A good friend is always kind.', grade: 4, category: 'ערכים' },
  { en: 'garden', he: 'גינה', sentence: 'There are colorful flowers in the garden.', grade: 4, category: 'טבע' },
  { en: 'window', he: 'חלון', sentence: 'Open the window to feel the fresh air.', grade: 4, category: 'בית' },
  { en: 'kitchen', he: 'מטבח', sentence: 'Dad is baking challah in the kitchen.', grade: 4, category: 'בית' },
  { en: 'rabbit', he: 'ארנב', sentence: 'The white rabbit jumps in the grass.', grade: 4, category: 'חיות' },
  { en: 'butterfly', he: 'פרפר', sentence: 'A blue butterfly sits on the flower.', grade: 4, category: 'טבע' },
  // Grade 5
  { en: 'weather', he: 'מזג אוויר', sentence: 'The weather in spring is warm and sunny.', grade: 5, category: 'טבע' },
  { en: 'season', he: 'עונה', sentence: 'Spring is my favorite season.', grade: 5, category: 'טבע' },
  { en: 'breakfast', he: 'ארוחת בוקר', sentence: 'I eat a healthy breakfast every morning.', grade: 5, category: 'שגרה' },
  { en: 'library', he: 'ספרייה', sentence: 'We borrow books from the library.', grade: 5, category: 'מקומות' },
  { en: 'mountain', he: 'הר', sentence: 'Mount Hermon is a tall mountain with snow in winter.', grade: 5, category: 'ארץ ישראל' },
  { en: 'bridge', he: 'גשר', sentence: 'We walked across the wooden bridge.', grade: 5, category: 'טיול' },
  { en: 'neighbor', he: 'שכן / שכנה', sentence: 'We brought cake to our new neighbor.', grade: 5, category: 'ערכים' },
  { en: 'umbrella', he: 'מטרייה', sentence: 'Take an umbrella because it is rainy today.', grade: 5, category: 'מזג אוויר' },
  { en: 'holiday', he: 'חג', sentence: 'Sukkot is a joyful holiday.', grade: 5, category: 'חגים' },
  { en: 'present', he: 'מתנה', sentence: 'We wrapped a nice present for Grandma.', grade: 5, category: 'משפחה' },
  { en: 'quiet', he: 'שקט', sentence: 'The park is very quiet early in the morning.', grade: 5, category: 'תארים' },
  { en: 'helpful', he: 'עוזר / מועיל', sentence: 'Thank you for being so helpful!', grade: 5, category: 'ערכים' },
  // Grade 6 (Band I)
  { en: 'important', he: 'חשוב', sentence: 'Respecting our parents is very important.', grade: 6, category: 'Band I' },
  { en: 'remember', he: 'לזכור', sentence: 'Please remember to bring water for the hike.', grade: 6, category: 'Band I' },
  { en: 'decide', he: 'להחליט', sentence: 'We need to decide which trail to walk.', grade: 6, category: 'Band I' },
  { en: 'together', he: 'ביחד', sentence: 'Our class works together on the project.', grade: 6, category: 'Band I' },
  { en: 'careful', he: 'זהיר', sentence: 'Be careful when you cross the street.', grade: 6, category: 'Band I' },
  { en: 'discover', he: 'לגלות', sentence: 'Scientists discover amazing facts about space.', grade: 6, category: 'מדע' },
  { en: 'community', he: 'קהילה', sentence: 'Everyone in the community helped pack food.', grade: 6, category: 'קהילה' },
  { en: 'different', he: 'שונה', sentence: 'Every tree in the forest looks different.', grade: 6, category: 'Band I' },
  { en: 'journey', he: 'מסע', sentence: 'Our journey to Jerusalem was unforgettable.', grade: 6, category: 'ארץ ישראל' },
  { en: 'protect', he: 'להגן / לשמור', sentence: 'We must protect nature and keep it clean.', grade: 6, category: 'טבע' },
  { en: 'grateful', he: 'אסיר תודה', sentence: 'We feel grateful for our wonderful home.', grade: 6, category: 'ערכים' },
  { en: 'ancient', he: 'עתיק', sentence: 'We saw ancient stones in the Old City.', grade: 6, category: 'ארץ ישראל' },
  // Grade 7 (Band II Enrichment)
  { en: 'courageous', he: 'אמיץ', sentence: 'It was courageous to speak in front of everyone.', grade: 7, category: 'Band II' },
  { en: 'generous', he: 'נדיב', sentence: 'The generous family donated books to the school.', grade: 7, category: 'ערכים' },
  { en: 'enormous', he: 'עצום / ענקי', sentence: 'An enormous cedar tree stood on the hill.', grade: 7, category: 'Band II' },
  { en: 'curious', he: 'סקרן', sentence: 'Curious learners always ask great questions.', grade: 7, category: 'Band II' },
  { en: 'environment', he: 'סביבה', sentence: 'Recycling helps keep the environment clean.', grade: 7, category: 'מדע' },
  { en: 'responsible', he: 'אחראי', sentence: 'She is very responsible with her duties.', grade: 7, category: 'ערכים' },
  { en: 'improve', he: 'לשפר / להשתפר', sentence: 'Daily practice helps us improve quickly.', grade: 7, category: 'Band II' },
  { en: 'solution', he: 'פתרון', sentence: 'Together they found a clever solution.', grade: 7, category: 'Band II' },
];

export const ENGLISH_VOCAB_LIST: VocabEntry[] = (() => {
  const seen = new Set<string>();
  const out: VocabEntry[] = [];
  for (const item of [...BASE_ENGLISH_VOCAB_LIST, ...EXTRA_ENGLISH_VOCAB]) {
    const key = item.en.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
})();

interface StaticQ {
  promptHe: string;
  stimulus?: string;
  audioText?: string;
  options: string[];
  correct: string;
  hints: [string, string];
  steps: string[];
  subSkill?: string;
}

const PHONICS_3: StaticQ[] = [
  {
    promptHe: 'הקשיבו ובחרו איזו מילה מתחילה בצליל "שׁ" (sh):',
    audioText: 'ship',
    options: ['ship', 'chip', 'tip', 'dip'],
    correct: 'ship',
    hints: ['הצירוף sh נשמע כמו האות שׁ בעברית.', 'ch נשמע כמו צ׳ (chip).'],
    steps: ['sh יוצר את הצליל שׁ — לכן ship (ספינה) היא המילה הנכונה.'],
  },
  {
    promptHe: 'איזו מילה מתחילה בצליל "צ׳" (ch)?',
    audioText: 'chair',
    options: ['chair', 'share', 'fair', 'pear'],
    correct: 'chair',
    hints: ['הצירוף ch יוצר את הצליל צ׳.', 'chair פירושו כיסא.'],
    steps: ['המילה chair מתחילה ב-ch (צ׳).'],
  },
  {
    promptHe: 'הוסיפו את ה-e הקסומה (Magic E) למילה "cap" (כובע מצחייה) — מה מקבלים?',
    stimulus: 'cap + e → ?',
    audioText: 'cape',
    options: ['cape', 'cup', 'clap', 'camp'],
    correct: 'cape',
    hints: ['Magic E באה בסוף המילה ומשנה את צליל ה-a הקצר ל-a ארוך (אֵיי).', 'cap → cape.'],
    steps: ['כשמוסיפים e בסוף cap מקבלים cape (גלימה), והאות a נשמעת כמו שמה באלף-בית!'],
  },
  {
    promptHe: 'איזו מילה מתחילה בצליל "פֿ" (ph)?',
    audioText: 'photo',
    options: ['photo', 'potato', 'pilot', 'park'],
    correct: 'photo',
    hints: ['הצירוף ph נשמע בדיוק כמו האות f (פֿ).', 'photo = תמונה.'],
    steps: ['במילה photo הצירוף ph נשמע כמו פֿ!'],
  },
  {
    promptHe: 'הקשיבו ובחרו את המילה שמתחרזת עם "light" (אור):',
    audioText: 'light',
    options: ['bright', 'book', 'leaf', 'lamp'],
    correct: 'bright',
    hints: ['חפשו מילה שמסתיימת באותו צליל -ight!', 'light — bright (בהיר/מאיר).'],
    steps: ['light ו-bright מסתיימות שתיהן ב-ight ולכן מתחרזות!'],
  },
  {
    promptHe: 'איזו מילה כוללת את הצירוף th?',
    audioText: 'thank you',
    options: ['thank', 'tank', 'bank', 'sand'],
    correct: 'thank',
    hints: ['חפשו את שתי האותיות t ו-h צמודות זו לזו.', 'thank you = תודה רבה.'],
    steps: ['המילה thank מתחילה בצירוף th!'],
  },
];

const GRAMMAR_BANK: Record<string, StaticQ[]> = {
  'eng-be-pronouns-4': [
    {
      promptHe: 'השלימו את הפועל המתאים (am / is / are):',
      stimulus: 'She ___ a kind sister.',
      audioText: 'She is a kind sister.',
      options: ['am', 'is', 'are', 'be'],
      correct: 'is',
      hints: ['בדקו אם She היא יחידה או רבים.', 'עם He / She / It משתמשים בצורת היחיד של To Be!'],
      steps: ['לפי כלל To Be: He / She / It → is. לכן: She is a kind sister.'],
    },
    {
      promptHe: 'השלימו את המשפט:',
      stimulus: 'We ___ ready for Shabbat!',
      audioText: 'We are ready for Shabbat!',
      options: ['am', 'is', 'are', 'was'],
      correct: 'are',
      hints: ['We (אנחנו) הוא גוף רבים בהווה.', 'איזו צורה של To Be שייכת לגופי רבים (We / You / They)?'],
      steps: ['We → are. המשפט המלא: We are ready for Shabbat!'],
    },
    {
      promptHe: 'השלימו את המשפט:',
      stimulus: 'I ___ happy to learn English.',
      audioText: 'I am happy to learn English.',
      options: ['am', 'is', 'are', 'has'],
      correct: 'am',
      hints: ['ל-I יש פועל To Be מיוחד שמופיע רק איתו!', 'לא is ולא are — בחרו את הצורה הייחודית לגוף ראשון יחיד.'],
      steps: ['עם I משתמשים תמיד ב-am: I am happy to learn English.'],
    },
    {
      promptHe: 'בחרו a או an לפני שם העצם:',
      stimulus: 'Hodaya eats ___ orange after lunch.',
      audioText: 'Hodaya eats an orange after lunch.',
      options: ['a', 'an', 'are', 'is'],
      correct: 'an',
      hints: ['בדקו את האות הראשונה של orange — האם זו תנועה (a, e, i, o, u)?', 'לפני צליל תנועה (o) מוסיפים n קטנה כדי שהקריאה תזרום!'],
      steps: ['המילה orange מתחילה בצליל תנועה (o), ולכן משתמשים ב-an: an orange.'],
    },
    {
      promptHe: 'איזה כינוי גוף מחליף את "The boys" (הבנים)?',
      stimulus: 'The boys are playing. → ___ are playing.',
      audioText: 'They are playing.',
      options: ['He', 'She', 'We', 'They'],
      correct: 'They',
      hints: ['מדובר ביותר מילד אחד (רבים), ואנחנו מדברים עליהם (לא עלינו).', 'בחרו את כינוי הגוף שפירושו "הם / הן".'],
      steps: ['The boys הם ברבים → מחליפים ב-They.'],
    },
  ],
  'eng-have-can-4': [
    {
      promptHe: 'בחרו have או has:',
      stimulus: 'Eliav ___ a new blue telescope.',
      audioText: 'Eliav has a new blue telescope.',
      options: ['have', 'has', 'is', 'are'],
      correct: 'has',
      hints: ['אליאב הוא He (יחיד).', 'איזו צורה של הפועל "יש ל-" מסתיימת ב-s ומתאימה ל-He / She / It?'],
      steps: ['Eliav = He → has. לכן: Eliav has a new blue telescope.'],
    },
    {
      promptHe: 'השלימו There is או There are:',
      stimulus: '___ seven candles on the table.',
      audioText: 'There are seven candles on the table.',
      options: ['There is', 'There are', 'It is', 'They has'],
      correct: 'There are',
      hints: ['בדקו אם מדובר בנר אחד (יחיד) או שבעה נרות (רבים).', 'seven candles = רבים! איזו צורה של "יש" מתאימה לרבים?'],
      steps: ['מכיוון שיש שבעה נרות (רבים), משתמשים ב-There are.'],
    },
    {
      promptHe: 'מהי צורת הרבים הנכונה של המילה "box" (קופסה)?',
      stimulus: 'one box → two ___',
      audioText: 'two boxes',
      options: ['boxs', 'boxes', 'boxies', 'box'],
      correct: 'boxes',
      hints: ['מילים שנגמרות ב-x, s, sh, ch מקבלות סיומת מיוחדת ברבים!', 'הוסיפו es בסוף המילה box.'],
      steps: ['מכיוון ש-box מסתיימת ב-x, מוסיפים es ומקבלים boxes.'],
    },
    {
      promptHe: 'מהי צורת הרבים יוצאת הדופן של "child" (ילד)?',
      stimulus: 'one child → many ___',
      audioText: 'many children',
      options: ['childs', 'childes', 'children', 'childrens'],
      correct: 'children',
      hints: ['זו מילה יוצאת דופן מפורסמת באנגלית — לא מוסיפים לה s!', 'צורת הרבים שלה מסתיימת ב-ren (בלי s בסוף!).'],
      steps: ['child (יחיד) → children (רבים).'],
    },
    {
      promptHe: 'השלימו את המשפט עם can:',
      stimulus: 'Birds can ___ high in the sky.',
      audioText: 'Birds can fly high in the sky.',
      options: ['fly', 'flies', 'flying', 'to fly'],
      correct: 'fly',
      hints: ['אחרי can הפועל תמיד נשאר בצורתו הפשוטה והנקייה (V1)!', 'בחרו את הצורה הנקייה בלי s, בלי ing ובלי to.'],
      steps: ['אחרי can כותבים פועל בסיסי: Birds can fly.'],
    },
  ],
  'eng-pres-simple-5': [
    {
      promptHe: 'השלימו ב-Present Simple (הווה פשוט):',
      stimulus: 'Every Friday, Mom ___ two fresh challot.',
      audioText: 'Every Friday, Mom bakes two fresh challot.',
      options: ['bake', 'bakes', 'baking', 'is bake'],
      correct: 'bakes',
      hints: ['Every Friday מציין הרגל קבוע (Present Simple).', 'Mom = She → בחיוב מוסיפים s לפועל!'],
      steps: ['עם She מוסיפים s לפועל בהווה פשוט: Mom bakes.'],
    },
    {
      promptHe: 'השלימו את משפט השלילה ב-Present Simple:',
      stimulus: 'Dan ___ like rainy days.',
      audioText: "Dan doesn't like rainy days.",
      options: ["don't", "doesn't", "isn't", "aren't"],
      correct: "doesn't",
      hints: ['Dan = He. איזו מילת שלילה של Present Simple מתאימה ליחיד?', 'בחרו במילת השלילה שיש בה es (ליחיד), לא של רבים!'],
      steps: ["בשלילה של He/She/It משתמשים ב-doesn't + פועל בסיסי: Dan doesn't like."],
    },
    {
      promptHe: 'בחרו את השאלה הנכונה ב-Present Simple:',
      stimulus: '___ your sister play the piano?',
      audioText: 'Does your sister play the piano?',
      options: ['Do', 'Does', 'Is', 'Are'],
      correct: 'Does',
      hints: ['your sister = She, ויש כאן פועל ראשי (play).', 'איזו מילת עזר של Present Simple מתאימה ל-He / She / It?'],
      steps: ['your sister = She, והפועל הוא play → Does your sister play...?'],
    },
    {
      promptHe: 'השלימו את המשפט:',
      stimulus: 'We always ___ our grandparents on Shabbat.',
      audioText: 'We always visit our grandparents on Shabbat.',
      options: ['visit', 'visits', 'visiting', 'visited'],
      correct: 'visit',
      hints: ['הגוף הוא We (אנחנו) — האם מוסיפים s?', 'רק ל-He/She/It מוסיפים s; ל-We הפועל נשאר בצורת הבסיס (V1)!'],
      steps: ['עם I/You/We/They בהווה פשוט הפועל נשאר בצורת הבסיס: We always visit.'],
    },
    {
      promptHe: 'השלימו נכון (שימו לב לכלל ה-y!):',
      stimulus: 'Noa ___ English every afternoon.',
      audioText: 'Noa studies English every afternoon.',
      options: ['study', 'studys', 'studies', 'studying'],
      correct: 'studies',
      hints: ['Noa = She. הפועל study נגמר בעיצור + y.', 'הופכים y ל-ies!'],
      steps: ['בפועל שמסתיים בעיצור + y עם He/She/It: study → studies.'],
    },
  ],
  'eng-pres-prog-5': [
    {
      promptHe: 'השלימו ב-Present Progressive (מה קורה ממש עכשיו!):',
      stimulus: 'Listen! The children ___ a Shabbat song right now.',
      audioText: 'Listen! The children are singing a Shabbat song right now.',
      options: ['sing', 'sings', 'are singing', 'is singing'],
      correct: 'are singing',
      hints: ['Listen! ו-right now מסמנים פעולה שמתרחשת כרגע (Present Progressive).', 'The children = רבים → בחרו פועל עזר לרבים + V-ing!'],
      steps: ['The children (רבים) + are + singing → are singing.'],
    },
    {
      promptHe: 'השלימו את המשפט (שימו לב לאיות ה-ing!):',
      stimulus: 'Eliav is ___ a letter to his cousin right now.',
      audioText: 'Eliav is writing a letter to his cousin right now.',
      options: ['writeing', 'writing', 'writting', 'writes'],
      correct: 'writing',
      hints: ['הפועל write מסתיים ב-e שותקת.', 'משמיטים את ה-e לפני שמוסיפים ing (ובלי להכפיל את ה-t)!'],
      steps: ['write → מורידים e ומוסיפים ing → writing.'],
    },
    {
      promptHe: 'בחרו את מילת היחס הנכונה:',
      stimulus: 'The cat is sleeping ___ the warm chair.',
      audioText: 'The cat is sleeping under the warm chair.',
      options: ['under', 'between', 'into', 'from'],
      correct: 'under',
      hints: ['חשבו איפה חתול אוהב להתחבא ולישון ליד כיסא — "מתחת ל-".', 'המילה שפירושה "מתחת" מתחילה באות u!'],
      steps: ['under פירושו מתחת ל-: The cat is sleeping under the chair.'],
    },
    {
      promptHe: 'השלימו:',
      stimulus: 'Look! I ___ a tall tower with blocks.',
      audioText: 'Look! I am building a tall tower with blocks.',
      options: ['am building', 'is building', 'build', 'builds'],
      correct: 'am building',
      hints: ['Look! מציין פעולה שמתרחשת ברגע זה.', 'עם I משתמשים בצורת To Be של גוף ראשון + V-ing.'],
      steps: ['I + am + building = I am building.'],
    },
  ],
  'eng-past-simple-6': [
    {
      promptHe: 'השלימו ב-Past Simple (פועל יוצא דופן!):',
      stimulus: 'Yesterday, our family ___ to Jerusalem.',
      audioText: 'Yesterday, our family went to Jerusalem.',
      options: ['go', 'goed', 'went', 'going'],
      correct: 'went',
      hints: ['Yesterday (אתמול) מציין זמן עבר (Past Simple).', 'הפועל go הוא יוצא דופן בעבר — מהי צורת ה-V2 שלו?'],
      steps: ['צורת העבר של go היא went: Yesterday, our family went to Jerusalem.'],
    },
    {
      promptHe: 'השלימו את משפט השלילה בעבר (זהירות ממלכודת!):',
      stimulus: 'We ___ the movie last night because we studied.',
      audioText: "We didn't watch the movie last night because we studied.",
      options: ["didn't watched", "didn't watch", "don't watched", "wasn't watch"],
      correct: "didn't watch",
      hints: ['last night מציין עבר → שלילה עם didn׳t.', 'אחרי didn׳t הפועל חוזר מיד לצורת הבסיס (V1, בלי ed)!'],
      steps: ["בשלילה בעבר: didn't + V1 → didn't watch."],
    },
    {
      promptHe: 'השלימו את השאלה בעבר:',
      stimulus: '___ you see the rainbow after the rain?',
      audioText: 'Did you see the rainbow after the rain?',
      options: ['Do', 'Did', 'Was', 'Were'],
      correct: 'Did',
      hints: ['יש במשפט פועל ראשי (see) ומדובר בעבר.', 'איזו מילת עזר של זמן עבר פותחת שאלה כשיש פועל ראשי?'],
      steps: ['שאלה בעבר פשוט: Did + גוף + V1 → Did you see...?'],
    },
    {
      promptHe: 'מהי צורת העבר של הפועל "eat" (לאכול)?',
      stimulus: 'For breakfast, Hodaya ___ a banana and yogurt.',
      audioText: 'For breakfast, Hodaya ate a banana and yogurt.',
      options: ['eated', 'eat', 'ate', 'eaten'],
      correct: 'ate',
      hints: ['eat הוא פועל יוצא דופן (לא מוסיפים ed).', 'צורת ה-V2 הקצרה שלו מורכבת מ-3 אותיות בלבד ומתחילה ב-a!'],
      steps: ['צורת העבר (V2) של eat היא ate!'],
    },
    {
      promptHe: 'השלימו ב-Past Simple (פועל רגיל עם y):',
      stimulus: 'Last week, the class ___ a box of books to the library.',
      audioText: 'Last week, the class carried a box of books to the library.',
      options: ['carryed', 'carried', 'carries', 'carrying'],
      correct: 'carried',
      hints: ['הפועל carry מסתיים בעיצור + y.', 'הופכים את ה-y ל-ied!'],
      steps: ['carry → carried (משנים y ל-i ומוסיפים ed).'],
    },
  ],
  'eng-future-comp-6': [
    {
      promptHe: 'השלימו בזמן עתיד (Future):',
      stimulus: 'Tomorrow, our school ___ plant trees for Tu BiShvat.',
      audioText: 'Tomorrow, our school will plant trees for Tu BiShvat.',
      options: ['will plant', 'will plants', 'will planted', 'planted'],
      correct: 'will plant',
      hints: ['Tomorrow (מחר) מסמן עתיד.', 'אחרי will הפועל תמיד בצורתו הפשוטה (V1)!'],
      steps: ['עתיד עם will: will + V1 → will plant.'],
    },
    {
      promptHe: 'השלימו השוואת תארים (Comparative):',
      stimulus: 'Mount Hermon is ___ than Mount Carmel.',
      audioText: 'Mount Hermon is higher than Mount Carmel.',
      options: ['high', 'higher', 'highest', 'more high'],
      correct: 'higher',
      hints: ['המילה than ("מ...") משווה בין שני דברים.', 'לתואר קצר כמו high מוסיפים er!'],
      steps: ['השוואה בין שניים בתואר קצר: high + er + than → higher than.'],
    },
    {
      promptHe: 'השלימו את הצורה היוצאת דופן של "good":',
      stimulus: 'Practice makes your English even ___!',
      audioText: 'Practice makes your English even better!',
      options: ['gooder', 'more good', 'better', 'best'],
      correct: 'better',
      hints: ['good הוא תואר יוצא דופן — לא אומרים gooder ולא more good!', 'כאן משווים ("טוב יותר"), לא "הכי טוב" (the best) — בחרו את צורת ה-Comparative!'],
      steps: ['צורת היותר של good היא better!'],
    },
    {
      promptHe: 'בחרו את מילת השאלה המתאימה:',
      stimulus: '___ does the bus to Safed leave? — At 8:00 AM.',
      audioText: 'When does the bus to Safed leave? At eight A.M.',
      options: ['Who', 'Where', 'When', 'Why'],
      correct: 'When',
      hints: ['התשובה היא שעה ("At 8:00 AM"), כלומר זמן.', 'איזו מילת שאלה פירושה "מתי"?'],
      steps: ['When = מתי (שואלים על זמן).'],
    },
  ],
  'eng-tenses-7': [
    {
      promptHe: 'אתגר כיתה ז׳ — בחרו את ה-Modal המתאים:',
      stimulus: 'It is very hot in the desert. You ___ carry plenty of water.',
      audioText: 'It is very hot in the desert. You must carry plenty of water.',
      options: ['must', "mustn't", 'was', 'did'],
      correct: 'must',
      hints: ['מדובר בכלל בטיחות חשוב מאוד במדבר ("חייבים").', 'בחרו ב-Modal חיובי שמביע חובה והכרח!'],
      steps: ['must מביע חובה והכרח, ואחריו מופיע פועל בסיסי (carry).'],
    },
    {
      promptHe: 'אתגר כיתה ז׳ — שילוב Past Progressive ו-Past Simple:',
      stimulus: 'While we ___ in the forest, we saw a deer!',
      audioText: 'While we were walking in the forest, we saw a deer!',
      options: ['walked', 'were walking', 'are walking', 'walk'],
      correct: 'were walking',
      hints: ['המילה While ("בזמן ש...") מתארת פעולה ממושכת בעבר.', 'עם We בעבר ממושך משתמשים בפועל עזר לרבים בעבר + V-ing!'],
      steps: ['פעולה ממושכת בעבר: We + were + walking → While we were walking...'],
    },
    {
      promptHe: 'בחרו את הזמן הנכון לפי מילת הזמן:',
      stimulus: 'Right now she is reading, but usually she ___ outside.',
      audioText: 'Right now she is reading, but usually she plays outside.',
      options: ['is playing', 'plays', 'played', 'play'],
      correct: 'plays',
      hints: ['המילה usually ("בדרך כלל") מסמנת Present Simple!', 'עם She מוסיפים s לפועל.'],
      steps: ['usually → Present Simple, ועם She → plays.'],
    },
  ],
};

interface ReadingPassageSet {
  grade: GradeLevel;
  topicId: string;
  title: string;
  paragraphs: string[];
  questions: {
    promptHe: string;
    options: string[];
    correct: string;
    hints: [string, string];
    steps: string[];
  }[];
}

const READING_SETS: ReadingPassageSet[] = [
  {
    grade: 4,
    topicId: 'eng-reading-4',
    title: 'Friday Afternoon at Home',
    paragraphs: [
      'It is Friday afternoon. Everyone in the Levi family is busy and happy. Mom is baking two sweet challot in the kitchen. The house smells wonderful!',
      'Daniel sets the white tablecloth on the big table. His little sister, Tamar, puts fresh yellow flowers in a vase. Before sunset, the family lights the Shabbat candles and says "Shabbat Shalom!"',
    ],
    questions: [
      {
        promptHe: 'מה אמא אופה במטבח?',
        options: ['שתי חלות מתוקות', 'עוגת שוקולד', 'מרק ירקות', 'פיצה'],
        correct: 'שתי חלות מתוקות',
        hints: ['חפשו בפסקה הראשונה את המילה "baking".', 'Mom is baking two sweet challot.'],
        steps: ['בפסקה הראשונה כתוב: "Mom is baking two sweet challot in the kitchen."'],
      },
      {
        promptHe: 'איזה צבע פרחים תמר שמה באגרטל?',
        options: ['צהוב (yellow)', 'אדום (red)', 'כחול (blue)', 'סגול (purple)'],
        correct: 'צהוב (yellow)',
        hints: ['חפשו את השם Tamar בפסקה השנייה.', 'puts fresh yellow flowers in a vase.'],
        steps: ['בפסקה השנייה כתוב שתמר שמה "fresh yellow flowers" — פרחים צהובים!'],
      },
    ],
  },
  {
    grade: 4,
    topicId: 'eng-reading-4',
    title: 'A Sunny Day in the Park',
    paragraphs: [
      'On Sunday afternoon, Maya and her brother Noam go to the park near their house. The sky is blue and the sun is shining.',
      'Noam rides his green bicycle, and Maya draws pictures of two brown squirrels climbing a tall tree. At five o’clock, they walk home together for dinner.',
    ],
    questions: [
      {
        promptHe: 'באיזה יום בשבוע מאיה ונעם הולכים לפארק?',
        options: ['יום ראשון (Sunday)', 'יום שני (Monday)', 'יום שישי (Friday)', 'יום רביעי (Wednesday)'],
        correct: 'יום ראשון (Sunday)',
        hints: ['הסתכלו ממש במילים הראשונות של הסיפור!', 'On Sunday afternoon...'],
        steps: ['הסיפור נפתח במילים "On Sunday afternoon" — יום ראשון אחר הצהריים.'],
      },
      {
        promptHe: 'מה מאיה מציירת בפארק?',
        options: ['שני סנאים חומים על עץ', 'אופניים ירוקים', 'ספינה בים', 'בית גדול'],
        correct: 'שני סנאים חומים על עץ',
        hints: ['חפשו את הפועל "draws" (מציירת) בפסקה השנייה.', 'two brown squirrels climbing a tall tree.'],
        steps: ['כתוב: "Maya draws pictures of two brown squirrels climbing a tall tree."'],
      },
    ],
  },
  {
    grade: 5,
    topicId: 'eng-reading-5',
    title: 'Planting Trees for Tu BiShvat',
    paragraphs: [
      'Every winter, students across Israel celebrate Tu BiShvat, the birthday of the trees. Last Tuesday, the fifth-grade class traveled by bus to a green hill near Jerusalem.',
      'A friendly guide showed the students how to dig small holes and plant young olive trees. Before leaving, each student watered their tree and promised to take care of nature. "One small tree today becomes shade for generations," the guide smiled.',
    ],
    questions: [
      {
        promptHe: 'איזה סוג עצים שתלו התלמידים?',
        options: ['עצי זית צעירים (olive trees)', 'עצי תפוז', 'עצי דקל', 'עצי תפוח'],
        correct: 'עצי זית צעירים (olive trees)',
        hints: ['חפשו בפסקה השנייה את הפועל "plant" (לשתול).', 'plant young olive trees.'],
        steps: ['בפסקה השנייה מופיע: "how to dig small holes and plant young olive trees."'],
      },
      {
        promptHe: 'איך הגיעה כיתה ה׳ אל הגבעה ליד ירושלים?',
        options: ['באוטובוס (by bus)', 'ברכבת', 'ברגל', 'באופניים'],
        correct: 'באוטובוס (by bus)',
        hints: ['בדקו בסוף הפסקה הראשונה אחרי המילה "traveled".', 'traveled by bus.'],
        steps: ['כתוב בפסקה הראשונה: "the fifth-grade class traveled by bus".'],
      },
    ],
  },
  {
    grade: 6,
    topicId: 'eng-reading-6',
    title: 'The Chessed Library Project',
    paragraphs: [
      'Sixth-grade students at Or HaTorah School noticed that younger children in their neighborhood needed more afternoon activities. Together, they decided to start a "Chessed Library" in the community center.',
      'First, they collected over 300 gently used books in Hebrew and English. Then, every Wednesday afternoon, the older students sat with first and second graders, reading stories aloud and helping them sound out difficult words. Both the younger kids and the sixth graders discovered that helping others brings true joy.',
    ],
    questions: [
      {
        promptHe: 'מדוע הקימו תלמידי כיתה ו׳ את "ספריית החסד"?',
        options: [
          'כי הם הבחינו שילדים צעירים בשכונה זקוקים ליותר פעילויות אחר הצהריים',
          'כי הם רצו למכור ספרים ולהרוויח כסף',
          'כי הספרייה בבית הספר נסגרה',
          'כי זו הייתה משימה לחופש הגדול בלבד',
        ],
        correct: 'כי הם הבחינו שילדים צעירים בשכונה זקוקים ליותר פעילויות אחר הצהריים',
        hints: ['קראו את המשפט הראשון של הפסקה הראשונה.', 'noticed that younger children needed more afternoon activities.'],
        steps: ['במשפט הפתיחה: "noticed that younger children in their neighborhood needed more afternoon activities."'],
      },
      {
        promptHe: 'מה למדו תלמידי כיתה ו׳ מהפרויקט?',
        options: [
          'שעזרה לאחרים מביאה שמחה אמיתית',
          'שעדיף לקרוא לבד בשקט',
          'שקשה מאוד לאסוף ספרים',
          'שילדים קטנים לא אוהבים סיפורים',
        ],
        correct: 'שעזרה לאחרים מביאה שמחה אמיתית',
        hints: ['חפשו במשפט האחרון של הקטע את הפועל "discovered" (גילו).', 'helping others brings true joy.'],
        steps: ['במשפט הסיום: "helping others brings true joy" — עזרה לזולת מביאה שמחה אמיתית!'],
      },
    ],
  },
  {
    grade: 7,
    topicId: 'eng-reading-7',
    title: 'How Bees Protect Our World',
    paragraphs: [
      'Although honeybees are tiny insects, they play an enormous role in our environment. As bees fly from flower to flower collecting nectar to make honey, they transfer pollen that helps fruits, vegetables, and wildflowers grow.',
      'Scientists warn that bees face challenges when natural meadows disappear. Fortunately, even kids can help! Planting native flowers like lavender and rosemary on balconies or in school gardens provides safe, nutritious food for these hard-working creatures.',
    ],
    questions: [
      {
        promptHe: 'לפי הקטע, מדוע דבורים חשובות כל כך לסביבה?',
        options: [
          'הן מעבירות אבקה בין פרחים ועוזרות לפירות, ירקות ופרחי בר לצמוח',
          'הן מרחיקות ציפורים מגינות',
          'הן מייצרות מים נקיים לצמחים',
          'הן גורמות לגשם לרדת בחורף',
        ],
        correct: 'הן מעבירות אבקה בין פרחים ועוזרות לפירות, ירקות ופרחי בר לצמוח',
        hints: ['חפשו בפסקה הראשונה את המילים "transfer pollen".', 'helps fruits, vegetables, and wildflowers grow.'],
        steps: ['בפסקה הראשונה מוסבר שהעברת האבקה (pollen) מסייעת לצמיחת פירות, ירקות ופרחי בר.'],
      },
      {
        promptHe: 'כיצד יכולים ילדים לעזור לדבורים לפי הפסקה השנייה?',
        options: [
          'לשתול צמחי תבלין ופרחים מקומיים כמו לבנדר ורוזמרין במרפסת או בגינה',
          'לגדל כוורות בתוך הכיתה',
          'להשאיר סוכר ליד החלון בחורף',
          'לא להשקות פרחים בקיץ',
        ],
        correct: 'לשתול צמחי תבלין ופרחים מקומיים כמו לבנדר ורוזמרין במרפסת או בגינה',
        hints: ['חפשו את המילים "even kids can help!" בפסקה השנייה.', 'Planting native flowers like lavender and rosemary...'],
        steps: ['בפסקה השנייה: שתילת לבנדר ורוזמרין מספקת לדבורים מזון בטוח ומזין.'],
      },
    ],
  },
];

const SENTENCE_TILES_BANK: { grade: GradeLevel; words: string[]; he: string; tip: string }[] = [
  { grade: 4, words: ['I', 'love', 'my', 'family.'], he: 'אני אוהב/ת את המשפחה שלי.', tip: 'מתחילים ב-I, אחר כך הפועל love.' },
  { grade: 4, words: ['The', 'sky', 'is', 'blue.'], he: 'השמיים כחולים.', tip: 'נושא (The sky) + is + תואר (blue).' },
  { grade: 4, words: ['She', 'has', 'a', 'red', 'book.'], he: 'יש לה ספר אדום.', tip: 'באנגלית התואר (red) בא לפני שם העצם (book)!' },
  { grade: 5, words: ['We', 'eat', 'fresh', 'challah', 'on', 'Shabbat.'], he: 'אנחנו אוכלים חלה טרייה בשבת.', tip: 'נושא → פועל → תואר+שם עצם → זמן.' },
  { grade: 5, words: ['Does', 'he', 'play', 'football', 'every', 'day?'], he: 'האם הוא משחק כדורגל כל יום?', tip: 'שאלה ב-Present Simple מתחילה ב-Does!' },
  { grade: 6, words: ['Yesterday', 'we', 'visited', 'the', 'Old', 'City.'], he: 'אתמול ביקרנו בעיר העתיקה.', tip: 'Yesterday → we → visited (עבר) → the Old City.' },
  { grade: 6, words: ['Tomorrow', 'I', 'will', 'help', 'my', 'neighbor.'], he: 'מחר אעזור לשכן שלי.', tip: 'Tomorrow → I will help → my neighbor.' },
];

const SPEAKING_PROMPTS: { grade: GradeLevel; phrase: string; he: string }[] = [
  { grade: 4, phrase: 'Good morning', he: 'בוקר טוב' },
  { grade: 4, phrase: 'I love my family', he: 'אני אוהב/ת את המשפחה שלי' },
  { grade: 4, phrase: 'The sun is bright', he: 'השמש בהירה' },
  { grade: 5, phrase: 'Today is a wonderful day', he: 'היום הוא יום נפלא' },
  { grade: 5, phrase: 'We like reading books together', he: 'אנחנו אוהבים לקרוא ספרים ביחד' },
  { grade: 6, phrase: 'Jerusalem is a beautiful city', he: 'ירושלים היא עיר יפהפייה' },
  { grade: 6, phrase: 'I am ready to learn new things', he: 'אני מוכן/ה ללמוד דברים חדשים' },
];

export function generateEnglishQuestion(topicId: string, preferredGrade?: GradeLevel): Question {
  if (topicId === 'eng-phonics-3') {
    const q = pickNonRepeating('eng-phonics-3', PHONICS_3, (x) => x.stimulus || x.promptHe);
    return {
      id: uid('ep3'),
      topicId,
      subject: 'english',
      grade: 3,
      strand: 'vocabulary',
      kind: 'multiple-choice',
      promptHe: q.promptHe,
      stimulus: q.stimulus,
      stimulusDir: 'ltr',
      audioText: q.audioText,
      options: shuffle(q.options),
      correctAnswer: q.correct,
      hints: q.hints,
      explanationSteps: q.steps,
    };
  }

  if (topicId.startsWith('eng-vocab-')) {
    const grade = Number(topicId.split('-').pop()) as GradeLevel;
    const pool = ENGLISH_VOCAB_LIST.filter((v) => v.grade === grade);
    const target = pickNonRepeating(topicId, pool.length ? pool : ENGLISH_VOCAB_LIST, (v) => v.en);
    const seenEn = new Set<string>([target.en.toLowerCase()]);
    const seenHe = new Set<string>([target.he.trim()]);
    const others: VocabEntry[] = [];
    for (const v of shuffle(ENGLISH_VOCAB_LIST)) {
      if (seenEn.has(v.en.toLowerCase()) || seenHe.has(v.he.trim())) continue;
      seenEn.add(v.en.toLowerCase());
      seenHe.add(v.he.trim());
      others.push(v);
      if (others.length >= 3) break;
    }
    const mode = pick(['en-to-he', 'he-to-en', 'context']);

    if (mode === 'en-to-he') {
      return {
        id: uid('ev1'),
        topicId,
        subject: 'english',
        grade,
        strand: 'vocabulary',
        kind: 'multiple-choice',
        promptHe: 'מה הפירוש של המילה הבאה באנגלית? (אפשר גם להקשיב לה!)',
        stimulus: target.en,
        stimulusDir: 'ltr',
        audioText: target.en,
        options: shuffle([target.he, ...others.map((o) => o.he)]),
        correctAnswer: target.he,
        hints: [
          `המילה שייכת לנושא: ${target.category}.`,
          `הנה המילה בתוך משפט: "${target.sentence}"`,
        ],
        explanationSteps: [
          `המילה "${target.en}" פירושה "${target.he}".`,
          `דוגמה במשפט: ${target.sentence}`,
        ],
      };
    }

    if (mode === 'he-to-en') {
      return {
        id: uid('ev2'),
        topicId,
        subject: 'english',
        grade,
        strand: 'vocabulary',
        kind: 'multiple-choice',
        promptHe: `איזו מילה באנגלית פירושה "${target.he}"?`,
        audioText: target.en,
        options: shuffle([target.en, ...others.map((o) => o.en)]),
        correctAnswer: target.en,
        hints: [
          `המילה מתחילה באות "${target.en[0].toUpperCase()}".`,
          `במילה יש ${target.en.length} אותיות והיא שייכת לנושא: ${target.category}.`,
        ],
        explanationSteps: [
          `"${target.he}" באנגלית היא "${target.en}".`,
          `למשל: ${target.sentence}`,
        ],
      };
    }

    // Context fill-in-blank
    const regex = new RegExp(`\\b${target.en}s?\\b`, 'i');
    const blanked = target.sentence.replace(regex, '_____');
    return {
      id: uid('ev3'),
      topicId,
      subject: 'english',
      grade,
      strand: 'vocabulary',
      kind: 'multiple-choice',
      promptHe: 'השלימו את המילה המתאימה לפי הקשר המשפט:',
      stimulus: blanked.includes('_____') ? blanked : `_____ (${target.he})`,
      stimulusDir: 'ltr',
      audioText: target.sentence,
      options: shuffle([target.en, ...others.map((o) => o.en)]),
      correctAnswer: target.en,
      hints: [
        `חפשו מילה שמתאימה למשמעות: "${target.he}".`,
        `אפשר להקשיב למשפט — ההקראה תעשה השהיה קצרה במקום המילה החסרה!`,
      ],
      explanationSteps: [
        `המילה המתאימה היא "${target.en}" (${target.he}).`,
        `המשפט המלא: ${target.sentence}`,
      ],
    };
  }

  if (GRAMMAR_BANK[topicId]) {
    // 65% procedural dynamic sentences (500+ combinations!) + 35% curated static bank with anti-repeat
    if (Math.random() < 0.65) {
      const dyn = generateDynamicEnglishGrammar(topicId);
      if (dyn) return dyn;
    }
    const grade = Number(topicId.split('-').pop()) as GradeLevel;
    const item = pickNonRepeating(topicId, GRAMMAR_BANK[topicId], (x) => x.stimulus || x.promptHe);
    return {
      id: uid('egr'),
      topicId,
      subject: 'english',
      grade,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: item.promptHe,
      stimulus: item.stimulus,
      stimulusDir: 'ltr',
      audioText: item.audioText,
      options: shuffle(item.options),
      correctAnswer: item.correct,
      hints: item.hints,
      explanationSteps: item.steps,
    };
  }

  if (topicId.startsWith('eng-reading-')) {
    const grade = Number(topicId.split('-').pop()) as GradeLevel;
    const allSets = [...READING_SETS, ...EXTRA_READING_SETS];
    const matchingSets = allSets.filter((s) => s.topicId === topicId);
    const pool = matchingSets.length ? matchingSets : allSets;
    const flatQuestions = pool.flatMap((set) => set.questions.map((q) => ({ set, q })));
    const chosen = pickNonRepeating(topicId, flatQuestions, (x) => `${x.set.title}::${x.q.promptHe}`);
    return {
      id: uid('erd'),
      topicId,
      subject: 'english',
      grade,
      strand: 'reading',
      kind: 'multiple-choice',
      promptHe: chosen.q.promptHe,
      passage: { title: chosen.set.title, paragraphs: chosen.set.paragraphs },
      audioText: `${chosen.set.title}. ${chosen.set.paragraphs.join(' ')}`,
      options: shuffle(chosen.q.options),
      correctAnswer: chosen.q.correct,
      hints: chosen.q.hints,
      explanationSteps: chosen.q.steps,
    };
  }

  if (topicId === 'eng-listening-4') {
    const targetGrade = preferredGrade || 5;
    const pool = ENGLISH_VOCAB_LIST.filter((v) => Math.abs(v.grade - targetGrade) <= 1);
    const target = pickNonRepeating('eng-listening-4', pool.length ? pool : ENGLISH_VOCAB_LIST, (v) => v.en);
    const seenEn = new Set<string>([target.en.toLowerCase()]);
    const seenHe = new Set<string>([target.he.trim()]);
    const others: VocabEntry[] = [];
    for (const v of shuffle(ENGLISH_VOCAB_LIST)) {
      if (seenEn.has(v.en.toLowerCase()) || seenHe.has(v.he.trim())) continue;
      seenEn.add(v.en.toLowerCase());
      seenHe.add(v.he.trim());
      others.push(v);
      if (others.length >= 3) break;
    }
    return {
      id: uid('els'),
      topicId,
      subject: 'english',
      grade: target.grade,
      strand: 'skills',
      kind: 'listening-mc',
      promptHe: 'הקשיבו היטב למילה ולמשפט באנגלית — מה פירוש המילה ששמעתם?',
      audioText: `${target.en}. ${target.sentence}`,
      options: shuffle([`${target.he} (${target.en})`, ...others.map((o) => `${o.he} (${o.en})`)]),
      correctAnswer: `${target.he} (${target.en})`,
      hints: [
        'לחצו על כפתור הצב 🐢 כדי לשמוע לאט וברור!',
        `המילה מתחילה באות ${target.en[0].toUpperCase()} וקשורה ל${target.category}.`,
      ],
      explanationSteps: [
        `המילה שהושמעה היא "${target.en}" (${target.he}).`,
        `המשפט המלא: ${target.sentence}`,
      ],
    };
  }

  if (topicId === 'eng-spelling-4') {
    const mode = pick(['tiles', 'spell']);
    if (mode === 'tiles') {
      const targetGrade = preferredGrade || 5;
      const allTiles = [...SENTENCE_TILES_BANK, ...EXTRA_SENTENCE_TILES];
      const pool = allTiles.filter((s) => Math.abs(s.grade - targetGrade) <= 1);
      const item = pickNonRepeating('eng-tiles', pool.length ? pool : allTiles, (s) => s.words.join(' '));
      const correctSentence = item.words.join(' ');
      return {
        id: uid('esp'),
        topicId,
        subject: 'english',
        grade: item.grade,
        strand: 'skills',
        kind: 'word-tiles',
        promptHe: `סדרו את המילים למשפט תקין באנגלית: "${item.he}"`,
        audioText: correctSentence,
        tiles: shuffle(item.words),
        correctAnswer: correctSentence,
        hints: [
          item.tip,
          `המילה הראשונה במשפט היא "${item.words[0]}".`,
        ],
        explanationSteps: [
          `המשפט הנכון באנגלית הוא:`,
          `${correctSentence}`,
        ],
      };
    }
    const targetGrade = preferredGrade || 5;
    const pool = ENGLISH_VOCAB_LIST.filter((v) => v.grade <= targetGrade + 1 && v.en.length <= 9);
    const item = pickNonRepeating('eng-spell', pool.length ? pool : ENGLISH_VOCAB_LIST, (v) => v.en);
    const showLen = item.en.length <= 3 ? 1 : item.en.length <= 5 ? 2 : 3;
    return {
      id: uid('esw'),
      topicId,
      subject: 'english',
      grade: item.grade,
      strand: 'skills',
      kind: 'text-input',
      promptHe: `האזינו וכתבו באנגלית את המילה שפירושה "${item.he}":`,
      audioText: item.en,
      correctAnswer: item.en,
      acceptedAnswers: [item.en.toLowerCase()],
      hints: [
        `המילה מתחילה באות "${item.en[0]}" ומכילה ${item.en.length} אותיות.`,
        `תחילת המילה: "${item.en.slice(0, showLen)}..."`,
      ],
      explanationSteps: [
        `האיות הנכון של "${item.he}" הוא: ${item.en}`,
        `דוגמה: ${item.sentence}`,
      ],
    };
  }

  // Speaking practice
  const targetGrade = preferredGrade || 5;
  const allSpeaking = [...SPEAKING_PROMPTS, ...EXTRA_SPEAKING_PROMPTS];
  const pool = allSpeaking.filter((p) => Math.abs(p.grade - targetGrade) <= 1);
  const sp = pickNonRepeating('eng-speak', pool.length ? pool : allSpeaking, (p) => p.phrase);
  return {
    id: uid('espk'),
    topicId: 'eng-speaking-4',
    subject: 'english',
    grade: sp.grade,
    strand: 'skills',
    kind: 'speaking',
    promptHe: `האזינו ואמרו בקול ברור למיקרופון (פירוש: "${sp.he}"):`,
    stimulus: sp.phrase,
    stimulusDir: 'ltr',
    audioText: sp.phrase,
    correctAnswer: sp.phrase,
    hints: [
      'לחצו קודם על "השמע לאט 🐢" כדי לשמוע כל מילה בנפרד.',
      'אמרו את המשפט בקול ברור ורגוע — אין צורך למהר!',
    ],
    explanationSteps: [`המשפט הוא: "${sp.phrase}" (${sp.he}). כל הכבוד על התרגול בקול!`],
  };
}

/** Generate English question for adaptive diagnostic by grade & strand */
export function generateEnglishByGradeStrand(grade: GradeLevel, strand: string): Question {
  const map: Record<string, Partial<Record<GradeLevel, string>>> = {
    vocabulary: {
      2: 'eng-phonics-3',
      3: 'eng-phonics-3',
      4: 'eng-vocab-4',
      5: 'eng-vocab-5',
      6: 'eng-vocab-6',
      7: 'eng-vocab-7',
    },
    grammar: {
      2: 'eng-be-pronouns-4',
      3: 'eng-be-pronouns-4',
      4: 'eng-have-can-4',
      5: 'eng-pres-simple-5',
      6: 'eng-past-simple-6',
      7: 'eng-tenses-7',
    },
    reading: {
      2: 'eng-reading-4',
      3: 'eng-reading-4',
      4: 'eng-reading-4',
      5: 'eng-reading-5',
      6: 'eng-reading-6',
      7: 'eng-reading-7',
    },
    skills: {
      2: 'eng-listening-4',
      3: 'eng-listening-4',
      4: 'eng-listening-4',
      5: 'eng-spelling-4',
      6: 'eng-spelling-4',
      7: 'eng-spelling-4',
    },
  };
  const topicId = map[strand]?.[grade] || 'eng-vocab-4';
  const q = generateEnglishQuestion(topicId, grade);
  return { ...q, grade, strand };
}
