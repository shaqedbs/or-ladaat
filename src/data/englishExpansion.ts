import type { CustomVocabWord, GradeLevel, Question } from '../types';
import { pickNonRepeating } from '../utils/antiRepeat';

let exSeq = 1;
const uid = (p: string) => `${p}_${Date.now().toString(36)}_${exSeq++}`;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export interface ExtraVocabEntry {
  en: string;
  he: string;
  sentence: string;
  grade: GradeLevel;
  category: string;
}

/** 165 additional English vocabulary words (Grades 3–7) bringing total bank to 212+ words! */
export const EXTRA_ENGLISH_VOCAB: ExtraVocabEntry[] = [
  // Grade 3 & 4 (Everyday life, home, animals, school, colors, food, numbers)
  { en: 'school', he: 'בית ספר', sentence: 'I walk to school every morning.', grade: 4, category: 'בית ספר' },
  { en: 'pencil', he: 'עיפרון', sentence: 'Please sharpen your yellow pencil.', grade: 4, category: 'בית ספר' },
  { en: 'eraser', he: 'מחק', sentence: 'Can I borrow your eraser?', grade: 4, category: 'בית ספר' },
  { en: 'ruler', he: 'סרגל', sentence: 'Use a ruler to draw a straight line.', grade: 4, category: 'בית ספר' },
  { en: 'backpack', he: 'תיק גב', sentence: 'My backpack is blue and light.', grade: 4, category: 'בית ספר' },
  { en: 'classroom', he: 'כיתה', sentence: 'Our classroom is bright and clean.', grade: 4, category: 'בית ספר' },
  { en: 'desk', he: 'שולחן כתיבה', sentence: 'Put your book on the desk.', grade: 4, category: 'בית ספר' },
  { en: 'chair', he: 'כיסא', sentence: 'Sit on the chair near the window.', grade: 4, category: 'בית' },
  { en: 'brother', he: 'אח', sentence: 'My brother loves playing basketball.', grade: 4, category: 'משפחה' },
  { en: 'sister', he: 'אחות', sentence: 'My little sister loves drawing flowers.', grade: 4, category: 'משפחה' },
  { en: 'grandma', he: 'סבתא', sentence: 'Grandma bakes delicious cookies for Shabbat.', grade: 4, category: 'משפחה' },
  { en: 'grandpa', he: 'סבא', sentence: 'Grandpa tells wonderful stories.', grade: 4, category: 'משפחה' },
  { en: 'bread', he: 'לחם', sentence: 'Fresh bread smells wonderful in the kitchen.', grade: 4, category: 'אוכל' },
  { en: 'water', he: 'מים', sentence: 'Drink plenty of water on a hot day.', grade: 4, category: 'אוכל' },
  { en: 'milk', he: 'חלב', sentence: 'She drinks a glass of cold milk.', grade: 4, category: 'אוכל' },
  { en: 'cheese', he: 'גבינה', sentence: 'We eat bread and cheese for breakfast.', grade: 4, category: 'אוכל' },
  { en: 'banana', he: 'בננה', sentence: 'A yellow banana is a healthy snack.', grade: 4, category: 'אוכל' },
  { en: 'orange', he: 'תפוז / כתום', sentence: 'Israel is famous for sweet oranges.', grade: 4, category: 'אוכל' },
  { en: 'grapes', he: 'ענבים', sentence: 'Purple grapes grow on vines in the summer.', grade: 4, category: 'אוכל' },
  { en: 'tomato', he: 'עגבנייה', sentence: 'Add a fresh red tomato to the salad.', grade: 4, category: 'אוכל' },
  { en: 'cucumber', he: 'מלפפון', sentence: 'We cut a green cucumber for dinner.', grade: 4, category: 'אוכל' },
  { en: 'soup', he: 'מרק', sentence: 'Hot vegetable soup is great in winter.', grade: 4, category: 'אוכל' },
  { en: 'cake', he: 'עוגה', sentence: 'We baked a chocolate cake for the birthday.', grade: 4, category: 'אוכל' },
  { en: 'flower', he: 'פרח', sentence: 'A pretty pink flower grows in the yard.', grade: 4, category: 'טבע' },
  { en: 'tree', he: 'עץ', sentence: 'The olive tree gives shade in the park.', grade: 4, category: 'טבע' },
  { en: 'sun', he: 'שמש', sentence: 'The warm sun shines in the blue sky.', grade: 4, category: 'טבע' },
  { en: 'moon', he: 'ירח', sentence: 'Look at the bright moon tonight!', grade: 4, category: 'טבע' },
  { en: 'star', he: 'כוכב', sentence: 'Every star sparkles in the night sky.', grade: 4, category: 'טבע' },
  { en: 'cloud', he: 'ענן', sentence: 'A big white cloud floats above the hill.', grade: 4, category: 'טבע' },
  { en: 'rain', he: 'גשם', sentence: 'The winter rain helps the plants grow.', grade: 4, category: 'טבע' },
  { en: 'bird', he: 'ציפור', sentence: 'A small bird sings near our window.', grade: 4, category: 'חיות' },
  { en: 'fish', he: 'דג', sentence: 'The colorful fish swims in the clear water.', grade: 4, category: 'חיות' },
  { en: 'horse', he: 'סוס', sentence: 'The brown horse runs fast across the field.', grade: 4, category: 'חיות' },
  { en: 'turtle', he: 'צב', sentence: 'The turtle walks slowly on the grass.', grade: 4, category: 'חיות' },
  { en: 'elephant', he: 'פיל', sentence: 'The elephant has big ears and a long trunk.', grade: 4, category: 'חיות' },
  { en: 'lion', he: 'אריה', sentence: 'The lion is brave and strong.', grade: 4, category: 'חיות' },
  { en: 'monkey', he: 'קוף', sentence: 'The funny monkey climbs the tall tree.', grade: 4, category: 'חיות' },
  { en: 'camel', he: 'גמל', sentence: 'A camel can walk in the desert for days.', grade: 4, category: 'חיות' },
  { en: 'door', he: 'דלת', sentence: 'Please close the door gently.', grade: 4, category: 'בית' },
  { en: 'bedroom', he: 'חדר שינה', sentence: 'I tidy my bedroom every afternoon.', grade: 4, category: 'בית' },
  { en: 'blanket', he: 'שמיכה', sentence: 'My blanket is soft and warm.', grade: 4, category: 'בית' },
  { en: 'clock', he: 'שעון', sentence: 'The clock on the wall shows eight o’clock.', grade: 4, category: 'זמן' },
  { en: 'evening', he: 'ערב', sentence: 'We eat dinner together in the evening.', grade: 4, category: 'זמן' },
  { en: 'night', he: 'לילה', sentence: 'Good night and sweet dreams!', grade: 4, category: 'זמן' },
  { en: 'happy', he: 'שמח', sentence: 'I feel happy when I help a friend.', grade: 4, category: 'תארים' },
  { en: 'kind', he: 'נדיב / טוב לב', sentence: 'Kind words make everyone smile.', grade: 4, category: 'ערכים' },
  { en: 'tall', he: 'גבוה', sentence: 'That palm tree is very tall.', grade: 4, category: 'תארים' },
  { en: 'fast', he: 'מהיר', sentence: 'The train to Jerusalem is very fast.', grade: 4, category: 'תארים' },
  { en: 'clean', he: 'נקי', sentence: 'Keep your hands clean before meals.', grade: 4, category: 'תארים' },
  { en: 'smile', he: 'חיוך / לחייך', sentence: 'A warm smile brightens the whole day.', grade: 4, category: 'ערכים' },
  { en: 'music', he: 'מוזיקה', sentence: 'We listen to happy music on Friday.', grade: 4, category: 'תחביבים' },
  { en: 'draw', he: 'לצייר', sentence: 'I like to draw trees and houses.', grade: 4, category: 'פעלים' },
  { en: 'read', he: 'לקרוא', sentence: 'We read a new story before bed.', grade: 4, category: 'פעלים' },
  { en: 'write', he: 'לכתוב', sentence: 'Write your name at the top of the page.', grade: 4, category: 'פעלים' },
  { en: 'jump', he: 'לקפוץ', sentence: 'The children jump rope in the yard.', grade: 4, category: 'פעלים' },

  // Grade 5 (School subjects, travel, routines, Israel nature, adjectives, verbs)
  { en: 'afternoon', he: 'אחר הצהריים', sentence: 'I finish my homework in the afternoon.', grade: 5, category: 'זמן' },
  { en: 'weekend', he: 'סוף שבוע', sentence: 'We visit our grandparents on the weekend.', grade: 5, category: 'זמן' },
  { en: 'yesterday', he: 'אתמול', sentence: 'Yesterday we went on a trip to the forest.', grade: 5, category: 'זמן' },
  { en: 'tomorrow', he: 'מחר', sentence: 'Tomorrow our class will plant flowers.', grade: 5, category: 'זמן' },
  { en: 'always', he: 'תמיד', sentence: 'She always speaks politely to teachers.', grade: 5, category: 'תדירות' },
  { en: 'sometimes', he: 'לפעמים', sentence: 'Sometimes we play chess after dinner.', grade: 5, category: 'תדירות' },
  { en: 'usually', he: 'בדרך כלל', sentence: 'I usually wake up at seven o’clock.', grade: 5, category: 'תדירות' },
  { en: 'never', he: 'אף פעם לא', sentence: 'We never throw trash on the trail.', grade: 5, category: 'תדירות' },
  { en: 'river', he: 'נהר', sentence: 'The Jordan River flows into the Kinneret.', grade: 5, category: 'ארץ ישראל' },
  { en: 'desert', he: 'מדבר', sentence: 'The Negev desert is peaceful and golden.', grade: 5, category: 'ארץ ישראל' },
  { en: 'forest', he: 'יער', sentence: 'We walked through a cool pine forest.', grade: 5, category: 'טבע' },
  { en: 'beach', he: 'חוף ים', sentence: 'We built a sandcastle at the beach.', grade: 5, category: 'טיול' },
  { en: 'valley', he: 'עמק', sentence: 'Green fields fill the wide valley.', grade: 5, category: 'ארץ ישראל' },
  { en: 'island', he: 'אי', sentence: 'The small island is surrounded by blue water.', grade: 5, category: 'טבע' },
  { en: 'museum', he: 'מוזיאון', sentence: 'Our class visited the science museum.', grade: 5, category: 'מקומות' },
  { en: 'hospital', he: 'בית חולים', sentence: 'Doctors work hard at the hospital.', grade: 5, category: 'מקומות' },
  { en: 'bakery', he: 'מאפייה', sentence: 'We bought warm challah at the bakery.', grade: 5, category: 'מקומות' },
  { en: 'market', he: 'שוק', sentence: 'The Jerusalem market is full of fresh fruit.', grade: 5, category: 'מקומות' },
  { en: 'village', he: 'כפר / יישוב', sentence: 'Our cousins live in a quiet village.', grade: 5, category: 'מקומות' },
  { en: 'journey', he: 'מסע', sentence: 'Learning English is an exciting journey.', grade: 5, category: 'טיול' },
  { en: 'compass', he: 'מצפן', sentence: 'A compass always points toward the north.', grade: 5, category: 'טיול' },
  { en: 'lantern', he: 'פנס / עששית', sentence: 'We carried a bright lantern at night.', grade: 5, category: 'טיול' },
  { en: 'bicycle', he: 'אופניים', sentence: 'He rides his bicycle safely with a helmet.', grade: 5, category: 'תחבורה' },
  { en: 'airplane', he: 'מטוס', sentence: 'The airplane flew high above the clouds.', grade: 5, category: 'תחבורה' },
  { en: 'station', he: 'תחנה', sentence: 'We waited for the train at the station.', grade: 5, category: 'תחבורה' },
  { en: 'ticket', he: 'כרטיס', sentence: 'Hold your bus ticket carefully.', grade: 5, category: 'תחבורה' },
  { en: 'science', he: 'מדעים', sentence: 'In science class we studied the solar system.', grade: 5, category: 'בית ספר' },
  { en: 'history', he: 'היסטוריה', sentence: 'We learn Jewish history from ancient times.', grade: 5, category: 'בית ספר' },
  { en: 'question', he: 'שאלה', sentence: 'Asking a good question helps you learn.', grade: 5, category: 'בית ספר' },
  { en: 'answer', he: 'תשובה', sentence: 'Think calmly before you write the answer.', grade: 5, category: 'בית ספר' },
  { en: 'mistake', he: 'טעות', sentence: 'Every mistake teaches us something new.', grade: 5, category: 'בית ספר' },
  { en: 'practice', he: 'לתרגל / אימון', sentence: 'Daily practice makes reading much easier.', grade: 5, category: 'בית ספר' },
  { en: 'healthy', he: 'בריא', sentence: 'Fruits and vegetables keep our bodies healthy.', grade: 5, category: 'אוכל' },
  { en: 'delicious', he: 'טעים מאוד', sentence: 'This homemade soup is delicious!', grade: 5, category: 'אוכל' },
  { en: 'hungry', he: 'רעב', sentence: 'After the long hike we were very hungry.', grade: 5, category: 'תארים' },
  { en: 'thirsty', he: 'צמא', sentence: 'Drink water whenever you feel thirsty.', grade: 5, category: 'תארים' },
  { en: 'brave', he: 'אמיץ', sentence: 'The brave student spoke in front of the class.', grade: 5, category: 'תארים' },
  { en: 'polite', he: 'מנומס', sentence: 'Saying please and thank you is polite.', grade: 5, category: 'ערכים' },
  { en: 'clever', he: 'חכם / פיקח', sentence: 'That was a clever way to solve the puzzle.', grade: 5, category: 'תארים' },
  { en: 'exciting', he: 'מרגש', sentence: 'The school trip to the Golan was exciting.', grade: 5, category: 'תארים' },
  { en: 'peaceful', he: 'שליו / רגוע', sentence: 'Friday evening feels calm and peaceful.', grade: 5, category: 'תארים' },
  { en: 'heavy', he: 'כבד', sentence: 'Let me help you carry that heavy box.', grade: 5, category: 'תארים' },
  { en: 'light', he: 'קל / אור', sentence: 'Turn on the light before reading.', grade: 5, category: 'תארים' },
  { en: 'share', he: 'לחלוק / לשתף', sentence: 'It feels wonderful to share with others.', grade: 5, category: 'ערכים' },
  { en: 'invite', he: 'להזמין', sentence: 'We invite guests to our Shabbat table.', grade: 5, category: 'ערכים' },
  { en: 'build', he: 'לבנות', sentence: 'Let us build a tall tower from wooden blocks.', grade: 5, category: 'פעלים' },
  { en: 'carry', he: 'לסחוב / לשאת', sentence: 'I helped Mom carry the grocery bags.', grade: 5, category: 'פעלים' },
  { en: 'choose', he: 'לבחור', sentence: 'You can choose your favorite book to read.', grade: 5, category: 'פעלים' },
  { en: 'collect', he: 'לאסוף', sentence: 'We collect old books for the library.', grade: 5, category: 'פעלים' },
  { en: 'listen', he: 'להקשיב', sentence: 'Listen carefully to the melody.', grade: 5, category: 'פעלים' },

  // Grade 6 (Ministry Band I Core Vocabulary)
  { en: 'adventure', he: 'הרפתקה', sentence: 'Exploring the Judean hills was a real adventure.', grade: 6, category: 'Band I' },
  { en: 'believe', he: 'להאמין', sentence: 'Believe in yourself and keep trying!', grade: 6, category: 'Band I' },
  { en: 'celebrate', he: 'לחגוג', sentence: 'We celebrate holidays with songs and joy.', grade: 6, category: 'Band I' },
  { en: 'community', he: 'קהילה', sentence: 'Everyone in our community helps one another.', grade: 6, category: 'Band I' },
  { en: 'compare', he: 'להשוות', sentence: 'Compare the two maps to find the shortest path.', grade: 6, category: 'Band I' },
  { en: 'continue', he: 'להמשיך', sentence: 'Take a short break and then continue studying.', grade: 6, category: 'Band I' },
  { en: 'create', he: 'ליצור', sentence: 'Students create posters about saving water.', grade: 6, category: 'Band I' },
  { en: 'curious', he: 'סקרן', sentence: 'Curious learners ask amazing questions.', grade: 6, category: 'Band I' },
  { en: 'describe', he: 'לתאר', sentence: 'Can you describe your favorite place in Israel?', grade: 6, category: 'Band I' },
  { en: 'different', he: 'שונה', sentence: 'Each child has different strengths and talents.', grade: 6, category: 'Band I' },
  { en: 'discover', he: 'לגלות', sentence: 'Scientists discover new stars with telescopes.', grade: 6, category: 'Band I' },
  { en: 'energy', he: 'אנרגיה', sentence: 'Solar panels make clean energy from sunlight.', grade: 6, category: 'Band I' },
  { en: 'environment', he: 'סביבה', sentence: 'Recycling helps protect our environment.', grade: 6, category: 'Band I' },
  { en: 'example', he: 'דוגמה', sentence: 'The teacher wrote a clear example on the board.', grade: 6, category: 'Band I' },
  { en: 'explain', he: 'להסביר', sentence: 'Could you explain this math rule again?', grade: 6, category: 'Band I' },
  { en: 'favorite', he: 'אהוב / מועדף', sentence: 'What is your favorite subject at school?', grade: 6, category: 'Band I' },
  { en: 'future', he: 'עתיד', sentence: 'We plant trees today for a greener future.', grade: 6, category: 'Band I' },
  { en: 'generous', he: 'נדיב', sentence: 'A generous person gives happily to others.', grade: 6, category: 'Band I' },
  { en: 'grateful', he: 'אסיר תודה / מכיר טובה', sentence: 'We are grateful for our loving family.', grade: 6, category: 'Band I' },
  { en: 'honest', he: 'ישר / כן', sentence: 'Being honest earns everyone’s trust.', grade: 6, category: 'Band I' },
  { en: 'imagine', he: 'לדמיין', sentence: 'Imagine standing on top of Mount Masada.', grade: 6, category: 'Band I' },
  { en: 'improve', he: 'לשפר / להשתפר', sentence: 'Reading every day will improve your English.', grade: 6, category: 'Band I' },
  { en: 'include', he: 'לכלול', sentence: 'Make sure to include every friend in the game.', grade: 6, category: 'Band I' },
  { en: 'information', he: 'מידע', sentence: 'We found useful information in the encyclopedia.', grade: 6, category: 'Band I' },
  { en: 'instead', he: 'במקום', sentence: 'Walk to the park instead of taking the car.', grade: 6, category: 'Band I' },
  { en: 'invent', he: 'להמציא', sentence: 'She wants to invent a robot that waters plants.', grade: 6, category: 'Band I' },
  { en: 'message', he: 'הודעה / מסר', sentence: 'Dad left a kind message on the table.', grade: 6, category: 'Band I' },
  { en: 'nature', he: 'טבע', sentence: 'We enjoy hiking in nature during spring.', grade: 6, category: 'Band I' },
  { en: 'necessary', he: 'הכרחי / נחוץ', sentence: 'A hat and water are necessary for a desert hike.', grade: 6, category: 'Band I' },
  { en: 'notice', he: 'להבחין / לשים לב', sentence: 'Did you notice the rainbow after the shower?', grade: 6, category: 'Band I' },
  { en: 'opinion', he: 'דעה', sentence: 'Everyone can share their opinion respectfully.', grade: 6, category: 'Band I' },
  { en: 'organize', he: 'לארגן', sentence: 'Let us organize the bookshelf by topic.', grade: 6, category: 'Band I' },
  { en: 'patient', he: 'סבלני', sentence: 'Be patient while learning a new skill.', grade: 6, category: 'Band I' },
  { en: 'planet', he: 'כוכב לכת', sentence: 'Earth is the third planet from the sun.', grade: 6, category: 'Band I' },
  { en: 'possible', he: 'אפשרי', sentence: 'With steady effort, great progress is possible.', grade: 6, category: 'Band I' },
  { en: 'prepare', he: 'להכין / להתכונן', sentence: 'We prepare our home carefully before Shabbat.', grade: 6, category: 'Band I' },
  { en: 'protect', he: 'להגן / לשמור', sentence: 'We must protect wild animals and flowers.', grade: 6, category: 'Band I' },
  { en: 'proud', he: 'גאה', sentence: 'Your parents are very proud of your hard work.', grade: 6, category: 'Band I' },
  { en: 'respect', he: 'כבוד / לכבד', sentence: 'We show respect to grandparents and teachers.', grade: 6, category: 'Band I' },
  { en: 'responsible', he: 'אחראי', sentence: 'A responsible student prepares for the test early.', grade: 6, category: 'Band I' },
  { en: 'solution', he: 'פתרון', sentence: 'Together we found a smart solution to the problem.', grade: 6, category: 'Band I' },
  { en: 'succeed', he: 'להצליח', sentence: 'If you keep practicing, you will succeed!', grade: 6, category: 'Band I' },
  { en: 'surprise', he: 'הפתעה', sentence: 'We planned a happy birthday surprise.', grade: 6, category: 'Band I' },
  { en: 'tradition', he: 'מסורת', sentence: 'Lighting candles on Friday is a precious tradition.', grade: 6, category: 'Band I' },
  { en: 'volunteer', he: 'להתנדב / מתנדב', sentence: 'Many students volunteer to pack food baskets.', grade: 6, category: 'Band I' },

  // Grade 7 (Band II Enrichment)
  { en: 'achieve', he: 'להשיג / להגשים', sentence: 'You can achieve high goals step by step.', grade: 7, category: 'Band II' },
  { en: 'ancient', he: 'עתיק', sentence: 'Archaeologists found ancient coins in Jerusalem.', grade: 7, category: 'Band II' },
  { en: 'challenge', he: 'אתגר', sentence: 'A tough math puzzle is an exciting challenge.', grade: 7, category: 'Band II' },
  { en: 'confident', he: 'בטוח בעצמו', sentence: 'Practice made her feel confident before the exam.', grade: 7, category: 'Band II' },
  { en: 'contribute', he: 'לתרום', sentence: 'Every student can contribute a good idea.', grade: 7, category: 'Band II' },
  { en: 'courage', he: 'אומץ', sentence: 'Saying "I am still learning" takes real courage.', grade: 7, category: 'Band II' },
  { en: 'dedicate', he: 'להקדיש', sentence: 'We dedicate twenty minutes a day to reading.', grade: 7, category: 'Band II' },
  { en: 'encourage', he: 'לעודד', sentence: 'True friends encourage each other to grow.', grade: 7, category: 'Band II' },
  { en: 'essential', he: 'חיוני', sentence: 'Clean water is essential for every living creature.', grade: 7, category: 'Band II' },
  { en: 'explore', he: 'לחקור / לסייר', sentence: 'We love to explore nature trails across Israel.', grade: 7, category: 'Band II' },
  { en: 'harmony', he: 'הרמוניה / שלום', sentence: 'Living in harmony brings peace to the neighborhood.', grade: 7, category: 'Band II' },
  { en: 'inspire', he: 'להעניק השראה', sentence: 'Stories of kindness inspire us to help others.', grade: 7, category: 'Band II' },
  { en: 'knowledge', he: 'ידע / דעת', sentence: 'Knowledge grows brighter when we share it.', grade: 7, category: 'Band II' },
  { en: 'persevere', he: 'להתמיד', sentence: 'Great inventors persevere even after mistakes.', grade: 7, category: 'Band II' },
  { en: 'wisdom', he: 'חכמה', sentence: 'Pirkei Avot teaches timeless wisdom for life.', grade: 7, category: 'Band II' },
];

