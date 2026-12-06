export type SpeakingCategoryId =
  | 'all'
  | 'home'
  | 'school'
  | 'nature'
  | 'food'
  | 'science'
  | 'values'
  | 'phrases';

export interface SpeakingPracticeItem {
  en: string;
  he: string;
  sentence: string;
  category: Exclude<SpeakingCategoryId, 'all'> | 'ai-fresh';
  minGrade: number;
  phoneticHintHe?: string;
}

export const SPEAKING_CATEGORIES: { id: SpeakingCategoryId; label: string; emoji: string }[] = [
  { id: 'all', label: 'הכל (מיקס מלא)', emoji: '🌍' },
  { id: 'home', label: 'בית ומשפחה', emoji: '🏠' },
  { id: 'school', label: 'בית ספר ולמידה', emoji: '📚' },
  { id: 'nature', label: 'חיות וטבע', emoji: '🦁' },
  { id: 'food', label: 'אוכל ובריאות', emoji: '🍎' },
  { id: 'science', label: 'מדע, חלל וספורט', emoji: '🚀' },
  { id: 'values', label: 'ערכים, שבת וישראל', emoji: '🕊️' },
  { id: 'phrases', label: 'משפטי שיחה שימושיים', emoji: '💬' },
];

export const ENGLISH_SPEAKING_BANK: SpeakingPracticeItem[] = [
  // ==================== 1. HOME & FAMILY (18) ====================
  { en: 'family', he: 'משפחה', sentence: 'My family eats dinner together every evening.', category: 'home', minGrade: 3, phoneticHintHe: 'פֶֿמִילִי' },
  { en: 'kitchen', he: 'מטבח', sentence: 'We bake fresh cake in the warm kitchen.', category: 'home', minGrade: 3, phoneticHintHe: 'קִיצ׳ן' },
  { en: 'window', he: 'חלון', sentence: 'Open the window to feel the morning breeze.', category: 'home', minGrade: 3, phoneticHintHe: 'וִוינְדוֹ' },
  { en: 'garden', he: 'גינה', sentence: 'Beautiful flowers grow in our sunny garden.', category: 'home', minGrade: 3, phoneticHintHe: 'גַּארְדֶן' },
  { en: 'brother', he: 'אח', sentence: 'My brother likes to build tall towers.', category: 'home', minGrade: 3, phoneticHintHe: 'בְּרַאדֶר' },
  { en: 'sister', he: 'אחות', sentence: 'My little sister loves to draw rainbows.', category: 'home', minGrade: 3, phoneticHintHe: 'סִיסְטֶר' },
  { en: 'parents', he: 'הורים', sentence: 'We always respect and help our parents.', category: 'home', minGrade: 4, phoneticHintHe: 'פֶּרֶנְטְס' },
  { en: 'grandparents', he: 'סבא וסבתא', sentence: 'We visit our grandparents on Friday afternoon.', category: 'home', minGrade: 4 },
  { en: 'bedroom', he: 'חדר שינה', sentence: 'I keep my bedroom neat and clean.', category: 'home', minGrade: 3 },
  { en: 'blanket', he: 'שמיכה', sentence: 'The soft blanket keeps me warm in winter.', category: 'home', minGrade: 4 },
  { en: 'pillow', he: 'כרית', sentence: 'Put your head on the soft pillow.', category: 'home', minGrade: 3 },
  { en: 'mirror', he: 'מראה', sentence: 'I smile when I look in the mirror.', category: 'home', minGrade: 4, phoneticHintHe: 'מִירֹר' },
  { en: 'balcony', he: 'מרפסת', sentence: 'We see the sunset from the balcony.', category: 'home', minGrade: 4, phoneticHintHe: 'בַּלְקוֹנִי' },
  { en: 'neighbor', he: 'שכן', sentence: 'Our kind neighbor shared sweet oranges with us.', category: 'home', minGrade: 5, phoneticHintHe: 'נֵייבֹר' },
  { en: 'furniture', he: 'רהיטים', sentence: 'The wooden furniture looks bright and tidy.', category: 'home', minGrade: 5, phoneticHintHe: 'פֶרְנִיצ׳ר' },
  { en: 'comfortable', he: 'נוח', sentence: 'This reading chair is very comfortable.', category: 'home', minGrade: 5, phoneticHintHe: 'קַמְפְטֶבֶּל' },
  { en: 'together', he: 'ביחד', sentence: 'We work together to finish quickly.', category: 'home', minGrade: 4, phoneticHintHe: 'טוּגֶדֶר' },
  { en: 'celebration', he: 'חגיגה', sentence: 'The family celebration was full of joy.', category: 'home', minGrade: 5 },

  // ==================== 2. SCHOOL & LEARNING (18) ====================
  { en: 'teacher', he: 'מורה', sentence: 'Our teacher explains every question clearly.', category: 'school', minGrade: 3, phoneticHintHe: 'טִיצ׳ר' },
  { en: 'notebook', he: 'מחברת', sentence: 'Write the new English words in your notebook.', category: 'school', minGrade: 3 },
  { en: 'backpack', he: 'ילקוט / תיק גב', sentence: 'Pack your books inside the blue backpack.', category: 'school', minGrade: 3 },
  { en: 'library', he: 'ספרייה', sentence: 'We borrow exciting storybooks from the library.', category: 'school', minGrade: 4, phoneticHintHe: 'לַייבְּרֶרִי' },
  { en: 'classroom', he: 'כיתה', sentence: 'Everyone listens quietly in the classroom.', category: 'school', minGrade: 3 },
  { en: 'pencil case', he: 'קלמר', sentence: 'My pencil case has markers and a ruler.', category: 'school', minGrade: 3 },
  { en: 'question', he: 'שאלה', sentence: 'Asking a smart question helps everyone learn.', category: 'school', minGrade: 3, phoneticHintHe: 'קְוֶוסְצ׳ן' },
  { en: 'answer', he: 'תשובה', sentence: 'Think carefully before you write the answer.', category: 'school', minGrade: 3, phoneticHintHe: 'אַנְסֶר (ה-w שקטה)' },
  { en: 'homework', he: 'שיעורי בית', sentence: 'I finish my homework before playing outside.', category: 'school', minGrade: 3 },
  { en: 'schedule', he: 'מערכת שעות', sentence: 'Check the weekly schedule for tomorrow.', category: 'school', minGrade: 5, phoneticHintHe: 'סְקֶדְ׳וּל' },
  { en: 'dictionary', he: 'מילון', sentence: 'Use a dictionary to discover new meanings.', category: 'school', minGrade: 5 },
  { en: 'knowledge', he: 'ידע', sentence: 'Reading books builds wisdom and knowledge.', category: 'school', minGrade: 5, phoneticHintHe: 'נוֹלֶג׳ (ה-k שקטה)' },
  { en: 'practice', he: 'תרגול', sentence: 'Daily practice makes English easy and fun.', category: 'school', minGrade: 4 },
  { en: 'understand', he: 'להבין', sentence: 'Now I understand how fractions work!', category: 'school', minGrade: 4 },
  { en: 'important', he: 'חשוב', sentence: 'Listening to each other is very important.', category: 'school', minGrade: 4 },
  { en: 'creative', he: 'יצירתי', sentence: 'She painted a creative picture of Jerusalem.', category: 'school', minGrade: 5 },
  { en: 'curious', he: 'סקרן', sentence: 'A curious student loves exploring new ideas.', category: 'school', minGrade: 5, phoneticHintHe: 'קְיוּרִיאֶס' },
  { en: 'achievement', he: 'הישג', sentence: 'Finishing the whole book is a great achievement.', category: 'school', minGrade: 6 },

  // ==================== 3. ANIMALS & NATURE (18) ====================
  { en: 'butterfly', he: 'פרפר', sentence: 'A colorful butterfly landed on the yellow flower.', category: 'nature', minGrade: 3 },
  { en: 'elephant', he: 'פיל', sentence: 'The gentle elephant drinks cool water.', category: 'nature', minGrade: 3, phoneticHintHe: 'אֶלֶפַנְט' },
  { en: 'dolphin', he: 'דולפין', sentence: 'The smart dolphin jumps high over the waves.', category: 'nature', minGrade: 3, phoneticHintHe: 'דוֹלְפִין' },
  { en: 'mountain', he: 'הר', sentence: 'We hiked to the top of the green mountain.', category: 'nature', minGrade: 3, phoneticHintHe: 'מַאוּנְטֶן' },
  { en: 'waterfall', he: 'מפל מים', sentence: 'The waterfall sparkles in the bright sunlight.', category: 'nature', minGrade: 4 },
  { en: 'rainbow', he: 'קשת בענן', sentence: 'Seven bright colors shine in the rainbow.', category: 'nature', minGrade: 3 },
  { en: 'squirrel', he: 'סנאי', sentence: 'The fast squirrel climbs up the oak tree.', category: 'nature', minGrade: 4, phoneticHintHe: 'סְקְוִוירֶל' },
  { en: 'penguin', he: 'פינגווין', sentence: 'A penguin swims smoothly in icy water.', category: 'nature', minGrade: 3 },
  { en: 'giraffe', he: 'ג׳ירפה', sentence: 'The tall giraffe reaches the highest leaves.', category: 'nature', minGrade: 3, phoneticHintHe: 'גִ׳ירַאף' },
  { en: 'forest', he: 'יער', sentence: 'Birds sing sweet songs in the quiet forest.', category: 'nature', minGrade: 3 },
  { en: 'desert', he: 'מדבר', sentence: 'The Negev desert has clear starry nights.', category: 'nature', minGrade: 4, phoneticHintHe: 'דֶזֶרְט' },
  { en: 'ocean', he: 'אוקיינוס', sentence: 'Millions of fish swim in the deep ocean.', category: 'nature', minGrade: 4, phoneticHintHe: 'אוֹשֶׁן' },
  { en: 'season', he: 'עונה בשנה', sentence: 'Spring is my favorite season of the year.', category: 'nature', minGrade: 4 },
  { en: 'weather', he: 'מזג אוויר', sentence: 'The weather today is sunny and pleasant.', category: 'nature', minGrade: 4, phoneticHintHe: 'וֶודֶר' },
  { en: 'butterfly wing', he: 'כנף פרפר', sentence: 'Every butterfly wing has a unique pattern.', category: 'nature', minGrade: 4 },
  { en: 'environment', he: 'סביבה', sentence: 'We protect nature and keep our environment clean.', category: 'nature', minGrade: 5 },
  { en: 'adventure', he: 'הרפתקה', sentence: 'Every nature trip is a wonderful adventure.', category: 'nature', minGrade: 5, phoneticHintHe: 'אַדְוֶונְצ׳ר' },
  { en: 'wildlife', he: 'חיות בר', sentence: 'We watched deer and birds in the wildlife park.', category: 'nature', minGrade: 5 },

  // ==================== 4. FOOD & HEALTH (18) ====================
  { en: 'breakfast', he: 'ארוחת בוקר', sentence: 'A healthy breakfast gives us energy to learn.', category: 'food', minGrade: 3, phoneticHintHe: 'בְּרֶקְפַסְט' },
  { en: 'strawberry', he: 'תות שדה', sentence: 'This red strawberry tastes sweet and fresh.', category: 'food', minGrade: 3 },
  { en: 'watermelon', he: 'אבטיח', sentence: 'Cold watermelon is delicious in summer.', category: 'food', minGrade: 3 },
  { en: 'cucumber', he: 'מלפפון', sentence: 'Add fresh cucumber and tomato to the salad.', category: 'food', minGrade: 4, phoneticHintHe: 'קְיוּקַמְבֶּר' },
  { en: 'sandwich', he: 'כריך', sentence: 'I brought a cheese sandwich for recess.', category: 'food', minGrade: 3, phoneticHintHe: 'סֶנְדְוִויץ׳' },
  { en: 'chocolate', he: 'שוקולד', sentence: 'We shared warm chocolate cake after lunch.', category: 'food', minGrade: 3, phoneticHintHe: 'צ׳וֹקְלֶט' },
  { en: 'vegetable', he: 'ירק', sentence: 'Eating a colorful vegetable every day is healthy.', category: 'food', minGrade: 4, phoneticHintHe: 'וֶוג׳טֶבֶּל' },
  { en: 'pomegranate', he: 'רימון', sentence: 'The pomegranate is full of shiny red seeds.', category: 'food', minGrade: 4, phoneticHintHe: 'פּוֹמִגְרַנֵט' },
  { en: 'honey', he: 'דבש', sentence: 'We dip crisp apples in sweet honey.', category: 'food', minGrade: 3, phoneticHintHe: 'הַאנִי' },
  { en: 'olive oil', he: 'שמן זית', sentence: 'Israel is famous for pure golden olive oil.', category: 'food', minGrade: 4 },
  { en: 'delicious', he: 'טעים מאוד', sentence: 'Grandma makes the most delicious soup.', category: 'food', minGrade: 4, phoneticHintHe: 'דִילִישֶׁס' },
  { en: 'healthy', he: 'בריא', sentence: 'Drinking plenty of water keeps us healthy.', category: 'food', minGrade: 4, phoneticHintHe: 'הֶלְתִ׳י' },
  { en: 'orange juice', he: 'מיץ תפוזים', sentence: 'Fresh orange juice is rich in vitamins.', category: 'food', minGrade: 3 },
  { en: 'pineapple', he: 'אננס', sentence: 'Yellow pineapple grows in warm places.', category: 'food', minGrade: 4 },
  { en: 'cinnamon', he: 'קינמון', sentence: 'The apple pie smells like sweet cinnamon.', category: 'food', minGrade: 5 },
  { en: 'recipe', he: 'מתכון', sentence: 'Follow the recipe step by step.', category: 'food', minGrade: 5, phoneticHintHe: 'רֶסִפִּי' },
  { en: 'ingredient', he: 'מצרך / מרכיב', sentence: 'Flour is the first ingredient in challah.', category: 'food', minGrade: 6 },
  { en: 'nutrition', he: 'תזונה', sentence: 'Good nutrition helps our brain stay sharp.', category: 'food', minGrade: 6 },

  // ==================== 5. SCIENCE, SPACE & SPORTS (18) ====================
  { en: 'planet', he: 'כוכב לכת', sentence: 'Earth is a beautiful blue planet.', category: 'science', minGrade: 3 },
  { en: 'astronaut', he: 'אסטרונאוט', sentence: 'The brave astronaut floats inside the space station.', category: 'science', minGrade: 4, phoneticHintHe: 'אַסְטְרוֹנוֹט' },
  { en: 'telescope', he: 'טלסקופ', sentence: 'Look through the telescope to see craters on the moon.', category: 'science', minGrade: 4 },
  { en: 'gravity', he: 'כוח הכבידה', sentence: 'Gravity keeps our feet safely on the ground.', category: 'science', minGrade: 5 },
  { en: 'electricity', he: 'חשמל', sentence: 'Solar panels turn sunlight into clean electricity.', category: 'science', minGrade: 5 },
  { en: 'experiment', he: 'ניסוי מדעי', sentence: 'We did a fun science experiment with magnets.', category: 'science', minGrade: 5 },
  { en: 'invention', he: 'המצאה', sentence: 'The bicycle was a brilliant invention.', category: 'science', minGrade: 5 },
  { en: 'computer', he: 'מחשב', sentence: 'We use the computer to study and explore.', category: 'science', minGrade: 3 },
  { en: 'bicycle', he: 'אופניים', sentence: 'He rides his bicycle safely with a helmet.', category: 'science', minGrade: 3, phoneticHintHe: 'בַּייסִיקֶל' },
  { en: 'basketball', he: 'כדורסל', sentence: 'Our team passed the basketball quickly.', category: 'science', minGrade: 3 },
  { en: 'swimming', he: 'שחייה', sentence: 'Swimming is great exercise for the whole body.', category: 'science', minGrade: 3 },
  { en: 'champion', he: 'אלוף / אלופה', sentence: 'Every student who never gives up is a champion.', category: 'science', minGrade: 4, phoneticHintHe: 'צ׳אַמְפְּיוֹן' },
  { en: 'universe', he: 'יקום', sentence: 'Billions of stars shine across the universe.', category: 'science', minGrade: 5 },
  { en: 'satellite', he: 'לוויין', sentence: 'A satellite orbits high above the clouds.', category: 'science', minGrade: 6 },
  { en: 'compass', he: 'מצפן', sentence: 'A magnetic compass always points north.', category: 'science', minGrade: 4, phoneticHintHe: 'קַמְפַּס' },
  { en: 'triangle', he: 'משולש', sentence: 'A triangle has three sides and three angles.', category: 'science', minGrade: 4 },
  { en: 'temperature', he: 'טמפרטורה', sentence: 'Check the temperature before going on a hike.', category: 'science', minGrade: 5 },
  { en: 'discovery', he: 'תגלית', sentence: 'Every great discovery begins with curiosity.', category: 'science', minGrade: 6 },

  // ==================== 6. VALUES, SHABBAT & ISRAEL (18) ====================
  { en: 'Jerusalem', he: 'ירושלים', sentence: 'Jerusalem is the golden heart of Israel.', category: 'values', minGrade: 3, phoneticHintHe: 'ג׳רוּזָלֶם' },
  { en: 'kindness', he: 'חסד / טוב לב', sentence: 'A small act of kindness brightens the whole world.', category: 'values', minGrade: 4 },
  { en: 'gratitude', he: 'הכרת הטוב', sentence: 'We begin every morning with gratitude.', category: 'values', minGrade: 5, phoneticHintHe: 'גְּרַטִיטְיוּד' },
  { en: 'friendship', he: 'חברות', sentence: 'True friendship means helping and encouraging each other.', category: 'values', minGrade: 4 },
  { en: 'courage', he: 'אומץ לב', sentence: 'It takes courage to try something brand new.', category: 'values', minGrade: 5, phoneticHintHe: 'קַארֶג׳' },
  { en: 'honesty', he: 'יושר / אמת', sentence: 'Honesty builds trust between friends and family.', category: 'values', minGrade: 5, phoneticHintHe: 'אוֹנֶסְטִי (ה-h שקטה)' },
  { en: 'peaceful', he: 'שליו / שלום', sentence: 'Friday night is calm, warm, and peaceful.', category: 'values', minGrade: 4, phoneticHintHe: 'פִּיסְפוּל' },
  { en: 'blessing', he: 'ברכה', sentence: 'We say a blessing before eating sweet fruit.', category: 'values', minGrade: 3 },
  { en: 'candles', he: 'נרות', sentence: 'The Shabbat candles shine brightly on the table.', category: 'values', minGrade: 3 },
  { en: 'community', he: 'קהילה', sentence: 'Our community celebrates holidays together.', category: 'values', minGrade: 5 },
  { en: 'generous', he: 'נדיב', sentence: 'Being generous brings happiness to everyone.', category: 'values', minGrade: 5, phoneticHintHe: 'ג׳נֶרֶס' },
  { en: 'patience', he: 'סבלנות', sentence: 'With patience and effort, you will succeed.', category: 'values', minGrade: 5, phoneticHintHe: 'פֵּיישֶׁנְס' },
  { en: 'respect', he: 'כבוד', sentence: 'We speak to teachers and friends with respect.', category: 'values', minGrade: 4 },
  { en: 'responsibility', he: 'אחריות', sentence: 'Taking responsibility shows maturity and leadership.', category: 'values', minGrade: 6 },
  { en: 'heritage', he: 'מורשת', sentence: 'We are proud of our rich Jewish heritage.', category: 'values', minGrade: 6 },
  { en: 'hospitality', he: 'הכנסת אורחים', sentence: 'Abraham welcomed every guest with warm hospitality.', category: 'values', minGrade: 6 },
  { en: 'harmony', he: 'הרמוניה / שלום', sentence: 'Singing together creates wonderful harmony.', category: 'values', minGrade: 5 },
  { en: 'wisdom', he: 'חכמה', sentence: 'Who is wise? One who learns from every person.', category: 'values', minGrade: 4, phoneticHintHe: 'וִויזְדֹם' },

  // ==================== 7. EVERYDAY SPEAKING PHRASES (18) ====================
  { en: 'Good morning, how are you today?', he: 'בוקר טוב, מה שלומך היום?', sentence: 'Good morning, how are you today?', category: 'phrases', minGrade: 3 },
  { en: 'Thank you very much!', he: 'תודה רבה מאוד!', sentence: 'Thank you very much for helping me!', category: 'phrases', minGrade: 3 },
  { en: 'Excuse me, may I ask a question?', he: 'סליחה, אפשר לשאול שאלה?', sentence: 'Excuse me, may I ask a question?', category: 'phrases', minGrade: 4 },
  { en: 'Nice to meet you!', he: 'נעים מאוד להכיר אותך!', sentence: 'Hello, my name is Dan. Nice to meet you!', category: 'phrases', minGrade: 3 },
  { en: 'Can you help me, please?', he: 'האם אפשר לעזור לי, בבקשה?', sentence: 'Can you help me, please?', category: 'phrases', minGrade: 3 },
  { en: 'I love learning new things!', he: 'איזה כיף ללמוד דברים חדשים!', sentence: 'I love learning new things every day!', category: 'phrases', minGrade: 3 },
  { en: 'What time is it right now?', he: 'מה השעה עכשיו?', sentence: 'Excuse me, what time is it right now?', category: 'phrases', minGrade: 4 },
  { en: 'Let us play together after school.', he: 'בואו נשחק יחד אחרי בית הספר.', sentence: 'Let us play together after school.', category: 'phrases', minGrade: 4 },
  { en: 'That is a wonderful idea!', he: 'זה רעיון נפלא!', sentence: 'That is a wonderful idea! Let us try it.', category: 'phrases', minGrade: 4 },
  { en: 'Could you say that slowly, please?', he: 'אפשר לומר את זה לאט, בבקשה?', sentence: 'Could you say that slowly, please?', category: 'phrases', minGrade: 4 },
  { en: 'I am proud of my progress!', he: 'אני גאה בהתקדמות שלי!', sentence: 'I practiced hard and I am proud of my progress!', category: 'phrases', minGrade: 5 },
  { en: 'Where is the nearest library?', he: 'איפה הספרייה הקרובה ביותר?', sentence: 'Excuse me, where is the nearest library?', category: 'phrases', minGrade: 5 },
  { en: 'Have a peaceful and joyful Shabbat!', he: 'שתהיה שבת שלום ושמחה!', sentence: 'Have a peaceful and joyful Shabbat!', category: 'phrases', minGrade: 4 },
  { en: 'I enjoy reading interesting stories.', he: 'כיף לקרוא סיפורים מעניינים.', sentence: 'I enjoy reading interesting stories at night.', category: 'phrases', minGrade: 4 },
  { en: 'My favorite subject is mathematics.', he: 'המקצוע האהוב עליי הוא מתמטיקה.', sentence: 'My favorite subject is mathematics.', category: 'phrases', minGrade: 5 },
  { en: 'Never give up, keep trying!', he: 'לעולם לא לוותר, להמשיך לנסות!', sentence: 'Never give up, keep trying and you will succeed!', category: 'phrases', minGrade: 4 },
  { en: 'Would you like a glass of water?', he: 'אפשר להציע לך כוס מים?', sentence: 'Welcome to our home! Would you like a glass of water?', category: 'phrases', minGrade: 5 },
  { en: 'See you tomorrow morning!', he: 'נתראה מחר בבוקר!', sentence: 'Have a great afternoon and see you tomorrow morning!', category: 'phrases', minGrade: 3 },
];

export function buildShuffledSpeakingDeck(
  category: SpeakingCategoryId,
  grade: number,
  extraAiItems: SpeakingPracticeItem[] = []
): SpeakingPracticeItem[] {
  const combined = [...extraAiItems, ...ENGLISH_SPEAKING_BANK];
  const filtered = combined.filter((item) => {
    const catOk = category === 'all' ? true : item.category === category || item.category === 'ai-fresh';
    // Include grade-appropriate items (all items for grade >= 5, and up to grade+1 for younger learners!)
    const gradeOk = grade >= 5 ? true : item.minGrade <= Math.max(4, grade + 1);
    return catOk && gradeOk;
  });
  const arr = [...(filtered.length > 0 ? filtered : ENGLISH_SPEAKING_BANK)];
  // Fisher-Yates shuffle so every session feels fresh & NEVER repeats until the entire deck finishes!
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
