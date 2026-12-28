import type { CustomVocabWord, GradeLevel, Question, QuestionDifficulty } from '../types';
import { pickNonRepeating } from '../utils/antiRepeat';

let exSeq = 1;
const uid = (p: string) => `${p}_${Date.now().toString(36)}_${exSeq++}`;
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

/** Additional English vocabulary words (Grades 3–7), deduplicated against BASE_ENGLISH_VOCAB_LIST */
export const EXTRA_ENGLISH_VOCAB: ExtraVocabEntry[] = [
  // Grade 3 & 4 (Everyday life, home, animals, school, colors, food, days, numbers)
  { en: 'school', he: 'בית ספר', sentence: 'I walk to school every morning.', grade: 4, category: 'בית ספר' },
  { en: 'pencil', he: 'עיפרון', sentence: 'Please sharpen your yellow pencil.', grade: 4, category: 'בית ספר' },
  { en: 'eraser', he: 'מחק', sentence: 'Can I borrow your eraser?', grade: 4, category: 'בית ספר' },
  { en: 'ruler', he: 'סרגל', sentence: 'Use a ruler to draw a straight line.', grade: 4, category: 'בית ספר' },
  { en: 'backpack', he: 'תיק גב', sentence: 'My backpack is blue and easy to carry.', grade: 4, category: 'בית ספר' },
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
  { en: 'clock', he: 'שעון', sentence: "The clock on the wall shows eight o'clock.", grade: 4, category: 'זמן' },
  { en: 'evening', he: 'ערב', sentence: 'We eat dinner together in the evening.', grade: 4, category: 'זמן' },
  { en: 'night', he: 'לילה', sentence: 'Good night and sweet dreams!', grade: 4, category: 'זמן' },
  { en: 'happy', he: 'שמח', sentence: 'I feel happy when I help a friend.', grade: 4, category: 'תארים' },
  { en: 'kind', he: 'טוב לב', sentence: 'Kind words make everyone smile.', grade: 4, category: 'ערכים' },
  { en: 'tall', he: 'גבוה', sentence: 'That palm tree is very tall.', grade: 4, category: 'תארים' },
  { en: 'fast', he: 'מהיר', sentence: 'The train to Jerusalem is very fast.', grade: 4, category: 'תארים' },
  { en: 'clean', he: 'נקי', sentence: 'Keep your hands clean before meals.', grade: 4, category: 'תארים' },
  { en: 'smile', he: 'חיוך / לחייך', sentence: 'A warm smile brightens the whole day.', grade: 4, category: 'ערכים' },
  { en: 'music', he: 'מוזיקה', sentence: 'We listen to happy music on Friday.', grade: 4, category: 'תחביבים' },
  { en: 'draw', he: 'לצייר', sentence: 'I like to draw trees and houses.', grade: 4, category: 'פעלים' },
  { en: 'read', he: 'לקרוא', sentence: 'We read a new story before bed.', grade: 4, category: 'פעלים' },
  { en: 'write', he: 'לכתוב', sentence: 'Write your name at the top of the page.', grade: 4, category: 'פעלים' },
  { en: 'jump', he: 'לקפוץ', sentence: 'The children jump rope in the yard.', grade: 4, category: 'פעלים' },
  // Grade 4 Days of the Week
  { en: 'Sunday', he: 'יום ראשון', sentence: 'In Israel, the school week starts on Sunday.', grade: 4, category: 'ימי השבוע' },
  { en: 'Monday', he: 'יום שני', sentence: 'The day right after Sunday is Monday.', grade: 4, category: 'ימי השבוע' },
  { en: 'Tuesday', he: 'יום שלישי', sentence: 'Tuesday comes between Monday and Wednesday.', grade: 4, category: 'ימי השבוע' },
  { en: 'Wednesday', he: 'יום רביעי', sentence: 'Wednesday is right in the middle of the week.', grade: 4, category: 'ימי השבוע' },
  { en: 'Thursday', he: 'יום חמישי', sentence: 'Thursday is the day right before Friday.', grade: 4, category: 'ימי השבוע' },
  { en: 'Friday', he: 'יום שישי', sentence: 'Families bake challah for Shabbat on Friday.', grade: 4, category: 'ימי השבוע' },
  { en: 'Saturday', he: 'שבת', sentence: 'Shabbat is celebrated every Saturday.', grade: 4, category: 'ימי השבוע' },
  // Grade 4 Basic Numbers & Tens
  { en: 'three', he: 'שלוש (3)', sentence: 'A triangle always has three sides.', grade: 4, category: 'מספרים' },
  { en: 'four', he: 'ארבע (4)', sentence: 'A square always has four equal sides.', grade: 4, category: 'מספרים' },
  { en: 'five', he: 'חמש (5)', sentence: 'Every hand has five fingers.', grade: 4, category: 'מספרים' },
  { en: 'seven', he: 'שבע (7)', sentence: 'There are seven days in one week.', grade: 4, category: 'מספרים' },
  { en: 'eight', he: 'שמונה (8)', sentence: 'An octopus has eight long arms.', grade: 4, category: 'מספרים' },
  { en: 'ten', he: 'עשר (10)', sentence: 'Two hands together have ten fingers.', grade: 4, category: 'מספרים' },
  { en: 'twelve', he: 'שתים עשרה (12)', sentence: 'There are twelve months in a full year.', grade: 4, category: 'מספרים' },
  { en: 'twenty', he: 'עשרים (20)', sentence: 'Ten plus ten equals twenty.', grade: 4, category: 'מספרים' },
  { en: 'thirty', he: 'שלושים (30)', sentence: 'Half an hour is thirty minutes.', grade: 4, category: 'מספרים' },
  { en: 'forty', he: 'ארבעים (40)', sentence: 'Four times ten equals forty.', grade: 4, category: 'מספרים' },
  { en: 'fifty', he: 'חמישים (50)', sentence: 'Half of one hundred is fifty.', grade: 4, category: 'מספרים' },
  { en: 'hundred', he: 'מאה (100)', sentence: 'One meter has one hundred centimeters.', grade: 4, category: 'מספרים' },
  // Grade 4 Common Colors
  { en: 'red', he: 'אדום', sentence: 'A ripe strawberry is bright red.', grade: 4, category: 'צבעים' },
  { en: 'blue', he: 'כחול', sentence: 'On a clear day, the sky is blue.', grade: 4, category: 'צבעים' },
  { en: 'green', he: 'ירוק', sentence: 'Fresh grass in the park is green.', grade: 4, category: 'צבעים' },
  { en: 'yellow', he: 'צהוב', sentence: 'A ripe lemon is bright yellow.', grade: 4, category: 'צבעים' },
  { en: 'white', he: 'לבן', sentence: 'Fresh winter snow on Mount Hermon is white.', grade: 4, category: 'צבעים' },
  { en: 'black', he: 'שחור', sentence: 'The night sky without clouds looks black.', grade: 4, category: 'צבעים' },
  { en: 'purple', he: 'סגול', sentence: 'Eggplants and ripe vineyard grapes are purple.', grade: 4, category: 'צבעים' },
  { en: 'brown', he: 'חום', sentence: 'The strong trunk of an oak tree is brown.', grade: 4, category: 'צבעים' },

  // Grade 5 (School subjects, travel, routines, Israel nature, adjectives, verbs)
  { en: 'afternoon', he: 'אחר הצהריים', sentence: 'I finish my homework in the afternoon.', grade: 5, category: 'זמן' },
  { en: 'weekend', he: 'סוף שבוע', sentence: 'We visit our grandparents on the weekend.', grade: 5, category: 'זמן' },
  { en: 'yesterday', he: 'אתמול', sentence: 'Yesterday we went on a trip to the forest.', grade: 5, category: 'זמן' },
  { en: 'tomorrow', he: 'מחר', sentence: 'Tomorrow our class will plant flowers.', grade: 5, category: 'זמן' },
  { en: 'always', he: 'תמיד', sentence: 'She always speaks politely to teachers.', grade: 5, category: 'תדירות' },
  { en: 'sometimes', he: 'לפעמים', sentence: 'Sometimes we play chess after dinner.', grade: 5, category: 'תדירות' },
  { en: 'usually', he: 'בדרך כלל', sentence: "I usually wake up at seven o'clock.", grade: 5, category: 'תדירות' },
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
  { en: 'light', he: 'אור', sentence: 'Turn on the light before reading in the evening.', grade: 5, category: 'בית' },
  { en: 'share', he: 'לחלוק / לשתף', sentence: 'It feels wonderful to share with others.', grade: 5, category: 'ערכים' },
  { en: 'invite', he: 'להזמין', sentence: 'We invite guests to our Shabbat table.', grade: 5, category: 'ערכים' },
  { en: 'build', he: 'לבנות', sentence: 'Let us build a tall tower from wooden blocks.', grade: 5, category: 'פעלים' },
  { en: 'carry', he: 'לסחוב / לשאת', sentence: 'I helped Mom carry the grocery bags.', grade: 5, category: 'פעלים' },
  { en: 'choose', he: 'לבחור', sentence: 'You can choose your favorite book to read.', grade: 5, category: 'פעלים' },
  { en: 'collect', he: 'לאסוף', sentence: 'We collect old books for the library.', grade: 5, category: 'פעלים' },
  { en: 'listen', he: 'להקשיב', sentence: 'Listen carefully to the melody.', grade: 5, category: 'פעלים' },

  // Grade 6 (Ministry Band I Core Vocabulary — zero duplicates with BASE_ENGLISH_VOCAB_LIST)
  { en: 'ability', he: 'יכולת', sentence: 'Every student has the ability to succeed.', grade: 6, category: 'Band I' },
  { en: 'adventure', he: 'הרפתקה', sentence: 'Exploring the Judean hills was a real adventure.', grade: 6, category: 'Band I' },
  { en: 'attention', he: 'תשומת לב', sentence: 'Please pay attention to the instructions.', grade: 6, category: 'Band I' },
  { en: 'balance', he: 'איזון', sentence: 'Good sleep and study create a healthy balance.', grade: 6, category: 'Band I' },
  { en: 'believe', he: 'להאמין', sentence: 'Believe in yourself and keep trying!', grade: 6, category: 'Band I' },
  { en: 'benefit', he: 'תועלת / יתרון', sentence: 'Walking to school is a great benefit for health.', grade: 6, category: 'Band I' },
  { en: 'celebrate', he: 'לחגוג', sentence: 'We celebrate holidays with songs and joy.', grade: 6, category: 'Band I' },
  { en: 'communicate', he: 'לתקשר', sentence: 'English helps people communicate around the world.', grade: 6, category: 'Band I' },
  { en: 'compare', he: 'להשוות', sentence: 'Compare the two maps to find the shortest path.', grade: 6, category: 'Band I' },
  { en: 'consider', he: 'לשקול / להתחשב', sentence: 'Always consider your friends before deciding.', grade: 6, category: 'Band I' },
  { en: 'continue', he: 'להמשיך', sentence: 'Take a short break and then continue studying.', grade: 6, category: 'Band I' },
  { en: 'create', he: 'ליצור', sentence: 'Students create posters about saving water.', grade: 6, category: 'Band I' },
  { en: 'describe', he: 'לתאר', sentence: 'Can you describe your favorite place in Israel?', grade: 6, category: 'Band I' },
  { en: 'develop', he: 'לפתח', sentence: 'Reading daily helps you develop strong skills.', grade: 6, category: 'Band I' },
  { en: 'effort', he: 'מאמץ', sentence: 'Steady effort brings wonderful results.', grade: 6, category: 'Band I' },
  { en: 'energy', he: 'אנרגיה', sentence: 'Solar panels make clean energy from sunlight.', grade: 6, category: 'Band I' },
  { en: 'example', he: 'דוגמה', sentence: 'The teacher wrote a clear example on the board.', grade: 6, category: 'Band I' },
  { en: 'experience', he: 'חוויה / ניסיון', sentence: 'Visiting Masada was an amazing experience.', grade: 6, category: 'Band I' },
  { en: 'explain', he: 'להסביר', sentence: 'Could you explain this math rule again?', grade: 6, category: 'Band I' },
  { en: 'favorite', he: 'אהוב / מועדף', sentence: 'What is your favorite subject at school?', grade: 6, category: 'Band I' },
  { en: 'focus', he: 'להתמקד / ריכוז', sentence: 'A quiet desk helps me focus on my work.', grade: 6, category: 'Band I' },
  { en: 'future', he: 'עתיד', sentence: 'We plant trees today for a greener future.', grade: 6, category: 'Band I' },
  { en: 'goal', he: 'מטרה / יעד', sentence: 'Her goal is to read ten books this year.', grade: 6, category: 'Band I' },
  { en: 'honest', he: 'ישר / כן', sentence: "Being honest earns everyone's trust.", grade: 6, category: 'Band I' },
  { en: 'imagine', he: 'לדמיין', sentence: 'Imagine standing on top of Mount Masada.', grade: 6, category: 'Band I' },
  { en: 'include', he: 'לכלול', sentence: 'Make sure to include every friend in the game.', grade: 6, category: 'Band I' },
  { en: 'information', he: 'מידע', sentence: 'We found useful information in the encyclopedia.', grade: 6, category: 'Band I' },
  { en: 'instead', he: 'במקום', sentence: 'Walk to the park instead of taking the car.', grade: 6, category: 'Band I' },
  { en: 'invent', he: 'להמציא', sentence: 'She wants to invent a robot that waters plants.', grade: 6, category: 'Band I' },
  { en: 'message', he: 'הודעה / מסר', sentence: 'Dad left a kind message on the table.', grade: 6, category: 'Band I' },
  { en: 'nature', he: 'טבע', sentence: 'We enjoy hiking in nature during spring.', grade: 6, category: 'Band I' },
  { en: 'necessary', he: 'הכרחי / נחוץ', sentence: 'A hat and water are necessary for a desert hike.', grade: 6, category: 'Band I' },
  { en: 'notice', he: 'להבחין / לשים לב', sentence: 'Did you notice the rainbow after the shower?', grade: 6, category: 'Band I' },
  { en: 'opinion', he: 'דעה', sentence: 'Everyone can share their opinion respectfully.', grade: 6, category: 'Band I' },
  { en: 'opportunity', he: 'הזדמנות', sentence: 'This trip is a great opportunity to learn.', grade: 6, category: 'Band I' },
  { en: 'organize', he: 'לארגן', sentence: 'Let us organize the bookshelf by topic.', grade: 6, category: 'Band I' },
  { en: 'patient', he: 'סבלני', sentence: 'Be patient while learning a new skill.', grade: 6, category: 'Band I' },
  { en: 'planet', he: 'כוכב לכת', sentence: 'Earth is the third planet from the sun.', grade: 6, category: 'Band I' },
  { en: 'possible', he: 'אפשרי', sentence: 'With steady effort, great progress is possible.', grade: 6, category: 'Band I' },
  { en: 'prepare', he: 'להכין / להתכונן', sentence: 'We prepare our home carefully before Shabbat.', grade: 6, category: 'Band I' },
  { en: 'proud', he: 'גאה', sentence: 'Your parents are very proud of your hard work.', grade: 6, category: 'Band I' },
  { en: 'respect', he: 'כבוד / לכבד', sentence: 'We show respect to grandparents and teachers.', grade: 6, category: 'Band I' },
  { en: 'succeed', he: 'להצליח', sentence: 'If you keep practicing, you will succeed!', grade: 6, category: 'Band I' },
  { en: 'suggest', he: 'להציע', sentence: 'I suggest we visit the museum on Sunday.', grade: 6, category: 'Band I' },
  { en: 'support', he: 'לתמוך / תמיכה', sentence: 'Good friends always support each other.', grade: 6, category: 'Band I' },
  { en: 'surprise', he: 'הפתעה', sentence: 'We planned a happy birthday surprise.', grade: 6, category: 'Band I' },
  { en: 'tradition', he: 'מסורת', sentence: 'Lighting candles on Friday is a precious tradition.', grade: 6, category: 'Band I' },
  { en: 'valuable', he: 'בעל ערך', sentence: 'Grandpa gave us valuable advice about kindness.', grade: 6, category: 'Band I' },
  { en: 'volunteer', he: 'להתנדב / מתנדב', sentence: 'Many students volunteer to pack food baskets.', grade: 6, category: 'Band I' },

  // Grade 7 (Band II Enrichment)
  { en: 'achieve', he: 'להשיג / להגשים', sentence: 'You can achieve high goals step by step.', grade: 7, category: 'Band II' },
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
    subSkill?: 'detail' | 'main-idea' | 'inference' | 'vocab-in-context';
  }[];
}