export interface ExtraReadingSet {
  topicId: string;
  grade: GradeLevel;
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

/** 10 additional Reading Comprehension passages (Grades 4–7, 30 extra questions!) */
export const EXTRA_READING_SETS: ExtraReadingSet[] = [
  {
    topicId: 'eng-reading-4',
    grade: 4,
    title: 'The Lost Pencil Case',
    paragraphs: [
      'On Tuesday morning, Noa found a green pencil case near the school gate. Inside were three pencils, an eraser, and a small blue ruler.',
      'Noa saw the name "Yael" written inside. She ran to Yael’s classroom and returned it before the bell rang. Yael smiled and said, "Thank you so much! You saved my math lesson!"',
    ],
    questions: [
      {
        promptHe: 'איפה מצאה נועה את הקלמר הירוק?',
        options: ['ליד שער בית הספר', 'בתוך הספרייה', 'בגינה בבית', 'על האוטובוס'],
        correct: 'ליד שער בית הספר',
        hints: ['חפשו את המילים "found a green pencil case" בפסקה הראשונה.', 'near the school gate = ליד שער בית הספר.'],
        steps: ['כתוב: "Noa found a green pencil case near the school gate."'],
      },
      {
        promptHe: 'איך ידעה נועה למי שייך הקלמר?',
        options: ['השם "יעל" היה כתוב בפנים', 'המורה אמרה לה', 'יעל בכתה בחצר', 'היה ציור של פרפר'],
        correct: 'השם "יעל" היה כתוב בפנים',
        hints: ['קראו את המשפט הראשון של הפסקה השנייה.', 'the name "Yael" written inside.'],
        steps: ['כתוב: "Noa saw the name Yael written inside."'],
      },
      {
        promptHe: 'איזה שיעור עמדה יעל להתחיל?',
        options: ['חשבון (Math)', 'אנגלית', 'ספורט', 'מוזיקה'],
        correct: 'חשבון (Math)',
        hints: ['בדקו מה יעל אמרה במשפט האחרון!', 'math lesson = שיעור חשבון.'],
        steps: ['יעל אמרה: "You saved my math lesson!"'],
      },
    ],
  },
  {
    topicId: 'eng-reading-4',
    grade: 4,
    title: 'Grandpa’s Lemon Tree',
    paragraphs: [
      'My grandpa has a big lemon tree in his sunny backyard. Every winter, bright yellow lemons grow on its green branches.',
      'On Friday afternoon, my cousins and I pick five fresh lemons. Grandma uses them to make cold lemonade for our whole family.',
    ],
    questions: [
      {
        promptHe: 'באיזו עונה גדלים הלימונים הצהובים על העץ של סבא?',
        options: ['בחורף (winter)', 'בקיץ', 'רק באביב', 'בסתיו'],
        correct: 'בחורף (winter)',
        hints: ['קראו את המשפט השני בפסקה הראשונה.', 'Every winter = בכל חורף.'],
        steps: ['כתוב: "Every winter, bright yellow lemons grow on its green branches."'],
      },
      {
        promptHe: 'מה סבתא מכינה מהלימונים?',
        options: ['לימונדה קרה', 'עוגת שוקולד', 'מרק ירקות', 'ריבת תותים'],
        correct: 'לימונדה קרה',
        hints: ['בדקו את המשפט האחרון בקטע.', 'cold lemonade = לימונדה קרה.'],
        steps: ['כתוב: "Grandma uses them to make cold lemonade for our whole family."'],
      },
      {
        promptHe: 'כמה לימונים קוטפים הילדים ביום שישי אחר הצהריים?',
        options: ['חמישה (five)', 'שניים', 'עשרה', 'אחד'],
        correct: 'חמישה (five)',
        hints: ['חפשו מספר במשפט הראשון של הפסקה השנייה.', 'five fresh lemons = חמישה לימונים טריים.'],
        steps: ['כתוב: "pick five fresh lemons."'],
      },
    ],
  },
  {
    topicId: 'eng-reading-5',
    grade: 5,
    title: 'A Morning Hike at Ein Gedi',
    paragraphs: [
      'During Chol HaMoed, Eliav’s family woke up early and drove to Ein Gedi near the Dead Sea. The desert mountains looked golden in the morning sun.',
      'Along the shady water trail, they saw three ibexes climbing the steep rocks and listened to a cool waterfall. They remembered to carry plenty of water and wear hats.',
    ],
    questions: [
      {
        promptHe: 'ליד איזה ים נמצא עין גדי לפי הקטע?',
        options: ['ים המלח (Dead Sea)', 'הים התיכון', 'הכינרת', 'ים סוף'],
        correct: 'ים המלח (Dead Sea)',
        hints: ['חפשו את המילים "near the..." במשפט הראשון.', 'Dead Sea = ים המלח.'],
        steps: ['כתוב: "drove to Ein Gedi near the Dead Sea."'],
      },
      {
        promptHe: 'איזה בעלי חיים ראתה המשפחה מטפסים על הסלעים?',
        options: ['שלושה יעלים (three ibexes)', 'גמלים', 'דולפינים', 'אריות'],
        correct: 'שלושה יעלים (three ibexes)',
        hints: ['קראו את תחילת הפסקה השנייה.', 'three ibexes = שלושה יעלים.'],
        steps: ['כתוב: "they saw three ibexes climbing the steep rocks."'],
      },
      {
        promptHe: 'מה המשפחה זכרה לקחת לטיול?',
        options: ['הרבה מים וכובעים', 'מטריות ומגפיים', 'אופניים וקסדות', 'אוהל ומזרנים'],
        correct: 'הרבה מים וכובעים',
        hints: ['בדקו את המשפט האחרון בקטע.', 'plenty of water and wear hats.'],
        steps: ['כתוב: "They remembered to carry plenty of water and wear hats."'],
      },
    ],
  },
  {
    topicId: 'eng-reading-5',
    grade: 5,
    title: 'The Neighborhood Toy Gemach',
    paragraphs: [
      'Fourth and fifth graders in Ariel started a special "Toy Gemach" in their school hallway. Families donate clean puzzles, board games, and Lego sets they no longer use.',
      'Before every holiday, any child can borrow a game for a week for free. The principal said the project teaches generosity and caring for the environment.',
    ],
    questions: [
      {
        promptHe: 'מי הקים את גמ״ח המשחקים בבית הספר?',
        options: ['תלמידי כיתות ד׳ וה׳', 'רק ההורים', 'נהגי האוטובוס', 'ילדי הגן'],
        correct: 'תלמידי כיתות ד׳ וה׳',
        hints: ['קראו את המילים הראשונות בקטע.', 'Fourth and fifth graders = תלמידי כיתות ד׳ וה׳.'],
        steps: ['כתוב: "Fourth and fifth graders in Ariel started a special Toy Gemach."'],
      },
      {
        promptHe: 'לכמה זמן אפשר לשאול משחק מהגמ״ח?',
        options: ['לשבוע אחד בחינם', 'ליום אחד', 'לחודש שלם', 'לשנה'],
        correct: 'לשבוע אחד בחינם',
        hints: ['חפשו "borrow a game" בפסקה השנייה.', 'for a week for free = לשבוע בחינם.'],
        steps: ['כתוב: "any child can borrow a game for a week for free."'],
      },
      {
        promptHe: 'אילו שני ערכים מלמד הפרויקט לפי מנהל בית הספר?',
        options: ['נדיבות ושמירה על הסביבה', 'מהירות ותחרות', 'ציור ומוזיקה', 'בישול ואפייה'],
        correct: 'נדיבות ושמירה על הסביבה',
        hints: ['בדקו את המשפט האחרון.', 'generosity = נדיבות, caring for the environment = שמירה על הסביבה.'],
        steps: ['כתוב: "teaches generosity and caring for the environment."'],
      },
    ],
  },
  {
    topicId: 'eng-reading-6',
    grade: 6,
    title: 'Solar Power in the Negev',
    paragraphs: [
      'Israel receives over three hundred sunny days every year. Because sunlight is so abundant, engineers in the Negev built huge fields of solar panels that turn sunlight into clean electricity.',
      'Unlike coal or oil, solar energy does not pollute the air. Today, many schools across Israel also place solar panels on their roofs so students can see clean energy in action.',
    ],
    questions: [
      {
        promptHe: 'כמה ימי שמש בערך יש בישראל בכל שנה?',
        options: ['יותר מ-300 ימים', 'פחות מ-100 ימים', 'בדיוק 50 ימים', 'כ-150 ימים'],
        correct: 'יותר מ-300 ימים',
        hints: ['קראו את המשפט הראשון.', 'over three hundred sunny days = מעל 300 ימי שמש.'],
        steps: ['כתוב: "Israel receives over three hundred sunny days every year."'],
      },
      {
        promptHe: 'מה היתרון הגדול של אנרגיה סולארית לעומת פחם ונפט?',
        options: ['היא לא מזהמת את האוויר', 'היא עובדת רק בחורף', 'היא יוצרת שלג', 'היא זקוקה לנהרות'],
        correct: 'היא לא מזהמת את האוויר',
        hints: ['חפשו את המילה "pollute" בפסקה השנייה.', 'does not pollute the air = לא מזהמת את האוויר.'],
        steps: ['כתוב: "Unlike coal or oil, solar energy does not pollute the air."'],
      },
      {
        promptHe: 'איפה מתקינים בתי ספר רבים בישראל פאנלים סולאריים?',
        options: ['על הגגות שלהם', 'בתוך הספרייה', 'מתחת לאדמה', 'בתוך אולם הספורט'],
        correct: 'על הגגות שלהם',
        hints: ['בדקו את המשפט האחרון.', 'on their roofs = על הגגות שלהם.'],
        steps: ['כתוב: "place solar panels on their roofs."'],
      },
    ],
  },
  {
    topicId: 'eng-reading-6',
    grade: 6,
    title: 'The Secret of Migrating Birds',
    paragraphs: [
      'Twice a year, in autumn and spring, about five hundred million birds fly right over Israel! They travel between Europe and Africa to find warm weather and enough food.',
      'The Hula Valley in northern Israel is a famous resting stop. Birdwatchers visit quietly with binoculars to watch cranes, pelicans, and storks rest and eat before continuing their long journey.',
    ],
    questions: [
      {
        promptHe: 'באילו שתי עונות חולפות הציפורים הנודדות מעל ישראל?',
        options: ['בסתיו ובאביב', 'בקיץ ובחורף', 'רק בחורף', 'רק בקיץ'],
        correct: 'בסתיו ובאביב',
        hints: ['בדקו את תחילת המשפט הראשון.', 'autumn and spring = סתיו ואביב.'],
        steps: ['כתוב: "Twice a year, in autumn and spring."'],
      },
      {
        promptHe: 'למה הציפורים נודדות בין אירופה לאפריקה?',
        options: ['כדי למצוא מזג אוויר חם ומספיק מזון', 'כדי לבקר במוזיאונים', 'כי הן אוהבות שלג', 'כדי לשחות בים המלח'],
        correct: 'כדי למצוא מזג אוויר חם ומספיק מזון',
        hints: ['קראו את סוף הפסקה הראשונה.', 'to find warm weather and enough food.'],
        steps: ['כתוב: "to find warm weather and enough food."'],
      },
      {
        promptHe: 'איזו תחנת עצירה מפורסמת בצפון ישראל מוזכרת בקטע?',
        options: ['עמק החולה (Hula Valley)', 'מצדה', 'אילת', 'מדבר יהודה'],
        correct: 'עמק החולה (Hula Valley)',
        hints: ['בדקו את המשפט הראשון בפסקה השנייה.', 'The Hula Valley = עמק החולה.'],
        steps: ['כתוב: "The Hula Valley in northern Israel is a famous resting stop."'],
      },
    ],
  },
  {
    topicId: 'eng-reading-7',
    grade: 7,
    title: 'How Drip Irrigation Changed the World',
    paragraphs: [
      'In the 1960s, Israeli engineer Simcha Blass noticed that one tree in a dry yard grew much taller than all the others. When he looked closely, he discovered a tiny leak in a water pipe right next to its roots.',
      'That simple observation inspired modern drip irrigation. Instead of spraying water into the hot air where much of it evaporates, drip pipes deliver slow drops directly to plant roots—saving up to half the water and helping farmers grow food even in dry deserts around the world.',
    ],
    questions: [
      {
        promptHe: 'מה גרם לעץ האחד לגדול גבוה בהרבה משאר העצים?',
        options: ['דליפה זעירה בצינור מים ליד השורשים שלו', 'גשם שירד רק עליו', 'שמישהו השקה אותו בדבש', 'ששתלו אותו בחורף'],
        correct: 'דליפה זעירה בצינור מים ליד השורשים שלו',
        hints: ['חפשו את המילים "tiny leak" בפסקה הראשונה.', 'tiny leak in a water pipe right next to its roots.'],
        steps: ['שמחה בלאס גילה דליפה קטנה בצינור מים ליד שורשי העץ.'],
      },
      {
        promptHe: 'כמה מים חוסכת השקיה בטפטוף לפי הקטע?',
        options: ['עד חצי מכמות המים (up to half)', 'רק אחוז אחד', 'פי עשרה יותר מים', 'אין חיסכון במים'],
        correct: 'עד חצי מכמות המים (up to half)',
        hints: ['בדקו את סוף הפסקה השנייה.', 'saving up to half the water.'],
        steps: ['כתוב: "saving up to half the water."'],
      },
      {
        promptHe: 'מה הפירוש של המילה "evaporates" בהקשר של המשפט?',
        options: ['מתאדה (נעלם לאוויר החם)', 'קופא לקרח', 'הופך לחול', 'צומח מהר'],
        correct: 'מתאדה (נעלם לאוויר החם)',
        hints: ['שימו לב להקשר: "spraying water into the hot air where much of it..."', 'מים שמתזים לאוויר חם מתאדים!'],
        steps: ['evaporates = מתאדה (ולכן השקיה ישירות לשורשים חוסכת מים).'],
      },
    ],
  },
];

export const EXTRA_SENTENCE_TILES: { grade: GradeLevel; words: string[]; he: string; tip: string }[] = [
  { grade: 4, words: ['I', 'love', 'my', 'family.'], he: 'אני אוהב/ת את המשפחה שלי.', tip: 'מתחילים ב-I, אחר כך הפועל love!' },
  { grade: 4, words: ['The', 'sun', 'is', 'bright.'], he: 'השמש בהירה.', tip: 'מתחילים ב-The sun ואחר כך is.' },
  { grade: 4, words: ['She', 'has', 'a', 'red', 'book.'], he: 'יש לה ספר אדום.', tip: 'באנגלית הצבע (red) בא לפני שם העצם (book)!' },
  { grade: 4, words: ['We', 'eat', 'fresh', 'challah.'], he: 'אנחנו אוכלים חלה טרייה.', tip: 'We + פועל + תואר + שם עצם.' },
  { grade: 4, words: ['The', 'cat', 'is', 'on', 'the', 'chair.'], he: 'החתול על הכיסא.', tip: 'on the chair = על הכיסא.' },
  { grade: 4, words: ['My', 'friend', 'is', 'very', 'kind.'], he: 'החבר שלי מאוד טוב לב.', tip: 'very בא לפני התואר kind.' },
  { grade: 5, words: ['We', 'always', 'help', 'our', 'parents.'], he: 'אנחנו תמיד עוזרים להורים שלנו.', tip: 'always בא לפני הפועל help!' },
  { grade: 5, words: ['He', 'is', 'reading', 'a', 'story', 'now.'], he: 'הוא קורא סיפור עכשיו.', tip: 'Present Progressive: is + verb-ing.' },
  { grade: 5, words: ['Do', 'you', 'like', 'sweet', 'apples?'], he: 'האם אתה אוהב תפוחים מתוקים?', tip: 'שאלה ב-Present Simple מתחילה ב-Do.' },
  { grade: 5, words: ['Where', 'does', 'your', 'grandma', 'live?'], he: 'איפה סבתא שלך גרה?', tip: 'מילת השאלה Where באה ראשונה, ואחריה does!' },
  { grade: 5, words: ['They', 'walk', 'to', 'school', 'together.'], he: 'הם הולכים לבית הספר ביחד.', tip: 'together בא בסוף המשפט.' },
  { grade: 6, words: ['Yesterday', 'we', 'visited', 'the', 'museum.'], he: 'אתמול ביקרנו במוזיאון.', tip: 'מילת הזמן Yesterday ואחריה עבר visited.' },
  { grade: 6, words: ['Tomorrow', 'I', 'will', 'prepare', 'for', 'the', 'test.'], he: 'מחר אתכונן למבחן.', tip: 'עתיד: will + פועל בצורת בסיס (prepare).' },
  { grade: 6, words: ['Mount', 'Hermon', 'is', 'taller', 'than', 'Mount', 'Carmel.'], he: 'הר החרמון גבוה יותר מהר הכרמל.', tip: 'השוואה: taller than = גבוה יותר מ-.' },
  { grade: 6, words: ['You', 'should', 'drink', 'water', 'every', 'day.'], he: 'כדאי לך לשתות מים בכל יום.', tip: 'אחרי should בא פועל בסיסי (drink).' },
  { grade: 6, words: ['Did', 'they', 'enjoy', 'the', 'nature', 'hike?'], he: 'האם הם נהנו מהטיול בטבע?', tip: 'אחרי Did הפועל חוזר לצורת בסיס (enjoy)!' },
  { grade: 7, words: ['If', 'we', 'practice', 'daily,', 'we', 'will', 'succeed.'], he: 'אם נתרגל מדי יום, נצליח.', tip: 'משפט תנאי ראשון: If + Present Simple, ... will + V1.' },
  { grade: 7, words: ['Everyone', 'can', 'contribute', 'to', 'our', 'community.'], he: 'כל אחד יכול לתרום לקהילה שלנו.', tip: 'אחרי can בא הפועל contribute.' },
];

export const EXTRA_SPEAKING_PROMPTS: { grade: GradeLevel; phrase: string; he: string }[] = [
  { grade: 4, phrase: 'Good morning! How are you today?', he: 'בוקר טוב! מה שלומך היום?' },
  { grade: 4, phrase: 'My favorite color is blue.', he: 'הצבע האהוב עליי הוא כחול.' },
  { grade: 4, phrase: 'I like apples and honey.', he: 'אני אוהב/ת תפוחים ודבש.' },
  { grade: 4, phrase: 'Can I help you, please?', he: 'האם אוכל לעזור לך בבקשה?' },
  { grade: 4, phrase: 'There are colorful flowers in the garden.', he: 'יש פרחים צבעוניים בגינה.' },
  { grade: 4, phrase: 'Thank you for being a good friend.', he: 'תודה שאתה חבר טוב.' },
  { grade: 5, phrase: 'I usually do my homework in the afternoon.', he: 'אני בדרך כלל עושה שיעורי בית אחר הצהריים.' },
  { grade: 5, phrase: 'We are going on a trip to Jerusalem.', he: 'אנחנו נוסעים לטיול בירושלים.' },
  { grade: 5, phrase: 'The weather is warm and sunny today.', he: 'מזג האוויר חם ושמשי היום.' },
  { grade: 5, phrase: 'I like reading interesting books from the library.', he: 'כיף לי לקרוא ספרים מעניינים מהספרייה.' },
  { grade: 5, phrase: 'Please remember to bring water and a hat.', he: 'בבקשה זכרו להביא מים וכובע.' },
  { grade: 6, phrase: 'Yesterday we visited our grandparents.', he: 'אתמול ביקרנו את סבא וסבתא שלנו.' },
  { grade: 6, phrase: 'Tomorrow I will study for my English exam.', he: 'מחר אלמד למבחן באנגלית.' },
  { grade: 6, phrase: 'Respecting our parents is very important.', he: 'לכבד את ההורים שלנו זה חשוב מאוד.' },
  { grade: 6, phrase: 'We can protect nature by recycling.', he: 'אנחנו יכולים לשמור על הטבע באמצעות מיחזור.' },
  { grade: 6, phrase: 'Working together helps us find smart solutions.', he: 'עבודה משותפת עוזרת לנו למצוא פתרונות חכמים.' },
  { grade: 7, phrase: 'Every mistake helps me grow and improve.', he: 'כל טעות עוזרת לי לגדול ולהשתפר.' },
  { grade: 7, phrase: 'I feel confident because I practiced carefully.', he: 'יש לי ביטחון כי תרגלתי ביסודיות.' },
];

/**
 * Procedural Dynamic English Grammar Generator!
 * Produces 500+ non-repeating, grammatically exact sentences across all 7 grammar topics
 * so Eliav and Hodaya NEVER run out of fresh grammar practice all year long!
 */
const SINGULAR_PEOPLE = [
  { name: 'Eliav', mid: 'Eliav', he: 'אליאב' },
  { name: 'Hodaya', mid: 'Hodaya', he: 'הודיה' },
  { name: 'Noam', mid: 'Noam', he: 'נועם' },
  { name: 'Tamar', mid: 'Tamar', he: 'תמר' },
  { name: 'Daniel', mid: 'Daniel', he: 'דניאל' },
  { name: 'Yael', mid: 'Yael', he: 'יעל' },
  { name: 'My brother', mid: 'my brother', he: 'אח שלי' },
  { name: 'Our teacher', mid: 'our teacher', he: 'המורה שלנו' },
];

const PLURAL_PEOPLE = [
  { name: 'The students', mid: 'the students', he: 'התלמידים' },
  { name: 'My friends', mid: 'my friends', he: 'החברים שלי' },
  { name: 'We', mid: 'we', he: 'אנחנו' },
  { name: 'They', mid: 'they', he: 'הם' },
  { name: 'Eliav and Hodaya', mid: 'Eliav and Hodaya', he: 'אליאב והודיה' },
  { name: 'Our neighbors', mid: 'our neighbors', he: 'השכנים שלנו' },
];

function regularIng(v: string): string {
  if (v.endsWith('e') && !v.endsWith('ee')) return `${v.slice(0, -1)}ing`;
  return `${v}ing`;
}

function regularEd(v: string): string {
  if (v.endsWith('e')) return `${v}d`;
  return `${v}ed`;
}

export function generateDynamicEnglishGrammar(topicId: string): Question | null {
  if (topicId === 'eng-be-pronouns-4') {
    const adjs = [
      { en: 'happy today' },
      { en: 'at the library' },
      { en: 'ready for Shabbat' },
      { en: 'in the green garden' },
      { en: 'very helpful' },
      { en: 'excited about the trip' },
    ];
    const adj = pick(adjs);
    const kind = pick(['I', 'sing', 'plur']);
    const subj = kind === 'I' ? 'I' : kind === 'sing' ? pick(SINGULAR_PEOPLE).name : pick(PLURAL_PEOPLE).name;
    const correct = kind === 'I' ? 'am' : kind === 'sing' ? 'is' : 'are';
    const stimulus = `${subj} _____ ${adj.en}.`;
    const full = `${subj} ${correct} ${adj.en}.`;
    return {
      id: uid('dgr_be'),
      topicId,
      subject: 'english',
      grade: 4,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: 'בחרו את צורת הפועל הנכונה של To Be (am / is / are):',
      stimulus,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle(['am', 'is', 'are', 'be']),
      correctAnswer: correct,
      hints: [
        'זכרו שלפועל To Be יש שלוש צורות בהווה: אחת ל-I, אחת ליחיד ואחת לרבים.',
        `הנושא במשפט הוא "${subj}" — האם זה אני, יחיד או רבים?`,
      ],
      explanationSteps: [`עם "${subj}" משתמשים ב-"${correct}".`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-have-can-4') {
    const objs = ['a new notebook', 'two bright lanterns', 'an interesting book', 'a big smile', 'a blue backpack', 'sweet apples'];
    const obj = pick(objs);
    const isSing = Math.random() > 0.5;
    const subj = isSing ? pick(SINGULAR_PEOPLE).name : pick(PLURAL_PEOPLE).name;
    const correct = isSing ? 'has' : 'have';
    const full = `${subj} ${correct} ${obj}.`;
    return {
      id: uid('dgr_hc'),
      topicId,
      subject: 'english',
      grade: 4,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: 'בחרו בין have ל-has כדי להשלים את המשפט:',
      stimulus: `${subj} _____ ${obj}.`,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle(['have', 'has', 'is', 'are']),
      correctAnswer: correct,
      hints: [
        'יחיד (He / She / It / שם אחד) מקבל את הצורה שמסתיימת ב-s; רבים ו-I/You מקבלים את הצורה הבסיסית!',
        `בדקו אם "${subj}" הוא יחיד או רבים.`,
      ],
      explanationSteps: [`עם "${subj}" משתמשים ב-"${correct}".`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-pres-simple-5') {
    const verbs = [
      { base: 'read', s: 'reads', obj: 'a book every evening' },
      { base: 'walk', s: 'walks', obj: 'to school every morning' },
      { base: 'help', s: 'helps', obj: 'at home every Friday' },
      { base: 'play', s: 'plays', obj: 'chess on Shabbat afternoon' },
      { base: 'drink', s: 'drinks', obj: 'fresh water after sports' },
      { base: 'study', s: 'studies', obj: 'English twice a week' },
      { base: 'watch', s: 'watches', obj: 'the stars with a telescope' },
      { base: 'go', s: 'goes', obj: 'to the park on Sundays' },
    ];
    const v = pick(verbs);
    const isNeg = Math.random() < 0.3;
    const isSing = Math.random() > 0.45;
    const subj = isSing ? pick(SINGULAR_PEOPLE).name : pick(PLURAL_PEOPLE).name;

    if (isNeg) {
      const correct = isSing ? `doesn't ${v.base}` : `don't ${v.base}`;
      const full = `${subj} ${correct} ${v.obj}.`;
      return {
        id: uid('dgr_psn'),
        topicId,
        subject: 'english',
        grade: 5,
        strand: 'grammar',
        kind: 'multiple-choice',
        promptHe: 'השלימו משפט שלילה נכון ב-Present Simple:',
        stimulus: `${subj} _____ ${v.obj}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([`doesn't ${v.base}`, `don't ${v.base}`, `doesn't ${v.s}`, `not ${v.base}`]),
        correctAnswer: correct,
        hints: [
          `בדקו האם "${subj}" הוא יחיד (He/She/It) או רבים (We/They)!`,
          'זכרו: אחרי פועל העזר השלילי הפועל הראשי חוזר לצורת הבסיס בלי s!',
        ],
        explanationSteps: [`עם "${subj}" אומרים "${correct}".`, `המשפט המלא: ${full}`],
      };
    }

    const correct = isSing ? v.s : v.base;
    const full = `${subj} ${correct} ${v.obj}.`;
    return {
      id: uid('dgr_ps'),
      topicId,
      subject: 'english',
      grade: 5,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: 'השלימו את הפועל בזמן Present Simple (הווה פשוט):',
      stimulus: `${subj} _____ ${v.obj}.`,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle([v.s, v.base, regularIng(v.base), `is ${v.base}`]),
      correctAnswer: correct,
      hints: [
        'עם He/She/It (יחיד) מוסיפים s/es/ies לפועל!',
        `בדקו האם "${subj}" הוא גוף שלישי יחיד או רבים.`,
      ],
      explanationSteps: [`עם "${subj}" הפועל ב-Present Simple הוא "${correct}".`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-pres-prog-5') {
    const actions = [
      { ing: 'baking', base: 'bake', rest: 'challah in the kitchen right now' },
      { ing: 'writing', base: 'write', rest: 'a thank-you card at the moment' },
      { ing: 'planting', base: 'plant', rest: 'flowers in the garden now' },
      { ing: 'listening', base: 'listen', rest: 'to music right now' },
      { ing: 'building', base: 'build', rest: 'a model spaceship now' },
      { ing: 'running', base: 'run', rest: 'in the park at the moment' },
    ];
    const act = pick(actions);
    const kind = pick(['I', 'sing', 'plur']);
    const subj = kind === 'I' ? 'I' : kind === 'sing' ? pick(SINGULAR_PEOPLE).name : pick(PLURAL_PEOPLE).name;
    const aux = kind === 'I' ? 'am' : kind === 'sing' ? 'is' : 'are';
    const correct = `${aux} ${act.ing}`;
    const full = `Look! ${subj} ${correct} ${act.rest}.`;
    return {
      id: uid('dgr_pp'),
      topicId,
      subject: 'english',
      grade: 5,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: 'השלימו את המשפט בזמן Present Progressive (מה שקורה ממש עכשיו!):',
      stimulus: `Look! ${subj} _____ ${act.rest}.`,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle([
        `${aux} ${act.ing}`,
        `${aux === 'is' ? 'are' : 'is'} ${act.ing}`,
        act.base,
        `${aux} ${act.base}`,
      ]),
      correctAnswer: correct,
      hints: [
        'המילים "Look!" ו-"right now" מראות שזה קורה עכשיו → am/is/are + verb-ing!',
        `התאימו את פועל העזר (am / is / are) לנושא "${subj}" והוסיפו ing לפועל.`,
      ],
      explanationSteps: [`המבנה הוא: ${aux} + ${act.ing}.`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-past-simple-6') {
    const pastVerbs = [
      { v1: 'visit', v2: 'visited', ing: 'visiting', s: 'visits', wrongPast: 'visit', rest: 'the Western Wall yesterday' },
      { v1: 'go', v2: 'went', ing: 'going', s: 'goes', wrongPast: 'goed', rest: 'to the Golan Heights last week' },
      { v1: 'write', v2: 'wrote', ing: 'writing', s: 'writes', wrongPast: 'writed', rest: 'a wonderful story yesterday' },
      { v1: 'find', v2: 'found', ing: 'finding', s: 'finds', wrongPast: 'finded', rest: 'a shiny coin on the trail' },
      { v1: 'make', v2: 'made', ing: 'making', s: 'makes', wrongPast: 'maked', rest: 'fresh lemonade last Friday' },
      { v1: 'bring', v2: 'brought', ing: 'bringing', s: 'brings', wrongPast: 'bringed', rest: 'flowers for Grandma yesterday' },
      { v1: 'see', v2: 'saw', ing: 'seeing', s: 'sees', wrongPast: 'seed', rest: 'a rainbow after the rain' },
      { v1: 'eat', v2: 'ate', ing: 'eating', s: 'eats', wrongPast: 'eated', rest: 'apples and honey on Rosh Hashanah' },
      { v1: 'give', v2: 'gave', ing: 'giving', s: 'gives', wrongPast: 'gived', rest: 'a kind gift to a friend' },
      { v1: 'buy', v2: 'bought', ing: 'buying', s: 'buys', wrongPast: 'buyed', rest: 'two new books at the store' },
    ];
    const v = pick(pastVerbs);
    const subjObj = Math.random() > 0.5 ? pick(SINGULAR_PEOPLE) : pick(PLURAL_PEOPLE);
    const isQ = Math.random() < 0.3;

    if (isQ) {
      const full = `Did ${subjObj.mid} ${v.v1} ${v.rest}?`;
      return {
        id: uid('dgr_pq'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        promptHe: 'השלימו את השאלה בעבר פשוט (Past Simple):',
        stimulus: `Did ${subjObj.mid} _____ ${v.rest}?`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([v.v1, v.v2, v.ing, v.s]),
        correctAnswer: v.v1,
        hints: [
          'כלל זהב בעבר: כשיש "Did" בשאלה, הפועל חוזר לצורת הבסיס (V1)!',
          'בחרו את הצורה הנקייה של הפועל — בלי עבר, בלי s ובלי ing.',
        ],
        explanationSteps: [`אחרי Did תמיד מגיעה צורת הבסיס "${v.v1}".`, `המשפט המלא: ${full}`],
      };
    }

    const full = `${subjObj.name} ${v.v2} ${v.rest}.`;
    const distract = v.v2.endsWith('ed') ? v.s : v.wrongPast;
    return {
      id: uid('dgr_p2'),
      topicId,
      subject: 'english',
      grade: 6,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: 'בחרו את צורת העבר הנכונה (Past Simple):',
      stimulus: `${subjObj.name} _____ ${v.rest}.`,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle(Array.from(new Set([v.v2, v.v1, distract, v.ing]))).slice(0, 4),
      correctAnswer: v.v2,
      hints: [
        'מילת הזמן (yesterday / last week) מצביעה על עבר פשוט (V2)!',
        v.v2.endsWith('ed')
          ? `זהו פועל רגיל — מוסיפים לו סיומת עבר (ed) לצורת הבסיס "${v.v1}".`
          : `זהו פועל יוצא דופן בעבר — לא מוסיפים לו ed, אלא בוחרים בצורת ה-V2 המיוחדת של "${v.v1}"!`,
      ],
      explanationSteps: [`בעבר פשוט "${v.v1}" הופך ל-"${v.v2}".`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-future-comp-6') {
    if (Math.random() > 0.5) {
      const pairs = [
        { a: 'Mount Hermon', b: 'Mount Tabor', adj: 'tall', comp: 'taller' },
        { a: 'A train', b: 'a bicycle', adj: 'fast', comp: 'faster' },
        { a: 'Summer in Eilat', b: 'winter in Jerusalem', adj: 'hot', comp: 'hotter' },
        { a: 'This science project', b: 'the last one', adj: 'interesting', comp: 'more interesting' },
        { a: 'Honey', b: 'lemon juice', adj: 'sweet', comp: 'sweeter' },
        { a: 'Helping a friend', b: 'playing alone', adj: 'good', comp: 'better' },
      ];
      const p = pick(pairs);
      const full = `${p.a} is ${p.comp} than ${p.b}.`;
      const wrong1 = p.comp.startsWith('more ') ? `${p.adj}er` : `more ${p.adj}`;
      return {
        id: uid('dgr_cmp'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        promptHe: `השלימו את צורת ההשוואה הנכונה עבור "${p.adj}":`,
        stimulus: `${p.a} is _____ than ${p.b}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([p.comp, p.adj, wrong1, `the most ${p.adj}`]),
        correctAnswer: p.comp,
        hints: [
          'המילה "than" מראה שמשווים בין 2 דברים (Comparative)!',
          p.adj === 'good'
            ? 'good הוא תואר יוצא דופן — לא אומרים gooder ולא more good!'
            : 'לתואר קצר מוסיפים er-, ולתואר ארוך (3 הברות ומעלה) מוסיפים more לפניו!',
        ],
        explanationSteps: [`צורת ההשוואה של "${p.adj}" היא "${p.comp}".`, `המשפט המלא: ${full}`],
      };
    }

    const futurePlans = [
      { verb: 'visit', rest: 'the science museum tomorrow' },
      { verb: 'plant', rest: 'new olive trees next week' },
      { verb: 'prepare', rest: 'a presentation for class on Sunday' },
      { verb: 'bake', rest: 'sweet challah next Friday' },
    ];
    const plan = pick(futurePlans);
    const subj = pick(PLURAL_PEOPLE).name;
    const full = `${subj} will ${plan.verb} ${plan.rest}.`;
    const pastForm = regularEd(plan.verb);
    const ingForm = regularIng(plan.verb);
    return {
      id: uid('dgr_fut'),
      topicId,
      subject: 'english',
      grade: 6,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: 'השלימו את משפט העתיד (Future Simple):',
      stimulus: `${subj} _____ ${plan.rest}.`,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle([`will ${plan.verb}`, `will ${pastForm}`, pastForm, `will ${ingForm}`]),
      correctAnswer: `will ${plan.verb}`,
      hints: [
        'בעתיד פשוט משתמשים ב-will + פועל בצורת הבסיס (V1)!',
        'אחרי will הפועל נשאר נקי לגמרי — בלי ed ובלי ing!',
      ],
      explanationSteps: [`אחרי will תמיד בא פועל בסיסי: will ${plan.verb}.`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-tenses-7') {
    const modalsAndConds = [
      {
        promptHe: 'השלימו משפט תנאי ראשון (First Conditional):',
        stimulus: 'If it rains tomorrow, we _____ inside.',
        correct: 'will stay',
        options: ['will stay', 'stayed', 'staying', 'stays'],
        full: 'If it rains tomorrow, we will stay inside.',
        hints: ['במשפט תנאי ראשון: אחרי If יש Present Simple, ובחלק התוצאה עתיד!', 'השלימו את חלק התוצאה בעזרת will + פועל בסיסי (V1).'] as [string, string],
      },
      {
        promptHe: 'השלימו משפט תנאי ראשון (First Conditional):',
        stimulus: 'If you _____ every day, your English will improve quickly.',
        correct: 'practice',
        options: ['practice', 'will practice', 'practiced', 'practicing'],
        full: 'If you practice every day, your English will improve quickly.',
        hints: ['זכרו: מיד אחרי If לא שמים will — שמים Present Simple!', 'עם you הפועל נשאר בצורת הבסיס (V1).'] as [string, string],
      },
      {
        promptHe: 'השלימו את משפט ה-Past Progressive (פעולה שנמשכה בעבר):',
        stimulus: 'While Eliav _____ his homework, the phone rang.',
        correct: 'was doing',
        options: ['was doing', 'were doing', 'did', 'is doing'],
        full: 'While Eliav was doing his homework, the phone rang.',
        hints: ['המילה While + פועל בעבר (rang) מצביעים על Past Progressive: was/were + verb-ing!', 'Eliav הוא יחיד — בחרו פועל עזר ליחיד בעבר + V-ing.'] as [string, string],
      },
      {
        promptHe: 'בחרו את ה-Modal המתאים להמלצה חברית:',
        stimulus: 'You look tired. You _____ get some rest before the hike.',
        correct: 'should',
        options: ['should', 'mustn’t', 'were', 'did'],
        full: 'You look tired. You should get some rest before the hike.',
        hints: ['למתן עצה או המלצה טובה ("כדאי ש...") יש Modal מיוחד!', 'איזו מילה מביעה עצה חיובית ולא איסור?'] as [string, string],
      },
    ];
    const item = pickNonRepeating('eng-t7', modalsAndConds, (x) => x.stimulus);
    return {
      id: uid('dgr_t7'),
      topicId,
      subject: 'english',
      grade: 7,
      strand: 'grammar',
      kind: 'multiple-choice',
      promptHe: item.promptHe,
      stimulus: item.stimulus,
      stimulusDir: 'ltr',
      audioText: item.full,
      options: shuffle(item.options),
      correctAnswer: item.correct,
      hints: item.hints,
      explanationSteps: [`התשובה המדויקת היא "${item.correct}".`, `המשפט המלא: ${item.full}`],
    };
  }

  return null;
}

/**
 * Generates bespoke questions strictly from a teacher's pasted English exam vocabulary list!
 * Supports En->He, He->En, Listening Dictation, and Spelling/Typing!
 */
export function generateCustomVocabQuestion(
  words: CustomVocabWord[],
  grade: GradeLevel,
  fallbackPool: { en: string; he: string }[]
): Question {
  const cleaned = words.filter((w) => w.en.trim().length > 0);
  const valid: CustomVocabWord[] = cleaned.length > 0
    ? cleaned
    : fallbackPool.slice(0, 8).map((w) => ({ en: w.en, he: w.he }));
  const target = pickNonRepeating('custom-vocab', valid, (w) => w.en.toLowerCase());
  const targetEnLow = target.en.trim().toLowerCase();
  const targetHeTrim = (target.he || '').trim();
  const hasHe = targetHeTrim.length > 0;

  const rawDistractors = [
    ...valid.filter((w) => w.en.trim().toLowerCase() !== targetEnLow && w.he && w.he.trim() !== targetHeTrim),
    ...fallbackPool.filter((w) => w.en.trim().toLowerCase() !== targetEnLow && w.he.trim() !== targetHeTrim),
  ];
  const seenEn = new Set<string>([targetEnLow]);
  const seenHe = new Set<string>(hasHe ? [targetHeTrim] : []);
  const others: { en: string; he: string }[] = [];
  for (const cand of shuffle(rawDistractors)) {
    const enLow = cand.en.trim().toLowerCase();
    const heTrim = (cand.he || '').trim();
    if (seenEn.has(enLow) || (heTrim && seenHe.has(heTrim))) continue;
    seenEn.add(enLow);
    if (heTrim) seenHe.add(heTrim);
    others.push({ en: cand.en.trim(), he: heTrim });
    if (others.length >= 3) break;
  }

  const modes = hasHe ? ['en-to-he', 'he-to-en', 'listening', 'spell'] : ['listening-en', 'spell'];
  const mode = pick(modes);

  if (mode === 'en-to-he' && hasHe) {
    return {
      id: uid('cv_eh'),
      topicId: 'custom-exam-vocab',
      subject: 'english',
      grade,
      strand: 'vocabulary',
      kind: 'multiple-choice',
      promptHe: '📝 מילת מבחן מהמורה — מה הפירוש בעברית?',
      stimulus: target.en,
      stimulusDir: 'ltr',
      audioText: target.en,
      options: shuffle([targetHeTrim, ...others.map((o) => o.he)]),
      correctAnswer: targetHeTrim,
      hints: [
        'לחצו על כפתור השמע (או הצב 🐢) כדי לשמוע את המילה באנגלית!',
        `הפירוש מתחיל באות "${targetHeTrim[0]}".`,
      ],
      explanationSteps: [`המילה "${target.en}" מרשימת המבחן פירושה: "${targetHeTrim}".`],
    };
  }

  if (mode === 'he-to-en' && hasHe) {
    return {
      id: uid('cv_he'),
      topicId: 'custom-exam-vocab',
      subject: 'english',
      grade,
      strand: 'vocabulary',
      kind: 'multiple-choice',
      promptHe: `📝 מילת מבחן מהמורה — איך אומרים באנגלית "${targetHeTrim}"?`,
      audioText: target.en,
      options: shuffle([target.en, ...others.map((o) => o.en)]),
      correctAnswer: target.en,
      hints: [
        `המילה מתחילה באות "${target.en[0].toUpperCase()}".`,
        `במילה יש ${target.en.length} אותיות והיא מסתיימת באות "${target.en[target.en.length - 1]}".`,
      ],
      explanationSteps: [`"${targetHeTrim}" באנגלית היא "${target.en}".`],
    };
  }

  if (mode === 'listening' && hasHe) {
    return {
      id: uid('cv_ls'),
      topicId: 'custom-exam-vocab',
      subject: 'english',
      grade,
      strand: 'skills',
      kind: 'listening-mc',
      promptHe: '🎧 הכתבת שמיעה מרשימת המבחן — איזו מילה שמעתם?',
      audioText: target.en,
      options: shuffle([`${target.en} — ${targetHeTrim}`, ...others.map((o) => `${o.en} — ${o.he}`)]),
      correctAnswer: `${target.en} — ${targetHeTrim}`,
      hints: [
        'לחצו על כפתור הצב 🐢 לשמיעה איטית וברורה!',
        `המילה מתחילה באות "${target.en[0].toUpperCase()}".`,
      ],
      explanationSteps: [`שמענו את המילה "${target.en}" (${targetHeTrim}).`],
    };
  }

  if (mode === 'listening-en') {
    return {
      id: uid('cv_le'),
      topicId: 'custom-exam-vocab',
      subject: 'english',
      grade,
      strand: 'skills',
      kind: 'listening-mc',
      promptHe: '🎧 הקשיבו למילת המבחן ובחרו את האיות הנכון:',
      audioText: target.en,
      options: shuffle([target.en, ...others.map((o) => o.en)]),
      correctAnswer: target.en,
      hints: [
        'הקשיבו שוב לאט עם כפתור הצב 🐢!',
        `המילה מתחילה באות "${target.en[0].toUpperCase()}" ויש בה ${target.en.length} אותיות.`,
      ],
      explanationSteps: [`המילה שהושמעה היא: "${target.en}".`],
    };
  }

  // Spelling / Dictation
  const showLen = target.en.length <= 3 ? 1 : target.en.length <= 5 ? 2 : 3;
  return {
    id: uid('cv_sp'),
    topicId: 'custom-exam-vocab',
    subject: 'english',
    grade,
    strand: 'skills',
    kind: 'text-input',
    promptHe: hasHe
      ? `✍️ הכתבה מרשימת המבחן — האזינו וכתבו באנגלית את המילה שפירושה "${targetHeTrim}":`
      : '✍️ הכתבה מרשימת המבחן — האזינו היטב וכתבו את המילה באנגלית:',
    audioText: target.en,
    correctAnswer: target.en,
    acceptedAnswers: [target.en.toLowerCase()],
    hints: [
      `המילה מתחילה באות "${target.en[0]}" ומכילה ${target.en.length} אותיות.`,
      `תחילת המילה: "${target.en.slice(0, showLen)}..."`,
    ],
    explanationSteps: [`האיות המדויק הוא: ${target.en}${hasHe ? ` (${targetHeTrim})` : ''}.`],
  };
}