/** Additional Reading Comprehension passages (Grades 4–7) with Detail, Main Idea & Inference questions */
export const EXTRA_READING_SETS: ExtraReadingSet[] = [
  {
    topicId: 'eng-reading-4',
    grade: 4,
    title: 'The Lost Pencil Case',
    paragraphs: [
      'On Tuesday morning, Noa found a green pencil case near the school gate. Inside were three pencils, an eraser, and a small blue ruler.',
      'Noa saw the name "Yael" written inside. She ran to Yael\'s classroom and returned it before the bell rang. Yael smiled and said, "Thank you so much! You saved my math lesson!"',
    ],
    questions: [
      {
        subSkill: 'detail',
        promptHe: 'איפה מצאה נועה את הקלמר הירוק?',
        options: ['ליד שער בית הספר', 'בתוך הספרייה', 'בגינה בבית', 'על האוטובוס'],
        correct: 'ליד שער בית הספר',
        hints: ['חפשו את המילים "found a green pencil case" בפסקה הראשונה.', 'near the school gate = ליד שער בית הספר.'],
        steps: ['כתוב: "Noa found a green pencil case near the school gate."'],
      },
      {
        subSkill: 'detail',
        promptHe: 'איך ידעה נועה למי שייך הקלמר?',
        options: ['השם "יעל" היה כתוב בפנים', 'המורה אמרה לה', 'יעל בכתה בחצר', 'היה ציור של פרפר'],
        correct: 'השם "יעל" היה כתוב בפנים',
        hints: ['קראו את המשפט הראשון של הפסקה השנייה.', 'the name "Yael" written inside.'],
        steps: ['כתוב: "Noa saw the name Yael written inside."'],
      },
      {
        subSkill: 'inference',
        promptHe: 'איזה שיעור עמדה יעל להתחיל?',
        options: ['חשבון', 'אנגלית', 'ספורט', 'מוזיקה'],
        correct: 'חשבון',
        hints: ['בדקו מה יעל אמרה במשפט האחרון!', 'math lesson = שיעור חשבון.'],
        steps: ['יעל אמרה: "You saved my math lesson!"'],
      },
    ],
  },
  {
    topicId: 'eng-reading-4',
    grade: 4,
    title: "Grandpa's Lemon Tree",
    paragraphs: [
      'My grandpa has a big lemon tree in his sunny backyard. Every winter, bright yellow lemons grow on its green branches.',
      'On Friday afternoon, my cousins and I pick five fresh lemons. Grandma uses them to make cold lemonade for our whole family.',
    ],
    questions: [
      {
        subSkill: 'detail',
        promptHe: 'באיזו עונה גדלים הלימונים הצהובים על העץ של סבא?',
        options: ['בחורף', 'בקיץ', 'רק באביב', 'בסתיו'],
        correct: 'בחורף',
        hints: ['קראו את המשפט השני בפסקה הראשונה.', 'Every winter = בכל חורף.'],
        steps: ['כתוב: "Every winter, bright yellow lemons grow on its green branches."'],
      },
      {
        subSkill: 'detail',
        promptHe: 'מה סבתא מכינה מהלימונים?',
        options: ['לימונדה קרה', 'עוגת שוקולד', 'מרק ירקות', 'ריבת תותים'],
        correct: 'לימונדה קרה',
        hints: ['בדקו את המשפט האחרון בקטע.', 'cold lemonade = לימונדה קרה.'],
        steps: ['כתוב: "Grandma uses them to make cold lemonade for our whole family."'],
      },
      {
        subSkill: 'detail',
        promptHe: 'כמה לימונים קוטפים הילדים ביום שישי אחר הצהריים?',
        options: ['חמישה', 'שניים', 'עשרה', 'אחד'],
        correct: 'חמישה',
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
      "During Chol HaMoed, Eliav's family woke up early and drove to Ein Gedi near the Dead Sea. The desert mountains looked golden in the morning sun.",
      'Along the shady water trail, they saw three ibexes climbing the steep rocks and listened to a cool waterfall. They remembered to carry plenty of water and wear hats.',
    ],
    questions: [
      {
        subSkill: 'detail',
        promptHe: 'ליד איזה ים נמצא עין גדי לפי הקטע?',
        options: ['ים המלח', 'הים התיכון', 'הכינרת', 'ים סוף'],
        correct: 'ים המלח',
        hints: ['חפשו את המילים "near the..." במשפט הראשון.', 'Dead Sea = ים המלח.'],
        steps: ['כתוב: "drove to Ein Gedi near the Dead Sea."'],
      },
      {
        subSkill: 'detail',
        promptHe: 'איזה בעלי חיים ראתה המשפחה מטפסים על הסלעים?',
        options: ['שלושה יעלים', 'גמלים', 'דולפינים', 'אריות'],
        correct: 'שלושה יעלים',
        hints: ['קראו את תחילת הפסקה השנייה.', 'three ibexes = שלושה יעלים.'],
        steps: ['כתוב: "they saw three ibexes climbing the steep rocks."'],
      },
      {
        subSkill: 'inference',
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
        subSkill: 'detail',
        promptHe: 'מי הקים את גמ״ח המשחקים בבית הספר?',
        options: ['תלמידי כיתות ד׳ וה׳', 'רק ההורים', 'נהגי האוטובוס', 'ילדי הגן'],
        correct: 'תלמידי כיתות ד׳ וה׳',
        hints: ['קראו את המילים הראשונות בקטע.', 'Fourth and fifth graders = תלמידי כיתות ד׳ וה׳.'],
        steps: ['כתוב: "Fourth and fifth graders in Ariel started a special Toy Gemach."'],
      },
      {
        subSkill: 'detail',
        promptHe: 'לכמה זמן אפשר לשאול משחק מהגמ״ח?',
        options: ['לשבוע אחד בחינם', 'ליום אחד', 'לחודש שלם', 'לשנה'],
        correct: 'לשבוע אחד בחינם',
        hints: ['חפשו "borrow a game" בפסקה השנייה.', 'for a week for free = לשבוע בחינם.'],
        steps: ['כתוב: "any child can borrow a game for a week for free."'],
      },
      {
        subSkill: 'inference',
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
        subSkill: 'detail',
        promptHe: 'כמה ימי שמש בערך יש בישראל בכל שנה?',
        options: ['יותר מ-300 ימים', 'פחות מ-100 ימים', 'בדיוק 50 ימים', 'כ-150 ימים'],
        correct: 'יותר מ-300 ימים',
        hints: ['קראו את המשפט הראשון.', 'over three hundred sunny days = מעל 300 ימי שמש.'],
        steps: ['כתוב: "Israel receives over three hundred sunny days every year."'],
      },
      {
        subSkill: 'inference',
        promptHe: 'מה היתרון הגדול של אנרגיה סולארית לעומת פחם ונפט?',
        options: ['היא לא מזהמת את האוויר', 'היא עובדת רק בחורף', 'היא יוצרת שלג', 'היא זקוקה לנהרות'],
        correct: 'היא לא מזהמת את האוויר',
        hints: ['חפשו את המילה "pollute" בפסקה השנייה.', 'does not pollute the air = לא מזהמת את האוויר.'],
        steps: ['כתוב: "Unlike coal or oil, solar energy does not pollute the air."'],
      },
      {
        subSkill: 'detail',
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
        subSkill: 'detail',
        promptHe: 'באילו שתי עונות חולפות הציפורים הנודדות מעל ישראל?',
        options: ['בסתיו ובאביב', 'בקיץ ובחורף', 'רק בחורף', 'רק בקיץ'],
        correct: 'בסתיו ובאביב',
        hints: ['בדקו את תחילת המשפט הראשון.', 'autumn and spring = סתיו ואביב.'],
        steps: ['כתוב: "Twice a year, in autumn and spring."'],
      },
      {
        subSkill: 'inference',
        promptHe: 'למה הציפורים נודדות בין אירופה לאפריקה?',
        options: ['כדי למצוא מזג אוויר חם ומספיק מזון', 'כדי לבקר במוזיאונים', 'כי הן אוהבות שלג', 'כדי לשחות בים המלח'],
        correct: 'כדי למצוא מזג אוויר חם ומספיק מזון',
        hints: ['קראו את סוף הפסקה הראשונה.', 'to find warm weather and enough food.'],
        steps: ['כתוב: "to find warm weather and enough food."'],
      },
      {
        subSkill: 'detail',
        promptHe: 'איזו תחנת עצירה מפורסמת בצפון ישראל מוזכרת בקטע?',
        options: ['עמק החולה', 'מצדה', 'אילת', 'מדבר יהודה'],
        correct: 'עמק החולה',
        hints: ['בדקו את המשפט הראשון בפסקה השנייה.', 'The Hula Valley = עמק החולה.'],
        steps: ['כתוב: "The Hula Valley in northern Israel is a famous resting stop."'],
      },
    ],
  },
  {
    topicId: 'eng-reading-6',
    grade: 6,
    title: 'The School Rooftop Garden',
    paragraphs: [
      'Last autumn, sixth-grade students at Keshet School noticed that the flat roof above their science room was empty all day. With help from their science teacher and a local gardener, they decided to turn the unused space into a green rooftop garden.',
      'Every morning before the first bell, small teams took turns watering tomatoes, basil, and mint in recycled wooden boxes. By spring, the garden produced enough fresh herbs and vegetables for the school kitchen and for weekly baskets given to elderly neighbors. Even students who once disliked science started bringing notebooks to measure how fast each plant grew.',
    ],
    questions: [
      {
        subSkill: 'main-idea',
        promptHe: 'מהו הרעיון המרכזי (Main Idea) של הקטע?',
        options: [
          'תלמידי כיתה ו׳ הפכו גג ריק לגינה ירוקה שמלמדת ותורמת לקהילה',
          'איך בונים ארגזי עץ חדשים בבית הספר',
          'מדוע עגבניות גדלות רק בחורף',
          'למה כדאי להגיע לבית הספר אחרי הצלצול',
        ],
        correct: 'תלמידי כיתה ו׳ הפכו גג ריק לגינה ירוקה שמלמדת ותורמת לקהילה',
        hints: ['חשבו על התמונה הכוללת של שתי הפסקאות יחד — מה עשו התלמידים ומה יצא מזה?', 'הם הקימו גינת גג שמשלבת למידה, ירקות טריים ועזרה לשכנים מבוגרים.'],
        steps: ['הקטע מתאר כיצד תלמידי כיתה ו׳ הפכו גג לא מנוצל לגינה ירוקה התורמת למטבח, לשכנים וללימודי המדעים.'],
      },
      {
        subSkill: 'detail',
        promptHe: 'מתי השקו התלמידים את הצמחים בגינה?',
        options: ['בכל בוקר לפני הצלצול הראשון', 'בכל ערב אחרי ארוחת הערב', 'רק בימי שישי בצהריים', 'פעם בחודש בשיעור מדעים'],
        correct: 'בכל בוקר לפני הצלצול הראשון',
        hints: ['בדקו את תחילת הפסקה השנייה.', 'Every morning before the first bell...'],
        steps: ['כתוב בפסקה השנייה: "Every morning before the first bell, small teams took turns watering..."'],
      },
      {
        subSkill: 'inference',
        promptHe: 'מה אפשר להסיק (Inference) מהמשפט האחרון בקטע?',
        options: [
          'שהעבודה המעשית בגינה גרמה גם לתלמידים שפחות אהבו מדעים להתעניין וללמוד בהתלהבות',
          'שהתלמידים הפסיקו ללמוד מדעים בכיתה',
          'שאי אפשר למדוד צמיחה של צמחים במחברת',
          'שרק הגנן המקומי טיפל בצמחים באביב',
        ],
        correct: 'שהעבודה המעשית בגינה גרמה גם לתלמידים שפחות אהבו מדעים להתעניין וללמוד בהתלהבות',
        hints: ['קראו שוב את המשפט האחרון: "Even students who once disliked science started bringing notebooks..."', 'אם הם מביאים מחברות מרצונם למדוד צמיחה, מה זה אומר על היחס שלהם למדעים?'],
        steps: ['מהמשפט האחרון ניתן להסיק שהגינה הפכה את המדעים למוחשיים ומרתקים גם עבור תלמידים שבעבר פחות אהבו את המקצוע.'],
      },
    ],
  },
  {
    topicId: 'eng-reading-6',
    grade: 6,
    title: 'A Bridge of Letters Across the Sea',
    paragraphs: [
      'At the beginning of the school year, sixth graders in Haifa started a pen-pal project with a Jewish day school in London. Because the two cities are far apart, the classes decided to exchange letters and short videos once every month.',
      'At first, many Israeli students felt shy about writing whole paragraphs in English. However, they soon realized that their new friends in London were just as curious about life in Israel, sunny winters, and hiking in the Galilee. By Passover, the students were writing longer letters without fear of making mistakes, proving that real communication matters more than perfection.',
    ],
    questions: [
      {
        subSkill: 'main-idea',
        promptHe: 'מהו הרעיון המרכזי (Main Idea) של הקטע?',
        options: [
          'קשר מכתבים עם חברים מלונדון עזר לתלמידים לצבור ביטחון ולהשתפר בכתיבה באנגלית',
          'ההבדל בין מזג האוויר בחיפה למזג האוויר באילת',
          'איך מצלמים סרטונים קצרים בבית הספר',
          'מדוע תלמידים בלונדון לא אוהבים לטייל בגליל',
        ],
        correct: 'קשר מכתבים עם חברים מלונדון עזר לתלמידים לצבור ביטחון ולהשתפר בכתיבה באנגלית',
        hints: ['קראו את ההתחלה ואת משפט הסיכום — מה התהליך שעברו התלמידים?', 'מהביישנות בהתחלה ועד לכתיבת מכתבים ארוכים בביטחון לקראת פסח.'],
        steps: ['הרעיון המרכזי הוא שההתכתבות האמיתית עם תלמידים מלונדון העניקה לתלמידים ביטחון ושיפרה את האנגלית שלהם.'],
      },
      {
        subSkill: 'detail',
        promptHe: 'באיזו תדירות החליפו שתי הכיתות מכתבים וסרטונים?',
        options: ['פעם אחת בכל חודש', 'בכל יום ראשון', 'פעמיים בשנה בלבד', 'בכל שבוע ביום שישי'],
        correct: 'פעם אחת בכל חודש',
        hints: ['חפשו בסוף הפסקה הראשונה את הביטוי "once every...".', 'once every month = פעם בחודש.'],
        steps: ['בסוף הפסקה הראשונה כתוב: "exchange letters and short videos once every month."'],
      },
      {
        subSkill: 'inference',
        promptHe: 'מה אפשר להסיק (Inference) על השינוי שחל אצל התלמידים מחיפה עד פסח?',
        options: [
          'שהם הבינו שתקשורת אמיתית והיכרות עם חברים חשובות יותר מכתיבה מושלמת בלי טעויות',
          'שהם עברו לכתוב בעברית בלבד',
          'שהם הפסיקו להתכתב כי זה היה קשה מדי',
          'שהמורה כתבה במקומם את כל המכתבים',
        ],
        correct: 'שהם הבינו שתקשורת אמיתית והיכרות עם חברים חשובות יותר מכתיבה מושלמת בלי טעויות',
        hints: ['בדקו את המילים האחרונות בקטע: "proving that real communication matters more than perfection."', 'כשהתלמידים הפסיקו לפחד מטעויות, הם הצליחו לכתוב פסקאות ארוכות יותר.'],
        steps: ['התלמידים גילו שהרצון לתקשר ולשתף גובר על החשש מטעויות, ולכן כתבו מכתבים ארוכים וטבעיים יותר.'],
      },
    ],
  },
  {
    topicId: 'eng-reading-6',
    grade: 6,
    title: 'Saving Water One Drop at a Time',
    paragraphs: [
      'In a dry country like Israel, every drop of fresh water is precious. Last month, a sixth-grade class in Modiin tested a simple idea: they checked every sink in their school and placed clear reminders beside the faucets.',
      'Within one week, the students noticed two dripping taps and asked the school caretaker to repair them right away. They also measured how much water flows when someone leaves a tap running while brushing teeth, and shared the surprising numbers at the weekly assembly. Soon, younger classes began reminding each other to close faucets tightly, showing how small daily habits create big change.',
    ],
    questions: [
      {
        subSkill: 'main-idea',
        promptHe: 'מהו המסר המרכזי (Main Idea) של הקטע?',
        options: [
          'הרגלים קטנים ויומיומיים של תלמידים יכולים להוביל לחיסכון גדול במים',
          'כיצד לתקן צנרת בבית בלי עזרה',
          'מדוע יש בישראל הרבה גשמים בקיץ',
          'איך בונים מערכת מים חדשה בעיר מודיעין',
        ],
        correct: 'הרגלים קטנים ויומיומיים של תלמידים יכולים להוביל לחיסכון גדול במים',
        hints: ['שימו לב למשפט הסיום שמסכם את כל הסיפור.', '"showing how small daily habits create big change."'],
        steps: ['הקטע מדגים כיצד בדיקת ברזים, מדידה פשוטה והרגלים קטנים יוצרים שינוי משמעותי בכל בית הספר.'],
      },
      {
        subSkill: 'detail',
        promptHe: 'מה עשו התלמידים כשמצאו שני ברזים מטפטפים?',
        options: [
          'ביקשו מאב הבית של בית הספר לתקן אותם מיד',
          'שמו דלי מתחת לברז והשאירו אותו פתוח',
          'סגרו את כל הכיורים בבית הספר לשבוע',
          'חיכו עד סוף השנה כדי לדווח על כך',
        ],
        correct: 'ביקשו מאב הבית של בית הספר לתקן אותם מיד',
        hints: ['קראו את המשפט הראשון של הפסקה השנייה.', 'asked the school caretaker to repair them right away.'],
        steps: ['כתוב: "asked the school caretaker to repair them right away."'],
      },
      {
        subSkill: 'inference',
        promptHe: 'מה אפשר להסיק (Inference) מכך שגם הכיתות הצעירות התחילו להזכיר זו לזו לסגור ברזים?',
        options: [
          'שהצגת הנתונים והדוגמה האישית של כיתה ו׳ השפיעו על שאר תלמידי בית הספר',
          'שהכיתות הצעירות לא שתו מים בבית הספר',
          'שהמנהלת הכריחה את הילדים לסגור ברזים',
          'שכל הברזים בבית הספר התקלקלו שוב',
        ],
        correct: 'שהצגת הנתונים והדוגמה האישית של כיתה ו׳ השפיעו על שאר תלמידי בית הספר',
        hints: ['מה קרה מיד אחרי שכיתה ו׳ הציגה את הנתונים המפתיעים במפקד השבועי?', 'התלמידים הצעירים אימצו את ההרגל מעצמם והתחילו להזכיר זה לזה!'],
        steps: ['מכך שהכיתות הצעירות אימצו את ההרגל מיד לאחר המפקד, מסיקים שהיוזמה של כיתה ו׳ שימשה דוגמה אישית משפיעה.'],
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
        subSkill: 'detail',
        promptHe: 'מה גרם לעץ האחד לגדול גבוה בהרבה משאר העצים?',
        options: ['דליפה זעירה בצינור מים ליד השורשים שלו', 'גשם שירד רק עליו', 'שמישהו השקה אותו בדבש', 'ששתלו אותו בחורף'],
        correct: 'דליפה זעירה בצינור מים ליד השורשים שלו',
        hints: ['חפשו את המילים "tiny leak" בפסקה הראשונה.', 'tiny leak in a water pipe right next to its roots.'],
        steps: ['שמחה בלאס גילה דליפה קטנה בצינור מים ליד שורשי העץ.'],
      },
      {
        subSkill: 'detail',
        promptHe: 'כמה מים חוסכת השקיה בטפטוף לפי הקטע?',
        options: ['עד חצי מכמות המים', 'רק אחוז אחד', 'פי עשרה יותר מים', 'אין חיסכון במים'],
        correct: 'עד חצי מכמות המים',
        hints: ['בדקו את סוף הפסקה השנייה.', 'saving up to half the water.'],
        steps: ['כתוב: "saving up to half the water."'],
      },
      {
        subSkill: 'vocab-in-context',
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
  { grade: 4, words: ['The', 'sun', 'is', 'bright.'], he: 'השמש בהירה.', tip: 'מתחילים ב-The sun ואחר כך is.' },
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

export function generateDynamicEnglishGrammar(
  topicId: string,
  subSkill?: string,
  difficulty: QuestionDifficulty = 'standard'
): Question | null {
  if (topicId === 'eng-be-pronouns-4') {
    const modePool =
      difficulty === 'basic'
        ? ['to-be-affirmative', 'articles-a-an', 'to-be-affirmative']
        : difficulty === 'challenge'
          ? ['to-be-negative', 'to-be-question', 'pronouns-possessive', 'articles-a-an']
          : ['to-be-affirmative', 'to-be-negative', 'to-be-question', 'articles-a-an', 'pronouns-possessive'];
    const mode = subSkill || pickNonRepeating(`dgr-mode-${topicId}-${difficulty}`, modePool, (m) => m);

    if (mode === 'articles-a-an') {
      const nouns = [
        { word: 'apple', art: 'an', rest: 'for a healthy snack' },
        { word: 'orange', art: 'an', rest: 'from the fruit bowl' },
        { word: 'umbrella', art: 'an', rest: 'for the rainy day' },
        { word: 'elephant', art: 'an', rest: 'at the nature park' },
        { word: 'interesting book', art: 'an', rest: 'from the library' },
        { word: 'yellow pencil', art: 'a', rest: 'on the classroom desk' },
        { word: 'blue backpack', art: 'a', rest: 'near the door' },
        { word: 'friendly dog', art: 'a', rest: 'in the green park' },
        { word: 'university student', art: 'a', rest: 'helping in our school' },
      ];
      const pool = difficulty === 'basic' ? nouns.slice(0, 7) : nouns;
      const item = pickNonRepeating('dgr_be_art', pool, (n) => n.word);
      const subj = pickNonRepeating('dgr_be_art_s', SINGULAR_PEOPLE, (p) => p.name);
      const full = `${subj.name} has ${item.art} ${item.word} ${item.rest}.`;
      return {
        id: uid('dgr_art'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'articles-a-an',
        difficulty,
        promptHe: 'בחרו a או an לפני שם העצם:',
        stimulus: `${subj.name} has _____ ${item.word} ${item.rest}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle(['a', 'an', 'are', 'is']),
        correctAnswer: item.art,
        hints: [
          `בדקו את הצליל הפותח של "${item.word}" — האם זה צליל תנועה (a, e, i, o, u) או עיצור?`,
          'לפני צליל תנועה משתמשים ב-an, ולפני צליל עיצור משתמשים ב-a!',
        ],
        explanationSteps: [`לפני "${item.word}" משתמשים ב-"${item.art}".`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'pronouns-possessive') {
      const items = [
        { subj: 'I', poss: 'my', rest: 'notebook is on the desk.', he: 'שלי' },
        { subj: 'Eliav', poss: 'his', rest: 'backpack is blue and tidy.', he: 'שלו' },
        { subj: 'Hodaya', poss: 'her', rest: 'drawing won a star today.', he: 'שלה' },
        { subj: 'We', poss: 'our', rest: 'classroom is bright and clean.', he: 'שלנו' },
        { subj: 'The students', poss: 'their', rest: 'books are ready for class.', he: 'שלהם' },
        { subj: 'Tamar', poss: 'her', rest: 'new umbrella is yellow.', he: 'שלה' },
        { subj: 'Daniel', poss: 'his', rest: 'favorite subject is science.', he: 'שלו' },
      ];
      const it = pickNonRepeating('dgr_be_poss', items, (x) => `${x.subj}-${x.poss}`);
      const capPoss = it.poss[0].toUpperCase() + it.poss.slice(1);
      const allPoss = ['My', 'His', 'Her', 'Our', 'Their'];
      const distractors = shuffle(allPoss.filter((p) => p !== capPoss)).slice(0, 3);
      const full = `${capPoss} ${it.rest}`;
      return {
        id: uid('dgr_poss'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'pronouns-possessive',
        difficulty,
        promptHe: `השלימו את כינוי השייכות המתאים ("${it.he}") לפי הגוף "${it.subj}":`,
        stimulus: `(${it.subj}) _____ ${it.rest}`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([capPoss, ...distractors]),
        correctAnswer: capPoss,
        hints: [
          `איזה כינוי שייכות מתאים ל-"${it.subj}" (פירוש: "${it.he}")?`,
          'זכרו: I → my, He → his, She → her, We → our, They → their!',
        ],
        explanationSteps: [`כינוי השייכות של "${it.subj}" הוא "${capPoss}" (${it.he}).`, `המשפט המלא: ${full}`],
      };
    }

    const adjs = [
      { en: 'happy today' },
      { en: 'at the library' },
      { en: 'ready for Shabbat' },
      { en: 'in the green garden' },
      { en: 'very helpful' },
      { en: 'excited about the trip' },
      { en: 'in the classroom now' },
    ];
    const adj = pickNonRepeating('dgr_be_adj', adjs, (a) => a.en);

    if (mode === 'to-be-negative') {
      const kind = pickNonRepeating('dgr_be_neg_k', ['I', 'sing', 'plur'] as const, (k) => k);
      const subj =
        kind === 'I'
          ? 'I'
          : kind === 'sing'
            ? pickNonRepeating('dgr_be_ns', SINGULAR_PEOPLE, (p) => p.name).name
            : pickNonRepeating('dgr_be_np', PLURAL_PEOPLE, (p) => p.name).name;
      const correct = kind === 'I' ? 'am not' : kind === 'sing' ? "isn't" : "aren't";
      const full = `${subj} ${correct} ${adj.en}.`;
      return {
        id: uid('dgr_ben'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'to-be-negative',
        difficulty,
        promptHe: 'השלימו את משפט השלילה ב-To Be (am not / isn\'t / aren\'t):',
        stimulus: `${subj} _____ ${adj.en}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle(['am not', "isn't", "aren't", "don't"]),
        correctAnswer: correct,
        hints: [
          'במשפטי To Be שוללים עם am not / isn\'t / aren\'t (לא עם don\'t)!',
          `בדקו האם הנושא "${subj}" הוא I, יחיד או רבים.`,
        ],
        explanationSteps: [`בשלילה של To Be עם "${subj}" משתמשים ב-"${correct}".`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'to-be-question') {
      const kind = pickNonRepeating('dgr_be_q_k', ['sing', 'plur'] as const, (k) => k);
      const subjObj =
        kind === 'sing'
          ? pickNonRepeating('dgr_be_qs', SINGULAR_PEOPLE, (p) => p.mid)
          : pickNonRepeating('dgr_be_qp', PLURAL_PEOPLE, (p) => p.mid);
      const correct = kind === 'sing' ? 'Is' : 'Are';
      const full = `${correct} ${subjObj.mid} ${adj.en}?`;
      return {
        id: uid('dgr_beq'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'to-be-question',
        difficulty,
        promptHe: 'השלימו את השאלה הנכונה עם To Be (Am / Is / Are):',
        stimulus: `_____ ${subjObj.mid} ${adj.en}?`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle(['Is', 'Are', 'Am', 'Do']),
        correctAnswer: correct,
        hints: [
          'בשאלה עם To Be (כשאין פועל פעולה ראשי) פותחים ב-Am / Is / Are!',
          `האם "${subjObj.mid}" הוא יחיד (Is) או רבים (Are)?`,
        ],
        explanationSteps: [`עם "${subjObj.mid}" השאלה נפתחת ב-"${correct}".`, `המשפט המלא: ${full}`],
      };
    }

    const kind = pickNonRepeating('dgr_be_k', ['I', 'sing', 'plur'] as const, (k) => k);
    const subj =
      kind === 'I'
        ? 'I'
        : kind === 'sing'
          ? pickNonRepeating('dgr_be_s', SINGULAR_PEOPLE, (p) => p.name).name
          : pickNonRepeating('dgr_be_p', PLURAL_PEOPLE, (p) => p.name).name;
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
      subSkill: 'to-be-affirmative',
      difficulty,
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
    const modePool =
      difficulty === 'basic'
        ? ['have-has-affirmative', 'there-is-are', 'can-cant']
        : difficulty === 'challenge'
          ? ['have-has-negative-q', 'can-cant', 'there-is-are', 'plurals']
          : ['have-has-affirmative', 'have-has-negative-q', 'can-cant', 'there-is-are', 'plurals'];
    const mode = subSkill || pickNonRepeating(`dgr-mode-${topicId}-${difficulty}`, modePool, (m) => m);

    const objs = [
      'a new notebook',
      'two bright lanterns',
      'an interesting book',
      'a big smile',
      'a blue backpack',
      'sweet apples',
    ];

    if (mode === 'have-has-negative-q') {
      const obj = pickNonRepeating('dgr_hcn_obj', objs, (o) => o);
      const isSing = pickNonRepeating('dgr_hcn_sp', ['sing', 'plur'] as const, (x) => x) === 'sing';
      const subjObj = isSing
        ? pickNonRepeating('dgr_hcn_s', SINGULAR_PEOPLE, (p) => p.name)
        : pickNonRepeating('dgr_hcn_p', PLURAL_PEOPLE, (p) => p.name);
      const isQ = difficulty === 'challenge' ? Math.random() < 0.5 : Math.random() < 0.4;
      if (isQ) {
        const correct = isSing ? 'Does' : 'Do';
        const full = `${correct} ${subjObj.mid} have ${obj}?`;
        return {
          id: uid('dgr_hcq'),
          topicId,
          subject: 'english',
          grade: 4,
          strand: 'grammar',
          kind: 'multiple-choice',
          subSkill: 'have-has-negative-q',
          difficulty,
          promptHe: 'השלימו את השאלה הנכונה עם have (Do / Does):',
          stimulus: `_____ ${subjObj.mid} have ${obj}?`,
          stimulusDir: 'ltr',
          audioText: full,
          options: shuffle(['Do', 'Does', 'Is', 'Are']),
          correctAnswer: correct,
          hints: [
            `הסתכלו על הנושא "${subjObj.mid}" — האם הוא יחיד (Does) או רבים (Do)?`,
            'בשביל לשאול "האם יש ל...?" עם have משתמשים ב-Do או Does!',
          ],
          explanationSteps: [`עם "${subjObj.mid}" שואלים: ${correct} ${subjObj.mid} have...?`, `המשפט המלא: ${full}`],
        };
      }
      const correct = isSing ? "doesn't have" : "don't have";
      const full = `${subjObj.name} ${correct} ${obj}.`;
      return {
        id: uid('dgr_hcn'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'have-has-negative-q',
        difficulty,
        promptHe: 'השלימו את משפט השלילה עם have (don\'t have / doesn\'t have):',
        stimulus: `${subjObj.name} _____ ${obj}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle(["doesn't have", "don't have", "doesn't has", "isn't have"]),
        correctAnswer: correct,
        hints: [
          `בדקו אם "${subjObj.name}" הוא יחיד (doesn't) או רבים (don't)!`,
          'זכרו: אחרי doesn\'t תמיד כותבים have (ולא has)!',
        ],
        explanationSteps: [`בשלילה עם "${subjObj.name}" כותבים "${correct}".`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'can-cant') {
      const canItems = [
        { stim: 'A fish _____ swim in water, and a bird can fly.', ans: 'can', full: 'A fish can swim in water, and a bird can fly.', opts: ['can', "can't", 'is', 'has'], hint1: 'האם דג יודע לשחות במים?' },
        { stim: 'Elephants are very heavy, so they _____ fly in the sky.', ans: "can't", full: "Elephants are very heavy, so they can't fly in the sky.", opts: ['can', "can't", "isn't", "don't"], hint1: 'האם פילים כבדים יכולים לעוף בשמיים?' },
        { stim: '_____ you play the piano or the guitar?', ans: 'Can', full: 'Can you play the piano or the guitar?', opts: ['Can', 'Are', 'Has', 'Is'], hint1: 'איזו מילה פותחת שאלה על יכולת ("האם את/ה יכול/ה...")?' },
        { stim: 'My little brother can _____ his bicycle very safely.', ans: 'ride', full: 'My little brother can ride his bicycle very safely.', opts: ['ride', 'rides', 'riding', 'to ride'], hint1: 'אחרי can הפועל תמיד נשאר בצורת הבסיס הנקייה (V1)!' },
      ];
      const it = pickNonRepeating('dgr_hc_can', canItems, (x) => x.stim);
      return {
        id: uid('dgr_can'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'can-cant',
        difficulty,
        promptHe: 'השלימו את המשפט עם can / can\'t או הפועל המתאים:',
        stimulus: it.stim,
        stimulusDir: 'ltr',
        audioText: it.full,
        options: shuffle(it.opts),
        correctAnswer: it.ans,
        hints: [it.hint1, 'זכרו: can = יכול, can\'t = לא יכול, ואחרי can תמיד בא פועל בסיסי (V1).'],
        explanationSteps: [`התשובה הנכונה היא "${it.ans}".`, `המשפט המלא: ${it.full}`],
      };
    }

    if (mode === 'there-is-are') {
      const scenes = [
        { sing: true, rest: 'a warm challah on the table.', ans: 'There is' },
        { sing: false, rest: 'five yellow flowers in the vase.', ans: 'There are' },
        { sing: true, rest: 'an orange butterfly in the garden.', ans: 'There is' },
        { sing: false, rest: 'twelve months in every year.', ans: 'There are' },
        { sing: true, rest: 'a quiet library near our school.', ans: 'There is' },
        { sing: false, rest: 'three blue notebooks in my backpack.', ans: 'There are' },
      ];
      const sc = pickNonRepeating('dgr_hc_there', scenes, (s) => s.rest);
      const full = `${sc.ans} ${sc.rest}`;
      return {
        id: uid('dgr_th'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'there-is-are',
        difficulty,
        promptHe: 'בחרו There is (ליחיד) או There are (לרבים):',
        stimulus: `_____ ${sc.rest}`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle(['There is', 'There are', 'It are', 'They is']),
        correctAnswer: sc.ans,
        hints: [
          'בדקו אם שם העצם שאחרי הרווח הוא יחיד (a / an) או רבים (מספר גדול מ-1 / סיומת s)!',
          'ליחיד משתמשים ב-There is, ולרבים משתמשים ב-There are!',
        ],
        explanationSteps: [
          sc.sing ? 'מכיוון שמדובר בפריט אחד (יחיד), משתמשים ב-There is.' : 'מכיוון שמדובר ביותר מפריט אחד (רבים), משתמשים ב-There are.',
          `המשפט המלא: ${full}`,
        ],
      };
    }

    if (mode === 'plurals') {
      const pluralItems = [
        { sing: 'one bus', plur: 'buses', opts: ['buses', 'buss', 'busies', 'bus'], rule: 'למילים שמסתיימות ב-s מוסיפים es: bus → buses.' },
        { sing: 'one brush', plur: 'brushes', opts: ['brushes', 'brushs', 'brushies', 'brush'], rule: 'למילים שמסתיימות ב-sh מוסיפים es: brush → brushes.' },
        { sing: 'one family', plur: 'families', opts: ['families', 'familys', 'familyes', 'family'], rule: 'עיצור + y הופך ל-ies: family → families.' },
        { sing: 'one tooth', plur: 'teeth', opts: ['teeth', 'tooths', 'toothes', 'teeths'], rule: 'tooth היא מילה יוצאת דופן ברבים: tooth → teeth!' },
        { sing: 'one foot', plur: 'feet', opts: ['feet', 'foots', 'footes', 'feets'], rule: 'foot היא מילה יוצאת דופן ברבים: foot → feet!' },
      ];
      const item = pickNonRepeating('dgr_hc_plur', pluralItems, (x) => x.plur);
      const full = `${item.sing}, two ${item.plur}`;
      return {
        id: uid('dgr_pl'),
        topicId,
        subject: 'english',
        grade: 4,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'plurals',
        difficulty,
        promptHe: 'בחרו את צורת הרבים הנכונה:',
        stimulus: `${item.sing} → two _____`,
        stimulusDir: 'ltr',
        audioText: `two ${item.plur}`,
        options: shuffle(item.opts),
        correctAnswer: item.plur,
        hints: [
          'שימו לב לסיומת המילה (s/sh/ch/x מקבלות es, עיצור+y הופך ל-ies, וחלקן יוצאות דופן!).',
          'בדקו בזהירות את האיות המדויק של צורת הרבים.',
        ],
        explanationSteps: [item.rule, full],
      };
    }

    const obj = pickNonRepeating('dgr_hc_obj', objs, (o) => o);
    const isSing = pickNonRepeating('dgr_hc_sp', ['sing', 'plur'] as const, (x) => x) === 'sing';
    const subj = isSing
      ? pickNonRepeating('dgr_hc_s', SINGULAR_PEOPLE, (p) => p.name).name
      : pickNonRepeating('dgr_hc_p', PLURAL_PEOPLE, (p) => p.name).name;
    const correct = isSing ? 'has' : 'have';
    const full = `${subj} ${correct} ${obj}.`;
    return {
      id: uid('dgr_hc'),
      topicId,
      subject: 'english',
      grade: 4,
      strand: 'grammar',
      kind: 'multiple-choice',
      subSkill: 'have-has-affirmative',
      difficulty,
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
    const v = pickNonRepeating('dgr_ps_v', verbs, (x) => x.base);
    const modePool =
      difficulty === 'basic'
        ? ['ps-affirmative', 'ps-affirmative', 'ps-question']
        : difficulty === 'challenge'
          ? ['ps-negative', 'ps-question', 'ps-affirmative']
          : ['ps-affirmative', 'ps-negative', 'ps-question'];
    const mode = subSkill || pickNonRepeating(`dgr-mode-${topicId}-${difficulty}`, modePool, (m) => m);
    const isSing = pickNonRepeating('dgr_ps_sp', ['sing', 'plur'] as const, (x) => x) === 'sing';
    const subjObj = isSing
      ? pickNonRepeating('dgr_ps_s', SINGULAR_PEOPLE, (p) => p.name)
      : pickNonRepeating('dgr_ps_p', PLURAL_PEOPLE, (p) => p.name);

    if (mode === 'ps-question') {
      const correct = isSing ? 'Does' : 'Do';
      const full = `${correct} ${subjObj.mid} ${v.base} ${v.obj}?`;
      return {
        id: uid('dgr_psq'),
        topicId,
        subject: 'english',
        grade: 5,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'ps-question',
        difficulty,
        promptHe: 'השלימו את השאלה ב-Present Simple (Do / Does):',
        stimulus: `_____ ${subjObj.mid} ${v.base} ${v.obj}?`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle(['Do', 'Does', 'Is', 'Are']),
        correctAnswer: correct,
        hints: [
          `בדקו האם "${subjObj.mid}" הוא יחיד (He/She/It) או רבים (We/They)!`,
          'בשביל לפתוח שאלה ב-Present Simple כשיש פועל ראשי משתמשים ב-Do או Does.',
        ],
        explanationSteps: [`עם "${subjObj.mid}" השאלה נפתחת ב-"${correct}".`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'ps-negative') {
      const correct = isSing ? `doesn't ${v.base}` : `don't ${v.base}`;
      const full = `${subjObj.name} ${correct} ${v.obj}.`;
      return {
        id: uid('dgr_psn'),
        topicId,
        subject: 'english',
        grade: 5,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'ps-negative',
        difficulty,
        promptHe: 'השלימו משפט שלילה נכון ב-Present Simple:',
        stimulus: `${subjObj.name} _____ ${v.obj}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([`doesn't ${v.base}`, `don't ${v.base}`, `doesn't ${v.s}`, `not ${v.base}`]),
        correctAnswer: correct,
        hints: [
          `בדקו האם "${subjObj.name}" הוא יחיד (He/She/It) או רבים (We/They)!`,
          'זכרו: אחרי פועל העזר השלילי הפועל הראשי חוזר לצורת הבסיס בלי s!',
        ],
        explanationSteps: [`עם "${subjObj.name}" אומרים "${correct}".`, `המשפט המלא: ${full}`],
      };
    }

    const correct = isSing ? v.s : v.base;
    const full = `${subjObj.name} ${correct} ${v.obj}.`;
    return {
      id: uid('dgr_ps'),
      topicId,
      subject: 'english',
      grade: 5,
      strand: 'grammar',
      kind: 'multiple-choice',
      subSkill: 'ps-affirmative',
      difficulty,
      promptHe: 'השלימו את הפועל בזמן Present Simple (הווה פשוט):',
      stimulus: `${subjObj.name} _____ ${v.obj}.`,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle([v.s, v.base, regularIng(v.base), `is ${v.base}`]),
      correctAnswer: correct,
      hints: [
        'עם He/She/It (יחיד) מוסיפים s/es/ies לפועל!',
        `בדקו האם "${subjObj.name}" הוא גוף שלישי יחיד או רבים.`,
      ],
      explanationSteps: [`עם "${subjObj.name}" הפועל ב-Present Simple הוא "${correct}".`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-pres-prog-5') {
    const actions = [
      { ing: 'baking', wrongIng: 'bakeing', base: 'bake', rest: 'challah in the kitchen right now', marker: 'right now' },
      { ing: 'writing', wrongIng: 'writeing', base: 'write', rest: 'a thank-you card at the moment', marker: 'at the moment' },
      { ing: 'planting', wrongIng: 'plantting', base: 'plant', rest: 'flowers in the garden now', marker: 'now' },
      { ing: 'listening', wrongIng: 'listenning', base: 'listen', rest: 'to music right now', marker: 'right now' },
      { ing: 'building', wrongIng: 'buildding', base: 'build', rest: 'a model spaceship now', marker: 'now' },
      { ing: 'running', wrongIng: 'runing', base: 'run', rest: 'in the park at the moment', marker: 'at the moment' },
    ];
    const modePool =
      difficulty === 'basic'
        ? ['prog-affirmative', 'prog-affirmative']
        : difficulty === 'challenge'
          ? ['prog-spelling', 'prog-negative-q', 'prog-affirmative']
          : ['prog-affirmative', 'prog-spelling', 'prog-negative-q'];
    const mode = subSkill || pickNonRepeating(`dgr-mode-${topicId}-${difficulty}`, modePool, (m) => m);
    const act = pickNonRepeating('dgr_pp_act', actions, (a) => a.base);
    const kind = pickNonRepeating('dgr_pp_k', ['I', 'sing', 'plur'] as const, (k) => k);
    const subjObj =
      kind === 'I'
        ? { name: 'I', mid: 'I' }
        : kind === 'sing'
          ? pickNonRepeating('dgr_pp_s', SINGULAR_PEOPLE, (p) => p.name)
          : pickNonRepeating('dgr_pp_p', PLURAL_PEOPLE, (p) => p.name);
    const aux = kind === 'I' ? 'am' : kind === 'sing' ? 'is' : 'are';

    if (mode === 'prog-spelling') {
      const full = `Look! ${subjObj.name} ${aux} ${act.ing} ${act.rest}.`;
      return {
        id: uid('dgr_pps'),
        topicId,
        subject: 'english',
        grade: 5,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'prog-spelling',
        difficulty,
        promptHe: 'השלימו את הפועל עם סיומת ing באיות המדויק:',
        stimulus: `Look! ${subjObj.name} ${aux} _____ ${act.rest}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([act.ing, act.wrongIng, act.base, `${act.base}s`]),
        correctAnswer: act.ing,
        hints: [
          `המילים "Look!" ו-"${act.marker}" מציינות פעולה שקורית עכשיו (Present Progressive)!`,
          act.base.endsWith('e')
            ? `הפועל "${act.base}" מסתיים ב-e שותקת — משמיטים אותה לפני הוספת ing!`
            : `שימו לב לכללי האיות של הוספת ing לפועל "${act.base}".`,
        ],
        explanationSteps: [`צורת ה-ing המדויקת של "${act.base}" היא "${act.ing}".`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'prog-negative-q') {
      const negAux = kind === 'I' ? 'am not' : kind === 'sing' ? "isn't" : "aren't";
      const wrongNegAux = kind === 'sing' ? "aren't" : "isn't";
      const correct = `${negAux} ${act.ing}`;
      const full = `${subjObj.name} ${correct} ${act.rest}.`;
      return {
        id: uid('dgr_ppn'),
        topicId,
        subject: 'english',
        grade: 5,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'prog-negative-q',
        difficulty,
        promptHe: 'השלימו את משפט השלילה ב-Present Progressive:',
        stimulus: `${subjObj.name} _____ ${act.rest}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([correct, `${wrongNegAux} ${act.ing}`, `doesn't ${act.ing}`, `${negAux} ${act.base}`]),
        correctAnswer: correct,
        hints: [
          `ביטוי הזמן "${act.marker}" מראה שמדובר ב-Present Progressive (שלילה עם am not / isn't / aren't + ing)!`,
          `התאימו את פועל העזר השלילי לנושא "${subjObj.name}" ושמרו על סיומת ing.`,
        ],
        explanationSteps: [`בשלילה של Present Progressive עם "${subjObj.name}" כותבים: ${correct}.`, `המשפט המלא: ${full}`],
      };
    }

    const correct = `${aux} ${act.ing}`;
    const full = `Look! ${subjObj.name} ${correct} ${act.rest}.`;
    return {
      id: uid('dgr_pp'),
      topicId,
      subject: 'english',
      grade: 5,
      strand: 'grammar',
      kind: 'multiple-choice',
      subSkill: 'prog-affirmative',
      difficulty,
      promptHe: 'השלימו את המשפט בזמן Present Progressive (מה שקורה ממש עכשיו!):',
      stimulus: `Look! ${subjObj.name} _____ ${act.rest}.`,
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
        `המילים "Look!" ו-"${act.marker}" מראות שזה קורה עכשיו → am/is/are + verb-ing!`,
        `התאימו את פועל העזר (am / is / are) לנושא "${subjObj.name}" והוסיפו ing לפועל.`,
      ],
      explanationSteps: [`המבנה הוא: ${aux} + ${act.ing}.`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-past-simple-6') {
    const pastVerbs = [
      { v1: 'visit', v2: 'visited', ing: 'visiting', s: 'visits', wrongPast: 'visit', rest: 'the Western Wall yesterday', timeMarker: 'yesterday' },
      { v1: 'go', v2: 'went', ing: 'going', s: 'goes', wrongPast: 'goed', rest: 'to the Golan Heights last week', timeMarker: 'last week' },
      { v1: 'write', v2: 'wrote', ing: 'writing', s: 'writes', wrongPast: 'writed', rest: 'a wonderful story yesterday evening', timeMarker: 'yesterday evening' },
      { v1: 'find', v2: 'found', ing: 'finding', s: 'finds', wrongPast: 'finded', rest: 'a shiny coin on the trail two days ago', timeMarker: 'two days ago' },
      { v1: 'make', v2: 'made', ing: 'making', s: 'makes', wrongPast: 'maked', rest: 'fresh lemonade last Friday', timeMarker: 'last Friday' },
      { v1: 'bring', v2: 'brought', ing: 'bringing', s: 'brings', wrongPast: 'bringed', rest: 'flowers for Grandma yesterday afternoon', timeMarker: 'yesterday afternoon' },
      { v1: 'see', v2: 'saw', ing: 'seeing', s: 'sees', wrongPast: 'seed', rest: 'a bright rainbow after the rain last Sunday', timeMarker: 'last Sunday' },
      { v1: 'eat', v2: 'ate', ing: 'eating', s: 'eats', wrongPast: 'eated', rest: 'apples and honey last Rosh Hashanah', timeMarker: 'last Rosh Hashanah' },
      { v1: 'give', v2: 'gave', ing: 'giving', s: 'gives', wrongPast: 'gived', rest: 'a kind gift to a friend last month', timeMarker: 'last month' },
      { v1: 'buy', v2: 'bought', ing: 'buying', s: 'buys', wrongPast: 'buyed', rest: 'two new books at the store last Tuesday', timeMarker: 'last Tuesday' },
    ];
    const modePool =
      difficulty === 'basic'
        ? ['past-affirmative', 'past-was-were', 'past-affirmative']
        : difficulty === 'challenge'
          ? ['past-negative', 'past-question', 'past-affirmative', 'past-was-were']
          : ['past-affirmative', 'past-negative', 'past-question', 'past-was-were'];
    const mode = subSkill || pickNonRepeating(`dgr-mode-${topicId}-${difficulty}`, modePool, (m) => m);

    if (mode === 'past-was-were') {
      const places = [
        { rest: 'at the science museum yesterday', marker: 'yesterday' },
        { rest: 'in Jerusalem last Friday', marker: 'last Friday' },
        { rest: 'very excited after the hike last week', marker: 'last week' },
        { rest: 'at the library two days ago', marker: 'two days ago' },
        { rest: 'happy at Grandma\'s house last Shabbat', marker: 'last Shabbat' },
      ];
      const pl = pickNonRepeating('dgr_pww_pl', places, (p) => p.rest);
      const isSing = pickNonRepeating('dgr_pww_sp', ['sing', 'plur'] as const, (x) => x) === 'sing';
      const subjObj = isSing
        ? pickNonRepeating('dgr_pww_s', SINGULAR_PEOPLE, (p) => p.name)
        : pickNonRepeating('dgr_pww_p', PLURAL_PEOPLE, (p) => p.name);
      const isNeg = difficulty === 'challenge' && Math.random() < 0.45;
      const correct = isNeg ? (isSing ? "wasn't" : "weren't") : isSing ? 'was' : 'were';
      const opts = isNeg ? ["wasn't", "weren't", "didn't", "isn't"] : ['was', 'were', 'is', 'are'];
      const full = `${subjObj.name} ${correct} ${pl.rest}.`;
      return {
        id: uid('dgr_pww'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'past-was-were',
        difficulty,
        promptHe: isNeg
          ? 'השלימו את משפט השלילה עם was / were בעבר:'
          : 'השלימו את הפועל To Be בעבר (was / were):',
        stimulus: `${subjObj.name} _____ ${pl.rest}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle(opts),
        correctAnswer: correct,
        hints: [
          `מילת הזמן "${pl.marker}" מצביעה על זמן עבר (Past Simple)!`,
          `עם יחיד (I/He/She/It) משתמשים ב-was/wasn't, ועם רבים (We/You/They) ב-were/weren't.`,
        ],
        explanationSteps: [`עם "${subjObj.name}" בעבר משתמשים ב-"${correct}".`, `המשפט המלא: ${full}`],
      };
    }

    const v = pickNonRepeating('dgr_ps6_v', pastVerbs, (x) => x.v1);
    const isSing = pickNonRepeating('dgr_ps6_sp', ['sing', 'plur'] as const, (x) => x) === 'sing';
    const subjObj = isSing
      ? pickNonRepeating('dgr_ps6_s', SINGULAR_PEOPLE, (p) => p.name)
      : pickNonRepeating('dgr_ps6_p', PLURAL_PEOPLE, (p) => p.name);

    if (mode === 'past-negative') {
      const correct = `didn't ${v.v1}`;
      const full = `${subjObj.name} ${correct} ${v.rest}.`;
      return {
        id: uid('dgr_pn'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'past-negative',
        difficulty,
        promptHe: 'השלימו את משפט השלילה בעבר פשוט (Past Simple):',
        stimulus: `${subjObj.name} _____ ${v.rest}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([`didn't ${v.v1}`, `didn't ${v.v2}`, `don't ${v.v2}`, `wasn't ${v.v1}`]),
        correctAnswer: correct,
        hints: [
          `מילת הזמן "${v.timeMarker}" מצביעה על עבר פשוט → שלילה עם didn't!`,
          `אחרי didn't הפועל תמיד חוזר לצורת הבסיס הנקייה (V1: "${v.v1}")!`,
        ],
        explanationSteps: [`בשלילה בעבר: didn't + V1 → ${correct}.`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'past-question') {
      const full = `Did ${subjObj.mid} ${v.v1} ${v.rest}?`;
      return {
        id: uid('dgr_pq'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'past-question',
        difficulty,
        promptHe: 'השלימו את השאלה בעבר פשוט (Past Simple):',
        stimulus: `Did ${subjObj.mid} _____ ${v.rest}?`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([v.v1, v.v2, v.ing, v.s]),
        correctAnswer: v.v1,
        hints: [
          `מילת הזמן "${v.timeMarker}" והמילה "Did" מציינות שאלה בעבר — אחרי Did הפועל חוזר לצורת הבסיס (V1)!`,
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
      subSkill: 'past-affirmative',
      difficulty,
      promptHe: 'בחרו את צורת העבר הנכונה (Past Simple):',
      stimulus: `${subjObj.name} _____ ${v.rest}.`,
      stimulusDir: 'ltr',
      audioText: full,
      options: shuffle(Array.from(new Set([v.v2, v.v1, distract, v.ing]))).slice(0, 4),
      correctAnswer: v.v2,
      hints: [
        `מילת הזמן "${v.timeMarker}" מצביעה על עבר פשוט (Past Simple — V2)!`,
        v.v2.endsWith('ed')
          ? `זהו פועל רגיל — מוסיפים לו סיומת עבר (ed) לצורת הבסיס "${v.v1}".`
          : `זהו פועל יוצא דופן בעבר — לא מוסיפים לו ed, אלא בוחרים בצורת ה-V2 המיוחדת של "${v.v1}"!`,
      ],
      explanationSteps: [`בעבר פשוט "${v.v1}" הופך ל-"${v.v2}".`, `המשפט המלא: ${full}`],
    };
  }

  if (topicId === 'eng-future-comp-6') {
    const modePool =
      difficulty === 'basic'
        ? ['future-will', 'comparative']
        : difficulty === 'challenge'
          ? ['future-going-to', 'superlative', 'comparative']
          : ['future-will', 'future-going-to', 'comparative', 'superlative'];
    const mode = subSkill || pickNonRepeating(`dgr-mode-${topicId}-${difficulty}`, modePool, (m) => m);

    if (mode === 'superlative') {
      const supItems = [
        { subj: 'Mount Hermon', place: 'mountain in Israel', adj: 'tall', sup: 'the tallest', wrong1: 'the most tall', comp: 'taller' },
        { subj: 'The cheetah', place: 'land animal in the world', adj: 'fast', sup: 'the fastest', wrong1: 'the most fast', comp: 'faster' },
        { subj: 'This science museum', place: 'museum we visited', adj: 'interesting', sup: 'the most interesting', wrong1: 'the interestingest', comp: 'more interesting' },
        { subj: 'Summer in Eilat', place: 'season of the year there', adj: 'hot', sup: 'the hottest', wrong1: 'the most hot', comp: 'hotter' },
        { subj: 'Helping a friend', place: 'feeling in the world', adj: 'good', sup: 'the best', wrong1: 'the goodest', comp: 'better' },
        { subj: 'Our new library', place: 'room in the whole school', adj: 'quiet', sup: 'the quietest', wrong1: 'the most quiet', comp: 'quieter' },
      ];
      const item = pickNonRepeating('dgr_sup', supItems, (x) => x.adj);
      const full = `${item.subj} is ${item.sup} ${item.place}.`;
      return {
        id: uid('dgr_sup'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'superlative',
        difficulty,
        promptHe: `השלימו את צורת ההפלגה ("הכי...") — Superlative עבור "${item.adj}":`,
        stimulus: `${item.subj} is _____ ${item.place}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([item.sup, item.comp, item.wrong1, item.adj]),
        correctAnswer: item.sup,
        hints: [
          'כאן בוחרים את "הכי..." מבין קבוצה שלמה (Superlative — עם המילה the)!',
          item.adj === 'good'
            ? 'good הוא תואר יוצא דופן: good → better → the best!'
            : 'לתואר קצר מוסיפים the ...-est, ולתואר ארוך כותבים the most + תואר!',
        ],
        explanationSteps: [`צורת ה-Superlative של "${item.adj}" היא "${item.sup}".`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'future-going-to') {
      const plans = [
        { verb: 'visit', rest: 'our grandparents next Shabbat' },
        { verb: 'plant', rest: 'olive trees on Tu BiShvat' },
        { verb: 'build', rest: 'a solar model next week' },
        { verb: 'bake', rest: 'sweet challot tomorrow morning' },
        { verb: 'read', rest: 'a new English story tonight' },
      ];
      const plan = pickNonRepeating('dgr_fgt_p', plans, (p) => p.verb);
      const kind = pickNonRepeating('dgr_fgt_k', ['I', 'sing', 'plur'] as const, (k) => k);
      const subj =
        kind === 'I'
          ? 'I'
          : kind === 'sing'
            ? pickNonRepeating('dgr_fgt_s', SINGULAR_PEOPLE, (p) => p.name).name
            : pickNonRepeating('dgr_fgt_pl', PLURAL_PEOPLE, (p) => p.name).name;
      const aux = kind === 'I' ? 'am' : kind === 'sing' ? 'is' : 'are';
      const wrongAux = kind === 'sing' ? 'are' : 'is';
      const correct = `${aux} going to ${plan.verb}`;
      const full = `${subj} ${correct} ${plan.rest}.`;
      return {
        id: uid('dgr_fgt'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'future-going-to',
        difficulty,
        promptHe: 'השלימו את משפט התכנון לעתיד בעזרת be going to:',
        stimulus: `${subj} _____ ${plan.rest}.`,
        stimulusDir: 'ltr',
        audioText: full,
        options: shuffle([
          correct,
          `${wrongAux} going to ${plan.verb}`,
          `going to ${plan.verb}`,
          `${aux} going to ${regularIng(plan.verb)}`,
        ]),
        correctAnswer: correct,
        hints: [
          'המבנה לתכנון בעתיד הוא: am / is / are + going to + פועל בסיסי (V1)!',
          `התאימו את פועל העזר לנושא "${subj}" וודאו שאחרי to יש פועל נקי.`,
        ],
        explanationSteps: [`עם "${subj}" המבנה הנכון הוא: ${correct}.`, `המשפט המלא: ${full}`],
      };
    }

    if (mode === 'comparative') {
      const pairs = [
        { a: 'Mount Hermon', b: 'Mount Tabor', adj: 'tall', comp: 'taller' },
        { a: 'A train', b: 'a bicycle', adj: 'fast', comp: 'faster' },
        { a: 'Summer in Eilat', b: 'winter in Jerusalem', adj: 'hot', comp: 'hotter' },
        { a: 'This science project', b: 'the last one', adj: 'interesting', comp: 'more interesting' },
        { a: 'Honey', b: 'lemon juice', adj: 'sweet', comp: 'sweeter' },
        { a: 'Helping a friend', b: 'playing alone', adj: 'good', comp: 'better' },
      ];
      const p = pickNonRepeating('dgr_cmp_p', pairs, (x) => x.adj);
      const full = `${p.a} is ${p.comp} than ${p.b}.`;
      const wrong1 = p.comp.startsWith('more ') ? `${p.adj}er` : `more ${p.adj}`;
      return {
        id: uid('dgr_cmp'),
        topicId,
        subject: 'english',
        grade: 6,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: 'comparative',
        difficulty,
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
    const plan = pickNonRepeating('dgr_fut_p', futurePlans, (p) => p.verb);
    const subj = pickNonRepeating('dgr_fut_s', PLURAL_PEOPLE, (p) => p.name).name;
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
      subSkill: 'future-will',
      difficulty,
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
        subSkill: 'first-conditional',
        promptHe: 'השלימו משפט תנאי ראשון (First Conditional):',
        stimulus: 'If it rains tomorrow, we _____ inside.',
        correct: 'will stay',
        options: ['will stay', 'stayed', 'staying', 'stays'],
        full: 'If it rains tomorrow, we will stay inside.',
        hints: ['במשפט תנאי ראשון: אחרי If יש Present Simple, ובחלק התוצאה עתיד!', 'השלימו את חלק התוצאה בעזרת will + פועל בסיסי (V1).'] as [string, string],
      },
      {
        subSkill: 'first-conditional',
        promptHe: 'השלימו משפט תנאי ראשון (First Conditional):',
        stimulus: 'If you _____ every day, your English will improve quickly.',
        correct: 'practice',
        options: ['practice', 'will practice', 'practiced', 'practicing'],
        full: 'If you practice every day, your English will improve quickly.',
        hints: ['זכרו: מיד אחרי If לא שמים will — שמים Present Simple!', 'עם you הפועל נשאר בצורת הבסיס (V1).'] as [string, string],
      },
      {
        subSkill: 'past-progressive',
        promptHe: 'השלימו את משפט ה-Past Progressive (פעולה שנמשכה בעבר):',
        stimulus: 'While Eliav _____ his homework, the phone rang.',
        correct: 'was doing',
        options: ['was doing', 'were doing', 'did', 'is doing'],
        full: 'While Eliav was doing his homework, the phone rang.',
        hints: ['המילה While + פועל בעבר (rang) מצביעים על Past Progressive: was/were + verb-ing!', 'Eliav הוא יחיד — בחרו פועל עזר ליחיד בעבר + V-ing.'] as [string, string],
      },
      {
        subSkill: 'modals',
        promptHe: 'בחרו את ה-Modal המתאים להמלצה חברית:',
        stimulus: 'You look tired. You _____ get some rest before the hike.',
        correct: 'should',
        options: ['should', "mustn't", 'were', 'did'],
        full: 'You look tired. You should get some rest before the hike.',
        hints: ['למתן עצה או המלצה טובה ("כדאי ש...") יש Modal מיוחד!', 'איזו מילה מביעה עצה חיובית ולא איסור?'] as [string, string],
      },
      {
        subSkill: 'mixed-tenses',
        promptHe: 'בחרו את הזמן הנכון לפי מילות הזמן במשפט:',
        stimulus: 'Yesterday they visited Haifa, and tomorrow they _____ Akko.',
        correct: 'will visit',
        options: ['will visit', 'visited', 'visiting', 'visits'],
        full: 'Yesterday they visited Haifa, and tomorrow they will visit Akko.',
        hints: ['שימו לב למילת הזמן "tomorrow" בחלק השני של המשפט!', 'tomorrow מצביעה על זמן עתיד (will + V1).'] as [string, string],
      },
    ];
    const filtered = subSkill ? modalsAndConds.filter((x) => x.subSkill === subSkill) : modalsAndConds;
    const item = pickNonRepeating('eng-t7', filtered.length > 0 ? filtered : modalsAndConds, (x) => x.stimulus);
    return {
      id: uid('dgr_t7'),
      topicId,
      subject: 'english',
      grade: 7,
      strand: 'grammar',
      kind: 'multiple-choice',
      subSkill: item.subSkill,
      difficulty,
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
  fallbackPool: { en: string; he: string }[],
  difficulty: QuestionDifficulty = 'standard'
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

  const modes = hasHe
    ? difficulty === 'basic'
      ? ['en-to-he', 'listening', 'en-to-he', 'he-to-en']
      : difficulty === 'challenge'
        ? ['spell', 'he-to-en', 'spell', 'listening']
        : ['en-to-he', 'he-to-en', 'listening', 'spell']
    : difficulty === 'challenge'
      ? ['spell', 'spell', 'listening-en']
      : ['listening-en', 'spell'];
  const mode = pickNonRepeating(`custom-vocab-mode-${difficulty}`, modes, (m) => m);

  if (mode === 'en-to-he' && hasHe) {
    return {
      id: uid('cv_eh'),
      topicId: 'custom-exam-vocab',
      subject: 'english',
      grade,
      strand: 'vocabulary',
      kind: 'multiple-choice',
      subSkill: 'en-to-he',
      difficulty,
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
      subSkill: 'he-to-en',
      difficulty,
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
      subSkill: 'listening',
      difficulty,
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
      subSkill: 'listening',
      difficulty,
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
    subSkill: 'spelling',
    difficulty,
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
