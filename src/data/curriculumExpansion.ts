import type { CurriculumTopic, GradeLevel, Question, QuestionDifficulty } from '../types';
import { pickNonRepeating } from '../utils/antiRepeat';

/**
 * Official Israeli Ministry of Education (משרד החינוך — ממ״ד) Grades 3 & 7 Full Expansion Topics!
 * Ensures COMPLETE Grade 3 -> Grade 7 coverage across Math, Geometry, and English
 * so children can fill ANY gap from Grade 3 or self-study ahead through Grade 7!
 */
export const EXPANDED_CURRICULUM_TOPICS: CurriculumTopic[] = [
  // ==================== GRADE 3 MATH ====================
  {
    id: 'math-place-value-3',
    subject: 'math',
    grade: 3,
    strand: 'numbers',
    strandLabel: 'מספרים ומבנה עשרוני',
    title: 'מבנה עשרוני ומספרים עד 10,000 (כיתה ג׳)',
    shortDesc: 'אחדות, עשרות, מאות ואלפים, פירוק למבנה עשרוני והשוואת מספרים',
    keywords: ['מבנה עשרוני', 'אלפים', 'מאות', 'עשרות', 'אחדות', 'כיתה ג', 'ערך ספרה'],
    icon: '🔢',
    summary: {
      title: 'מבנה עשרוני עד 10,000 — איך קוראים ומפרקים מספרים?',
      rules: [
        {
          heading: 'כל מקום במספר שווה פי 10 מהמקום שמימינו',
          body: 'קוראים את המקומות מימין לשמאל: אחדות, עשרות, מאות ואלפים. הספרה 4 במקום המאות שווה 400, ובמקום האלפים שווה 4,000.',
          example: '3,452 = 3,000 + 400 + 50 + 2',
          exampleDir: 'ltr',
        },
        {
          heading: 'השוואת מספרים גדולים',
          body: 'קודם בודקים לאיזה מספר יש יותר ספרות. אם לשני המספרים אותו מספר ספרות, משווים משמאל לימין (מהאלפים אל האחדות).',
          example: '4,290 > 4,199 (כי בספרת המאות 2 > 1)',
          exampleDir: 'rtl',
        },
        {
          heading: 'עיגול לעשרת או למאה קרובה',
          body: 'מסתכלים על הספרה שמימין למקום שמעגלים אליו: אם היא בין 0 ל-4 נשארים באותה ספרה (מעגלים כלפי מטה), ואם היא בין 5 ל-9 מעלים ב-1 (מעגלים כלפי מעלה).',
          example: '368 ≈ 370 (לעשרת קרובה), 368 ≈ 400 (למאה קרובה)',
          exampleDir: 'rtl',
        },
      ],
      tip: 'כדי לקרוא מספר גדול בקלות, שמים פסיק אחרי 3 ספרות מימין: לדוגמה, 5,204 נקרא "חמשת אלפים מאתיים וארבע".',
    },
  },
  {
    id: 'math-frac-basic-3',
    subject: 'math',
    grade: 3,
    strand: 'fractions',
    strandLabel: 'שברים יסודיים',
    title: 'שברים פשוטים — היכרות ראשונה (חצי, רבע, שליש)',
    shortDesc: 'מהו שבר, מהו מונה ומהו מכנה, וזיהוי חלק משלם בצורות ובעיות',
    keywords: ['חצי', 'רבע', 'שליש', 'שבר', 'מונה', 'מכנה', 'כיתה ג'],
    icon: '🍕',
    summary: {
      title: 'היכרות ראשונה עם שברים — כמו פיצה חתוכה לחלקים שווים',
      rules: [
        {
          heading: 'מה מספר לנו המכנה (המספר שלמטה)?',
          body: 'המכנה (מתחת לקו השבר) אומר לכמה חלקים שווים בדיוק חילקנו את השלם. למשל בשבר 3/4 חילקנו פיצה ל-4 פרוסות שוות.',
          example: 'פיצה המחולקת ל-4 חלקים שווים: המכנה הוא 4',
          exampleDir: 'rtl',
        },
        {
          heading: 'מה מספר לנו המונה (המספר שלמעלה)?',
          body: 'המונה (מעל קו השבר) סופר כמה חלקים לקחנו או צבענו. למשל בשבר 3/4 לקחנו 3 חלקים מתוך 4.',
          example: '1/2 הוא חצי, 1/4 הוא רבע, 3/4 הם שלושה רבעים',
          exampleDir: 'rtl',
        },
        {
          heading: 'מתי שבר שווה ל-1 שלם?',
          body: 'כשהמונה והמכנה שווים זה לזה (ושונים מ-0), לקחנו את כל החלקים וקיבלנו שלם מלא אחד.',
          example: '2/2 = 1,  3/3 = 1,  4/4 = 1',
          exampleDir: 'ltr',
        },
      ],
      tip: 'זוכרים בקלות: המונה מונה וסופר את החלקים למעלה, והמכנה מכין את השלם למטה.',
    },
  },

  // ==================== GRADE 3 GEOMETRY ====================
  {
    id: 'geo-perimeter-3',
    subject: 'geometry',
    grade: 3,
    strand: 'geometry',
    strandLabel: 'מדידות והיקף',
    title: 'מדידת אורך והיקף מצולעים (כיתה ג׳)',
    shortDesc: 'חישוב היקף של משולש, ריבוע, מלבן ומצולעים על ידי חיבור כל הצלעות',
    keywords: ['היקף', 'אורך', 'סנטימטר', 'מטר', 'מצולע', 'גדר', 'כיתה ג'],
    icon: '📏',
    summary: {
      title: 'מהו היקף? נדמיין שאנחנו מקיפים גינה בגדר',
      rules: [
        {
          heading: 'היקף הוא סכום אורכי כל הצלעות מסביב',
          body: 'כדי למצוא היקף של כל מצולע (משולש, ריבוע, מלבן או מחומש), הולכים מסביב לצורה ומחברים את אורכי כל הצלעות.',
          example: 'משולש שצלעותיו 4 ס״מ, 5 ס״מ ו-6 ס״מ: 4 + 5 + 6 = 15 ס״מ',
          exampleDir: 'rtl',
        },
        {
          heading: 'קיצור דרך לריבוע (כל 4 הצלעות שוות)',
          body: 'מכיוון שבריבוע כל 4 הצלעות שוות באורכן, אפשר לכפול את אורך צלע אחת ב-4.',
          example: 'ריבוע שאורך צלעו 7 ס״מ: 7 × 4 = 28 ס״מ',
          exampleDir: 'rtl',
        },
        {
          heading: 'יחידות אורך בסיסיות',
          body: 'בכל מטר אחד יש 100 סנטימטרים, ובכל סנטימטר אחד יש 10 מילימטרים.',
          example: '1 מטר = 100 ס״מ, 1 ס״מ = 10 מ״מ',
          exampleDir: 'rtl',
        },
      ],
      tip: 'היקף נמדד תמיד ביחידות אורך (סנטימטרים או מטרים) — בדיוק כמו אורך החוט שמקיף את הצורה.',
    },
  },

  // ==================== GRADE 3 ENGLISH ====================
  {
    id: 'eng-basics-3',
    subject: 'english',
    grade: 3,
    strand: 'vocabulary',
    strandLabel: 'ראשית אנגלית (כיתה ג׳)',
    title: 'מילים ראשונות ומשפטי I am / This is (כיתה ג׳)',
    shortDesc: 'צבעים, מספרים, חיות, משפחה ובניית משפטים ראשונים באנגלית',
    keywords: ['כיתה ג', 'צבעים', 'מספרים', 'i am', 'this is', 'מילים ראשונות'],
    icon: '🌈',
    summary: {
      title: 'המשפטים הראשונים שלי באנגלית (כיתה ג׳)',
      rules: [
        {
          heading: 'להציג את עצמנו: I am ...',
          body: 'כשאנחנו מספרים על עצמנו אומרים I am (אני...). למשל: I am happy (שמח לי), I am nine (הגיל שלי הוא 9).',
          example: 'Hello! I am Dan. I am happy.',
          exampleDir: 'ltr',
        },
        {
          heading: 'להצביע על משהו קרוב: This is a ...',
          body: 'כשמראים חפץ אחד או חיה אחת קרובים אומרים This is a... ("זה..." או "זאת..."). לפני מילים שמתחילות בצליל תנועה (a, e, i, o, u) אומרים an.',
          example: 'This is a red ball. | This is an apple.',
          exampleDir: 'ltr',
        },
        {
          heading: 'יש לי: I have ...',
          body: 'כדי לספר מה יש לנו אומרים I have (יש לי). למשל: I have a blue bag (יש לי תיק כחול).',
          example: 'I have two books and a pen.',
          exampleDir: 'ltr',
        },
      ],
      tip: 'באנגלית שם התואר (כמו צבע) תמיד בא לפני שם העצם: אומרים "a blue pen" (כחול עט) ולא "a pen blue".',
    },
  },

  // ==================== GRADE 7 MATH & ALGEBRA (חטיבת ביניים!) ====================
  {
    id: 'math-integers-7',
    subject: 'math',
    grade: 7,
    strand: 'algebra',
    strandLabel: 'מספרים מכוונים (כיתה ז׳)',
    title: 'מספרים מכוונים — חיוביים, שליליים וציר המספרים (כיתה ז׳)',
    shortDesc: 'הבנת מספרים מתחת לאפס, חיבור, חיסור, כפל וחילוק במספרים מכוונים',
    keywords: ['מספרים מכוונים', 'מספרים שליליים', 'מינוס', 'ציר המספרים', 'ערך מוחלט', 'כיתה ז'],
    icon: '🌡️',
    summary: {
      title: 'מספרים מכוונים (כיתה ז׳) — כמו מעלית ומדחום',
      rules: [
        {
          heading: 'מהו מספר שלילי? כמו קומות מתחת לאפס או טמפרטורה',
          body: 'על ציר המספרים, כל מספר שמימין ל-0 הוא חיובי (+) וכל מספר שמשמאל ל-0 הוא שלילי (-). ככל שמספר נמצא יותר ימינה הוא גדול יותר, ולכן -2 גדול מ-(-8).',
          example: '-8 < -2 < 0 < 3',
          exampleDir: 'ltr',
        },
        {
          heading: 'חיבור וחיסור על ציר המספרים',
          body: 'חיבור מספר חיובי מזיז אותנו ימינה על ציר המספרים, וחיסור מספר חיובי (או חיבור מספר שלילי) מזיז אותנו שמאלה. חיסור של מספר שלילי הופך לחיבור.',
          example: '-5 + 8 = 3,  4 - (-3) = 4 + 3 = 7',
          exampleDir: 'ltr',
        },
        {
          heading: 'כלל הסימנים בכפל ובחילוק',
          body: 'כאשר לשני המספרים סימנים שווים (חיובי עם חיובי או שלילי עם שלילי) התוצאה תמיד חיובית (+). כאשר הסימנים שונים (חיובי עם שלילי) התוצאה תמיד שלילית (-).',
          example: '(-4) × (-3) = 12,  (-6) × 5 = -30',
          exampleDir: 'ltr',
        },
      ],
      tip: 'במעלית: אם אנחנו בקומה -3 ועולים 5 קומות למעלה, מגיעים לקומה 2 (-3 + 5 = 2).',
    },
  },
  {
    id: 'math-algebra-expr-7',
    subject: 'math',
    grade: 7,
    strand: 'algebra',
    strandLabel: 'אלגברה — ביטויים (כיתה ז׳)',
    title: 'ביטויים אלגבריים, משתנים והצבה (כיתה ז׳)',
    shortDesc: 'כתיבת ביטוי עם x, הצבת מספרים במקום משתנה וכינוס איברים דומים',
    keywords: ['ביטוי אלגברי', 'משתנה', 'הצבה', 'כינוס איברים דומים', 'אלגברה', 'חוק הפילוג', 'כיתה ז'],
    icon: '🔤',
    summary: {
      title: 'אלגברה מההתחלה — מה זה בעצם x?',
      rules: [
        {
          heading: 'משתנה (x) הוא "קופסה מסתורית" שמחכה למספר',
          body: 'במקום לכתוב "מספר כלשהו כפול 3 ועוד 5", כותבים בקיצור 3x + 5. כשאין סימן בין מספר לאות, תמיד יש ביניהם כפל מוסתר: 3x פירושו 3 × x.',
          example: 'אם x = 4, אז 3x + 5 = 3 × 4 + 5 = 17',
          exampleDir: 'rtl',
        },
        {
          heading: 'כינוס איברים דומים — מחברים רק איברים מאותו סוג',
          body: 'מחברים איברים עם x רק עם איברים עם x, ומספרים חופשיים רק עם מספרים חופשיים (כמו תפוחים עם תפוחים ובננות עם בננות).',
          example: '4x + 3 + 2x + 5 = 6x + 8',
          exampleDir: 'ltr',
        },
        {
          heading: 'חוק הפילוג (פתיחת סוגריים)',
          body: 'כאשר מספר כופל סוגריים, הוא כופל כל אחד מהאיברים שבתוך הסוגריים.',
          example: '3(x + 4) = 3x + 12',
          exampleDir: 'ltr',
        },
      ],
      tip: 'נזכור: 5x + 2 אינו מתכנס ל-7x — המספר 2 הוא איבר חופשי בלי x ולכן שייך לקבוצה נפרדת.',
    },
  },
  {
    id: 'math-equations-7',
    subject: 'math',
    grade: 7,
    strand: 'algebra',
    strandLabel: 'אלגברה — משוואות (כיתה ז׳)',
    title: 'פתרון משוואות ממעלה ראשונה — שיטת המאזניים (כיתה ז׳)',
    shortDesc: 'בידוד הנעלם x בשלב אחד ובשני שלבים, משוואות עם סוגריים ובדיקת הפתרון',
    keywords: ['משוואה', 'משוואות', 'נעלם', 'בידוד נעלם', 'מאזניים', 'כיתה ז'],
    icon: '⚖️',
    summary: {
      title: 'משוואה כמו מאזניים מאוזנים — שומרים על שוויון בשני האגפים',
      rules: [
        {
          heading: 'חוק הזהב של המאזניים',
          body: 'כל פעולה שעושים באגף אחד של המשוואה חייבים לעשות גם באגף השני, כדי שהמאזניים יישארו מאוזנים.',
          example: 'במשוואה x + 7 = 15 מפחיתים 7 משני האגפים ומקבלים x = 8',
          exampleDir: 'rtl',
        },
        {
          heading: 'משוואה בשני שלבים: קודם חיבור וחיסור, אחר כך כפל וחילוק',
          body: 'כדי לבודד את x במשוואה 3x + 4 = 19, קודם מפחיתים 4 משני האגפים ומקבלים 3x = 15, ואחר כך מחלקים את שני האגפים ב-3 ומקבלים x = 5.',
          example: '3x + 4 = 19,  3x = 15,  x = 5',
          exampleDir: 'ltr',
        },
        {
          heading: 'תמיד אפשר לבדוק את התשובה בעצמנו',
          body: 'מציבים את ערך ה-x שמצאנו חזרה במשוואה המקורית. אם שני האגפים שווים, הפתרון נכון בוודאות.',
          example: 'בדיקה עבור x = 5: 3 × 5 + 4 = 15 + 4 = 19',
          exampleDir: 'rtl',
        },
      ],
      tip: 'במשוואה עם סוגריים פותחים קודם את הסוגריים בעזרת חוק הפילוג, ואחר כך פותרים כרגיל.',
    },
  },
  {
    id: 'math-coords-7',
    subject: 'math',
    grade: 7,
    strand: 'algebra',
    strandLabel: 'מערכת צירים וגרפים (כיתה ז׳)',
    title: 'מערכת צירים, קואורדינטות ורביעים (כיתה ז׳)',
    shortDesc: 'קריאת נקודות (x, y), ציר X האופקי, ציר Y האנכי וזיהוי ארבעת הרביעים',
    keywords: ['מערכת צירים', 'קואורדינטות', 'נקודה', 'רביע', 'ציר x', 'ציר y', 'ראשית הצירים', 'כיתה ז'],
    icon: '🗺️',
    summary: {
      title: 'מערכת צירים — כמו מפת אוצר עם כתובת מדויקת (x, y)',
      rules: [
        {
          heading: 'קודם מתקדמים אופקית (x), ורק אחר כך אנכית (y)',
          body: 'בזוג הסדור (x, y), השיעור השמאלי x מציין תזוזה ימינה (+) או שמאלה (-), והשיעור הימני y מציין תזוזה למעלה (+) או למטה (-).',
          example: 'הנקודה (3, 5): 3 יחידות ימינה ו-5 יחידות למעלה',
          exampleDir: 'rtl',
        },
        {
          heading: 'ראשית הצירים היא (0, 0)',
          body: 'נקודת המפגש של ציר ה-x וציר ה-y נקראת ראשית הצירים. לכל נקודה על ציר ה-x יש y = 0, ולכל נקודה על ציר ה-y יש x = 0.',
          example: 'על ציר ה-x: (6, 0) | על ציר ה-y: (0, -3)',
          exampleDir: 'rtl',
        },
        {
          heading: 'ארבעת הרביעים',
          body: 'רביע I (ימין למעלה): x חיובי ו-y חיובי. רביע II (שמאל למעלה): x שלילי ו-y חיובי. רביע III (שמאל למטה): x שלילי ו-y שלילי. רביע IV (ימין למטה): x חיובי ו-y שלילי.',
          example: 'הנקודה (-4, 2) נמצאת ברביע II (שמאל למעלה)',
          exampleDir: 'rtl',
        },
      ],
      tip: 'דרך קלה לזכור: קודם נכנסים לבניין (ימינה או שמאלה בציר x), ורק אחר כך עולים או יורדים במעלית (למעלה או למטה בציר y).',
    },
  },

  // ==================== GRADE 7 GEOMETRY ====================
  {
    id: 'geo-angles-parallel-7',
    subject: 'geometry',
    grade: 7,
    strand: 'geometry',
    strandLabel: 'גאומטריה — זוויות (כיתה ז׳)',
    title: 'זוויות צמודות, קודקודיות וזוויות בין מקבילים (כיתה ז׳)',
    shortDesc: 'חישוב זוויות משלימות ל-180°, זוויות קודקודיות שוות, מתחלפות ומתאימות',
    keywords: ['זוויות צמודות', 'זוויות קודקודיות', 'זוויות מתחלפות', 'זוויות מתאימות', 'מקבילים', 'כיתה ז'],
    icon: '📐',
    summary: {
      title: 'חוקי הזהב של הזוויות (כיתה ז׳)',
      rules: [
        {
          heading: 'זוויות צמודות (על קו ישר) — סכומן תמיד 180°',
          body: 'שתי זוויות צמודות המונחות יחד על אותו קו ישר יוצרות זווית שטוחה של 180°. כדי למצוא אחת מהן מחסרים את השנייה מ-180°.',
          example: 'אם זווית אחת היא 65°, הזווית הצמודה לה היא: 180° - 65° = 115°',
          exampleDir: 'rtl',
        },
        {
          heading: 'זוויות קודקודיות (צורת X) — תמיד שוות זו לזו',
          body: 'כששני ישרים נחתכים בצורת X, הזוויות שנמצאות זו מול זו נקראות זוויות קודקודיות, והן תמיד שוות בגודלן.',
          example: 'אם הזווית העליונה היא 50°, גם הזווית הקודקודית שמולה היא 50°',
          exampleDir: 'rtl',
        },
        {
          heading: 'זוויות בין ישרים מקבילים (מתאימות, מתחלפות וחד-צדדיות)',
          body: 'כשישר חותך שני ישרים מקבילים: זוויות מתאימות (צורת F) שוות זו לזו, זוויות מתחלפות (צורת Z) שוות זו לזו, וסכום זוויות חד-צדדיות הוא 180°.',
          example: 'זווית מתאימה ל-72° בין ישרים מקבילים שווה בדיוק 72°',
          exampleDir: 'rtl',
        },
      ],
      tip: 'כשרואים זוויות צמודות על קו ישר, חושבים מיד על 180°. כשרואים שני ישרים נחתכים בצורת X, הזוויות שמול זו לזו שוות.',
    },
  },
  {
    id: 'geo-polygons-area-7',
    subject: 'geometry',
    grade: 7,
    strand: 'geometry',
    strandLabel: 'גאומטריה — מצולעים ושטחים (כיתה ז׳)',
    title: 'משולשים מיוחדים, שטח טרפז ומצולעים מורכבים (כיתה ז׳)',
    shortDesc: 'זוויות בסיס במשולש שווה-שוקיים, נוסחת שטח טרפז ופירוק צורות מורכבות',
    keywords: ['טרפז', 'שטח טרפז', 'שווה שוקיים', 'שווה צלעות', 'צורה מורכבת', 'כיתה ז'],
    icon: '🔷',
    summary: {
      title: 'משולשים מיוחדים ושטח טרפז (כיתה ז׳)',
      rules: [
        {
          heading: 'משולש שווה-שוקיים: זוויות הבסיס תמיד שוות',
          body: 'סכום הזוויות במשולש הוא 180°, ובמשולש שווה-שוקיים שתי זוויות הבסיס שוות זו לזו. אם זווית הראש היא 40°, נותרות 140° לשתי זוויות הבסיס יחד (180° - 40°), וכל אחת מהן שווה 70°.',
          example: 'במשולש שווה-שוקיים שזווית הראש שלו 40°, כל זווית בסיס היא: (180° - 40°) ÷ 2 = 70°',
          exampleDir: 'rtl',
        },
        {
          heading: 'נוסחת שטח טרפז',
          body: 'מחברים את אורכי שני הבסיסים המקבילים (בסיס עליון ועוד בסיס תחתון), כופלים בגובה הטרפז ומחלקים ב-2.',
          example: 'בסיסים 6 ס״מ ו-10 ס״מ, גובה 4 ס״מ: ((6 + 10) × 4) ÷ 2 = 32 סמ״ר',
          exampleDir: 'rtl',
        },
        {
          heading: 'שטח צורה מורכבת (צורת L או צורת בית)',
          body: 'מחלקים את הצורה המורכבת בעזרת קו עזר לצורות פשוטות (כמו שני מלבנים או מלבן ומשולש), מחשבים את שטח כל חלק בנפרד ומחברים.',
          example: 'שטח כולל = שטח מלבן א׳ + שטח מלבן ב׳',
          exampleDir: 'rtl',
        },
      ],
      tip: 'כדאי לזכור את שטח הטרפז כך: ממוצע שני הבסיסים כפול הגובה.',
    },
  },

  // ==================== GRADE 7 ENGLISH (CEFR A2) ====================
  {
    id: 'eng-past-prog-7',
    subject: 'english',
    grade: 7,
    strand: 'grammar',
    strandLabel: 'דקדוק אנגלית (כיתה ז׳)',
    title: 'Past Progressive (עבר ממושך) מול Past Simple (כיתה ז׳)',
    shortDesc: 'שימוש ב-was / were + V-ing לתיאור פעולה ממושכת בעבר וחיבור עם when / while',
    keywords: ['past progressive', 'was', 'were', 'while', 'when', 'עבר ממושך', 'כיתה ז'],
    icon: '⏱️',
    summary: {
      title: 'Past Progressive — מה היה באמצע לקרות בעבר?',
      rules: [
        {
          heading: 'המבנה: was או were + פועל עם ing',
          body: 'עם I, He, She, It משתמשים ב-was. עם You, We, They משתמשים ב-were. לאחר מכן מוסיפים לפועל סיומת ing.',
          example: 'I was reading a book. | They were playing chess.',
          exampleDir: 'ltr',
        },
        {
          heading: 'פעולה ארוכה (Past Progressive) שנקטעה בפעולה קצרה (Past Simple)',
          body: 'נדמיין סרט שמתנגן ברקע (was או were + פועל עם ing) ופתאום מתרחשת פעולה קצרה (Past Simple). אחרי while מופיע לרוב Past Progressive, ואחרי when מופיע לרוב Past Simple.',
          example: 'I was studying when my friend called.',
          exampleDir: 'ltr',
        },
        {
          heading: 'שלילה ושאלה',
          body: "בשלילה מוסיפים not (wasn't או weren't). בשאלה מעבירים את Was או Were לתחילת המשפט.",
          example: "Were you sleeping at 9 PM? — No, I wasn't.",
          exampleDir: 'ltr',
        },
      ],
      tip: 'כדאי לזכור: While (בזמן ש...) מלווה לרוב פעולה ממושכת עם ing, ו-When (כאשר...) מלווה לרוב פעולה קצרה ופתאומית.',
    },
  },
  {
    id: 'eng-modals-cond-7',
    subject: 'english',
    grade: 7,
    strand: 'grammar',
    strandLabel: 'דקדוק אנגלית (כיתה ז׳)',
    title: 'Modals (should / must / have to) ותנאי ראשון (First Conditional — כיתה ז׳)',
    shortDesc: 'מתן עצות, חובה ואפשרות באנגלית + משפטי תנאי: If + Present, will...',
    keywords: ['modals', 'should', 'must', 'have to', 'conditional', 'if', 'תנאי ראשון', 'כיתה ז'],
    icon: '💡',
    summary: {
      title: 'Modals ומשפטי תנאי ראשון (כיתה ז׳)',
      rules: [
        {
          heading: 'פעלי מודל (Modals) — אחריהם תמיד פועל בסיסי (V1) נקי',
          body: 'should מבטא עצה (כדאי), must ו-have to מבטאים חובה (חייבים), ו-might ו-could מבטאים אפשרות (אולי או אפשר). אחרי modal כמו should או must לא מוסיפים s, ed או ing.',
          example: 'You should drink water. | He must finish his homework.',
          exampleDir: 'ltr',
        },
        {
          heading: 'משפט תנאי ראשון (First Conditional): אם יקרה X, אז יקרה Y',
          body: 'בחלק של ה-If כותבים תמיד Present Simple (לעולם לא will אחרי If), ובחלק התוצאה כותבים will + פועל בסיסי (V1).',
          example: 'If it rains tomorrow, we will stay inside.',
          exampleDir: 'ltr',
        },
        {
          heading: 'מתי משתמשים ב-has to לעומת have to?',
          body: 'עם He, She, It משתמשים ב-has to, ועם I, You, We, They משתמשים ב-have to.',
          example: 'She has to wake up early. | We have to study.',
          exampleDir: 'ltr',
        },
      ],
      tip: 'כלל ברזל במבחנים: אחרי If במשפט תנאי ראשון לא כותבים will — לדוגמה: If you study, you will succeed.',
    },
  },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function qid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Procedural question generator for all 12 official MoE Grade 3 & Grade 7 expansion topics!
 */
export function generateExpandedTopicQuestion(
  topicId: string,
  grade: GradeLevel,
  subSkill?: string,
  difficulty: QuestionDifficulty = 'standard'
): Question | null {
  switch (topicId) {
    case 'math-place-value-3': {
      const mode =
        subSkill ||
        (difficulty === 'basic'
          ? pick(['digit-val', 'expanded'])
          : difficulty === 'challenge'
            ? pick(['digit-val', 'expanded', 'round'])
            : pick(['digit-val', 'expanded', 'round']));

      // Ensure unique digits so asking for "the digit X" is always unambiguous
      const pool = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const th = pool[0];
      const hu = difficulty === 'challenge' && mode === 'expanded' ? 0 : pool[1];
      const te = difficulty === 'challenge' && mode === 'expanded' && hu !== 0 ? 0 : pool[2];
      const on = pool[3];
      const num = th * 1000 + hu * 100 + te * 10 + on;

      if (mode === 'digit-val') {
        const askPlace = pick([
          { label: 'המאות', digit: hu, val: hu * 100, mult: 100 },
          { label: 'האלפים', digit: th, val: th * 1000, mult: 1000 },
          ...(difficulty !== 'basic' ? [{ label: 'העשרות', digit: te, val: te * 10, mult: 10 }] : []),
        ]);
        const ans = askPlace.val.toLocaleString('en-US');
        const candVals = [
          askPlace.val,
          askPlace.digit * 10,
          askPlace.digit * 100,
          askPlace.digit * 1000,
          askPlace.digit * 10000,
        ];
        const optSet = new Set<string>([ans]);
        for (const v of candVals) {
          if (optSet.size < 4 && v > 0) optSet.add(v.toLocaleString('en-US'));
        }
        return {
          id: qid('mpv3'),
          topicId,
          subject: 'math',
          grade: 3,
          strand: 'numbers',
          kind: 'multiple-choice',
          subSkill: 'digit-val',
          difficulty,
          promptHe: `מהו הערך של הספרה ${askPlace.digit} במספר ${num.toLocaleString('en-US')}?`,
          stimulus: num.toLocaleString('en-US'),
          stimulusDir: 'ltr',
          options: shuffle(Array.from(optSet)),
          correctAnswer: ans,
          hints: [
            'ספרו את המקומות מימין לשמאל: אחדות, עשרות, מאות, אלפים.',
            'למשל: במספר 2,531 הספרה 5 נמצאת במקום המאות ולכן ערכה 500, והספרה 2 במקום האלפים ולכן ערכה 2,000.',
          ],
          explanationSteps: [
            `פירוק המספר: ${num.toLocaleString('en-US')} = ${th * 1000} + ${hu * 100} + ${te * 10} + ${on}`,
            `הספרה ${askPlace.digit} נמצאת במקום ${askPlace.label}, ולכן ערכה ${askPlace.digit} × ${askPlace.mult.toLocaleString('en-US')} = ${ans}!`,
          ],
        };
      }
      if (mode === 'expanded') {
        const parts = [th * 1000, hu * 100, te * 10, on].filter((v) => v > 0);
        const expanded = parts.join(' + ');
        return {
          id: qid('mpv3b'),
          topicId,
          subject: 'math',
          grade: 3,
          strand: 'numbers',
          kind: 'numeric-input',
          subSkill: 'expanded',
          difficulty,
          promptHe: 'איזה מספר מתקבל מהפירוק העשרוני הבא?',
          stimulus: `${expanded} = ?`,
          stimulusDir: 'ltr',
          correctAnswer: String(num),
          acceptedAnswers: [num.toLocaleString('en-US')],
          hints: [
            'כתבו כל ספרה במקום המתאים לה: אלפים, מאות, עשרות ואחדות.',
            'אם מקום מסוים חסר בפירוק (כמו מאות או עשרות), כותבים בו 0 שומר-מקום!',
          ],
          explanationSteps: [
            `מחברים כל מקום בנפרד: ${expanded} = ${num.toLocaleString('en-US')}`,
          ],
        };
      }
      const roundToHundreds = difficulty === 'challenge';
      if (roundToHundreds) {
        const baseH = randInt(12, 88) * 100;
        const rem = pick([18, 24, 37, 42, 56, 63, 78, 84]);
        const roundBase = baseH + rem;
        const rounded = rem >= 50 ? baseH + 100 : baseH;
        const roundSet = new Set<string>([String(rounded)]);
        for (const c of [rem >= 50 ? baseH : baseH + 100, baseH + 200, Math.max(100, baseH - 100), Math.round(roundBase / 10) * 10]) {
          if (c > 0 && roundSet.size < 4) roundSet.add(String(c));
        }
        return {
          id: qid('mpv3ch'),
          topicId,
          subject: 'math',
          grade: 3,
          strand: 'numbers',
          kind: 'multiple-choice',
          subSkill: 'round',
          difficulty,
          promptHe: `עגלו את המספר ${roundBase.toLocaleString('en-US')} למאות הקרובות:`,
          stimulus: `${roundBase.toLocaleString('en-US')} ≈ ?`,
          stimulusDir: 'ltr',
          options: shuffle(Array.from(roundSet)),
          correctAnswer: String(rounded),
          hints: [
            'כדי לעגל למאות, מסתכלים על ספרת העשרות.',
            'אם ספרת העשרות היא 5 ומעלה עולים למאה הבאה; אם היא 4 ומטה נשארים במאה הנוכחית.',
          ],
          explanationSteps: [
            `ספרת העשרות ב-${roundBase} היא ${Math.floor(rem / 10)}.`,
            `לכן בעיגול למאות הקרובות: ${roundBase} ≈ ${rounded}.`,
          ],
        };
      }
      const roundBase = randInt(12, 89) * 10 + pick([2, 3, 7, 8]);
      const rounded = Math.round(roundBase / 10) * 10;
      const roundCandidates = [
        rounded,
        rounded + 10,
        rounded - 10,
        Math.round(roundBase / 100) * 100,
        rounded + 20,
        Math.max(10, rounded - 20),
        rounded + 30,
      ];
      const roundSet = new Set<string>([String(rounded)]);
      for (const c of roundCandidates) {
        if (c > 0 && roundSet.size < 4) roundSet.add(String(c));
      }
      const opts = shuffle(Array.from(roundSet));
      return {
        id: qid('mpv3c'),
        topicId,
        subject: 'math',
        grade: 3,
        strand: 'numbers',
        kind: 'multiple-choice',
        subSkill: 'round',
        difficulty,
        promptHe: `עגלו את המספר ${roundBase} לעשרת הקרובה:`,
        stimulus: `${roundBase} ≈ ?`,
        stimulusDir: 'ltr',
        options: opts,
        correctAnswer: String(rounded),
        hints: [
          'הסתכלו על ספרת האחדות (הספרה הימנית ביותר).',
          'אם ספרת האחדות היא 5 ומעלה עולים לעשרת הבאה; אם היא 4 ומטה נשארים בעשרת הנוכחית.',
        ],
        explanationSteps: [
          `ספרת האחדות ב-${roundBase} היא ${roundBase % 10}.`,
          `לכן בעיגול לעשרת הקרובה: ${roundBase} ≈ ${rounded}.`,
        ],
      };
    }

    case 'math-frac-basic-3': {
      const denPool = difficulty === 'basic' ? [2, 3, 4] : difficulty === 'challenge' ? [5, 6, 8, 10] : [3, 4, 5, 6, 8];
      const den = pick(denPool);
      const num = randInt(1, den - 1);
      const ans = `${num}/${den}`;
      const distractors: string[] = [ans];
      const usedValues = new Set<string>([`${(num / den).toFixed(6)}`]);
      const candidatePairs: [number, number][] = [
        [den - num, den],
        [num, den + 1],
        [num, Math.max(2, den - 1)],
        [Math.min(den - 1, num + 1), den],
        [Math.max(1, num - 1), den],
      ];
      for (const [n2, d2] of candidatePairs) {
        if (distractors.length >= 4) break;
        if (n2 <= 0 || d2 <= n2) continue;
        const valKey = (n2 / d2).toFixed(6);
        if (n2 * den === num * d2 || usedValues.has(valKey)) continue;
        usedValues.add(valKey);
        distractors.push(`${n2}/${d2}`);
      }
      let guard = 0;
      while (distractors.length < 4 && guard++ < 80) {
        const d2 = pick([2, 3, 4, 5, 6, 8, 10]);
        const n2 = randInt(1, d2 - 1);
        const valKey = (n2 / d2).toFixed(6);
        if (n2 * den === num * d2 || usedValues.has(valKey)) continue;
        usedValues.add(valKey);
        distractors.push(`${n2}/${d2}`);
      }
      return {
        id: qid('mfb3'),
        topicId,
        subject: 'math',
        grade: 3,
        strand: 'fractions',
        kind: 'multiple-choice',
        subSkill: subSkill || 'visual-pie',
        difficulty,
        promptHe: 'איזה שבר מתאר את החלק הצבוע באיור?',
        diagram: { type: 'fraction-pie', data: { num, den } },
        options: shuffle(distractors),
        correctAnswer: ans,
        hints: [
          'ספרו כמה חלקים שווים יש בכל העיגול — זהו המכנה (למטה).',
          'ספרו כמה חלקים צבועים — זהו המונה (למעלה).',
        ],
        explanationSteps: [
          `בסך הכל השלם מחולק ל-${den} חלקים שווים (מכנה = ${den}).`,
          `מתוכם צבועים ${num} חלקים (מונה = ${num}).`,
          `לכן השבר הוא: ${ans}`,
        ],
      };
    }

    case 'geo-perimeter-3': {
      const mode =
        subSkill ||
        (difficulty === 'basic'
          ? pick(['square-perim', 'triangle-perim'])
          : difficulty === 'challenge'
            ? pick(['rect-perim', 'triangle-perim'])
            : pick(['triangle-perim', 'square-perim', 'rect-perim']));

      if (mode === 'triangle-perim') {
        const minS = difficulty === 'basic' ? 3 : difficulty === 'challenge' ? 7 : 4;
        const maxS = difficulty === 'basic' ? 8 : difficulty === 'challenge' ? 16 : 12;
        const a = randInt(minS, maxS);
        const b = randInt(minS, maxS);
        const c = randInt(Math.max(minS, Math.abs(a - b) + 2), a + b - 2);
        const p = a + b + c;
        return {
          id: qid('gp3'),
          topicId,
          subject: 'geometry',
          grade: 3,
          strand: 'geometry',
          kind: 'numeric-input',
          subSkill: 'triangle-perim',
          difficulty,
          promptHe: `אורכי צלעותיו של משולש הם ${a} ס״מ, ${b} ס״מ ו-${c} ס״מ. מהו ההיקף של המשולש (בס״מ)?`,
          correctAnswer: String(p),
          hints: [
            'היקף של מצולע הוא אורך הגדר שמקיפה אותו מסביב.',
            'למשולש יש 3 צלעות — חברו את אורכי כל שלוש הצלעות יחד!',
          ],
          explanationSteps: [
            `מחברים את כל שלוש הצלעות: ${a} + ${b} + ${c} = ${p} ס״מ.`,
          ],
        };
      }
      if (mode === 'rect-perim') {
        const w = randInt(difficulty === 'challenge' ? 7 : 4, difficulty === 'challenge' ? 15 : 10);
        const h = randInt(3, w - 1);
        const p = 2 * (w + h);
        return {
          id: qid('gp3r'),
          topicId,
          subject: 'geometry',
          grade: 3,
          strand: 'geometry',
          kind: 'numeric-input',
          subSkill: 'rect-perim',
          difficulty,
          promptHe: `אורך מלבן הוא ${w} ס״מ ורוחבו ${h} ס״מ. מהו היקף המלבן (בס״מ)?`,
          diagram: { type: 'rect-grid', data: { width: w, height: h, unit: 'ס״מ', highlightPerimeter: true } },
          correctAnswer: String(p),
          hints: [
            'זכרו: במלבן יש 4 צלעות — שתי צלעות ארוכות ושתי צלעות קצרות!',
            'חברו את כל ארבע הצלעות מסביב (לא רק שתיים!).',
          ],
          explanationSteps: [
            `היקף המלבן הוא סכום כל 4 הצלעות: ${w} + ${h} + ${w} + ${h} = ${p} ס״מ.`,
          ],
        };
      }
      const side = randInt(difficulty === 'basic' ? 3 : 5, difficulty === 'challenge' ? 18 : 12);
      const p = side * 4;
      return {
        id: qid('gp3b'),
        topicId,
        subject: 'geometry',
        grade: 3,
        strand: 'geometry',
        kind: 'numeric-input',
        subSkill: 'square-perim',
        difficulty,
        promptHe: `אורך צלע של ריבוע הוא ${side} ס״מ. מהו ההיקף של הריבוע (בס״מ)?`,
        diagram: { type: 'rect-grid', data: { width: side, height: side, unit: 'ס״מ', highlightPerimeter: true } },
        correctAnswer: String(p),
        hints: [
          'לריבוע יש 4 צלעות שוות בדיוק!',
          'כפלו את אורך הצלע ב-4 (או חברו אותה 4 פעמים).',
        ],
        explanationSteps: [
          `היקף ריבוע = 4 × צלע: 4 × ${side} = ${p} ס״מ.`,
        ],
      };
    }

    case 'eng-basics-3': {
      const bank = [
        {
          sub: 'grammar',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'השלימו את המשפט הראשון באנגלית (אני במצב רוח שמח היום!):',
          stimulus: 'I ___ happy today!',
          options: ['am', 'is', 'are', 'have'],
          ans: 'am',
          audio: 'I am happy today!',
          exp: 'אחרי I (אני) תמיד משתמשים ב-am!',
        },
        {
          sub: 'grammar',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'השלימו נכון (שימו לב לאות הראשונה של המילה apple!):',
          stimulus: 'This is ___ apple.',
          options: ['an', 'a', 'are', 'am'],
          ans: 'an',
          audio: 'This is an apple.',
          exp: 'לפני מילה שמתחילה בצליל ניקוד (a, e, i, o, u) כותבים an!',
        },
        {
          sub: 'grammar',
          tier: 'standard' as QuestionDifficulty,
          promptHe: 'איך אומרים באנגלית "יש לי תיק כחול"?',
          stimulus: 'I ___ a blue bag.',
          options: ['have', 'am', 'is', 'this'],
          ans: 'have',
          audio: 'I have a blue bag.',
          exp: 'I have פירושו "יש לי"!',
        },
        {
          sub: 'vocab',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'איזה צבע הוא "yellow"?',
          stimulus: 'The sun is yellow.',
          options: ['צהוב', 'כחול', 'ירוק', 'אדום'],
          ans: 'צהוב',
          audio: 'The sun is yellow.',
          exp: 'yellow = צהוב!',
        },
        {
          sub: 'grammar',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'איך אומרים "חתול שחור" באנגלית (שימו לב לסדר המילים!)?',
          stimulus: 'This is a ___ .',
          options: ['black cat', 'cat black', 'cat is black', 'red dog'],
          ans: 'black cat',
          audio: 'This is a black cat.',
          exp: 'באנגלית הצבע תמיד מגיע לפני שם העצם: black cat!',
        },
        {
          sub: 'vocab',
          tier: 'standard' as QuestionDifficulty,
          promptHe: 'איזה מספר הוא "seven"?',
          stimulus: 'I have seven books.',
          options: ['7', '6', '8', '5'],
          ans: '7',
          audio: 'I have seven books.',
          exp: 'seven = שבע (7)!',
        },
        {
          sub: 'vocab',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'איזו חיה היא "dog"?',
          stimulus: 'This is a friendly dog.',
          options: ['כלב', 'חתול', 'ציפור', 'דג'],
          ans: 'כלב',
          audio: 'This is a friendly dog.',
          exp: 'dog = כלב!',
        },
      ];
      let pool = subSkill ? bank.filter((b) => b.sub === subSkill) : bank;
      if (pool.length === 0) pool = bank;
      if (!subSkill) {
        const diffPool =
          difficulty === 'basic'
            ? pool.filter((b) => b.tier !== 'challenge')
            : difficulty === 'challenge'
              ? pool.filter((b) => b.tier !== 'basic')
              : pool;
        if (diffPool.length > 0) pool = diffPool;
      }
      const item = pickNonRepeating('eng-basics-3', pool, (b) => b.stimulus);
      return {
        id: qid('eb3'),
        topicId,
        subject: 'english',
        grade: 3,
        strand: 'vocabulary',
        kind: 'multiple-choice',
        subSkill: item.sub,
        difficulty,
        promptHe: item.promptHe,
        stimulus: item.stimulus,
        stimulusDir: 'ltr',
        audioText: item.audio,
        options: shuffle(item.options),
        correctAnswer: item.ans,
        hints: ['קראו את המשפט בקול ובדקו איזו מילה מתאימה.', 'זכרו: I am, This is a/an, I have.'],
        explanationSteps: [item.exp],
      };
    }

    case 'math-integers-7': {
      const mode =
        subSkill ||
        (difficulty === 'basic'
          ? pick(['add', 'sub-neg'])
          : pick(['add', 'sub-neg', 'mul']));
      const hi = difficulty === 'basic' ? 8 : difficulty === 'challenge' ? 24 : 15;

      if (mode === 'add') {
        const a = -randInt(2, Math.min(18, hi));
        const b = randInt(3, hi);
        const ans = a + b;
        return {
          id: qid('mi7a'),
          topicId,
          subject: 'math',
          grade: 7,
          strand: 'algebra',
          kind: 'numeric-input',
          subSkill: 'add',
          difficulty,
          promptHe: 'חשבו בעזרת ציר המספרים (מספרים מכוונים):',
          stimulus: `${a} + ${b} = ?`,
          stimulusDir: 'ltr',
          correctAnswer: String(ans),
          hints: [
            `מתחילים ב-(${a}) על ציר המספרים והולכים ${b} צעדים ימינה.`,
            'חשבו על מעלית: יורדים לקומה שלילית ואז עולים למעלה — בדקו אם עוברים את קומה 0!',
          ],
          explanationSteps: [
            `מתחילים ב-(${a}) וזזים ${b} ימינה על ציר המספרים:`,
            `(${a}) + ${b} = ${ans}`,
          ],
        };
      }
      if (mode === 'sub-neg') {
        const a = randInt(-Math.min(12, hi), Math.min(12, hi)) || 4;
        const b = randInt(2, Math.min(12, hi));
        const ans = a + b;
        return {
          id: qid('mi7b'),
          topicId,
          subject: 'math',
          grade: 7,
          strand: 'algebra',
          kind: 'numeric-input',
          subSkill: 'sub-neg',
          difficulty,
          promptHe: 'פתרו את תרגיל החיסור במספרים מכוונים (זכרו מה קורה לשני מינוסים צמודים!):',
          stimulus: `${a} - (-${b}) = ?`,
          stimulusDir: 'ltr',
          correctAnswer: String(ans),
          hints: [
            'חיסור של מספר שלילי הופך לחיבור (+)!',
            'למשל: 4 - (-3) הופך ל-4 + 3 = 7. הפכו את שני המינוסים לפלוס וחשבו!',
          ],
          explanationSteps: [
            `שני מינוסים צמודים הופכים לפלוס: ${a} - (-${b}) = ${a} + ${b}`,
            `מחשבים: ${a} + ${b} = ${ans}`,
          ],
        };
      }
      const a = -randInt(2, difficulty === 'challenge' ? 12 : 8);
      const b = pick([-1, 1]) * randInt(2, difficulty === 'challenge' ? 11 : 7);
      const ans = a * b;
      return {
        id: qid('mi7c'),
        topicId,
        subject: 'math',
        grade: 7,
        strand: 'algebra',
        kind: 'numeric-input',
        subSkill: 'mul',
        difficulty,
        promptHe: 'חשבו את המכפלה במספרים מכוונים (שימו לב לכלל הסימנים!):',
        stimulus: `(${a}) × (${b}) = ?`,
        stimulusDir: 'ltr',
        correctAnswer: String(ans),
        hints: [
          'קודם קובעים את הסימן: שווים → פלוס (+), שונים → מינוס (-).',
          'אחר כך כופלים את הערכים המוחלטים (המספרים בלי הסימן) ומצרפים את הסימן שקבעתם!',
        ],
        explanationSteps: [
          `כלל הסימנים: ${b < 0 ? 'מינוס כפול מינוס = פלוס (+)' : 'מינוס כפול פלוס = מינוס (-)'}.`,
          `(${a}) × (${b}) = ${ans}`,
        ],
      };
    }

    case 'math-algebra-expr-7': {
      const mode =
        subSkill ||
        (difficulty === 'basic'
          ? 'substitute'
          : difficulty === 'challenge'
            ? pick(['combine-like', 'distribute'])
            : pick(['substitute', 'combine-like']));

      if (mode === 'substitute') {
        const a = randInt(2, difficulty === 'challenge' ? 9 : 6);
        const b = randInt(1, difficulty === 'challenge' ? 18 : 12);
        const xVal = randInt(2, difficulty === 'basic' ? 6 : 9);
        const ans = a * xVal + b;
        return {
          id: qid('mae7a'),
          topicId,
          subject: 'math',
          grade: 7,
          strand: 'algebra',
          kind: 'numeric-input',
          subSkill: 'substitute',
          difficulty,
          promptHe: `חשבו את ערך הביטוי האלגברי כאשר x = ${xVal}:`,
          stimulus: `${a}x + ${b} = ?`,
          stimulusDir: 'ltr',
          correctAnswer: String(ans),
          hints: [
            `זכרו: ${a}x פירושו ${a} × x.`,
            'הציבו את ערך x במקום האות ובצעו קודם את הכפל ורק אחר כך את החיבור.',
          ],
          explanationSteps: [
            `מציבים x = ${xVal}: ${a} × ${xVal} + ${b}`,
            `כפל לפני חיבור: ${a * xVal} + ${b} = ${ans}`,
          ],
        };
      }
      if (mode === 'distribute') {
        const a = randInt(2, 6);
        const b = randInt(2, 7);
        const ans = `${a}x + ${a * b}`;
        const optSet = new Set<string>([ans]);
        for (const cand of [
          `${a}x + ${b}`,
          `${a + b}x`,
          `${a}x + ${a + b}`,
          `${a * b}x + ${a}`,
        ]) {
          if (optSet.size < 4) optSet.add(cand);
        }
        return {
          id: qid('mae7d'),
          topicId,
          subject: 'math',
          grade: 7,
          strand: 'algebra',
          kind: 'multiple-choice',
          subSkill: 'distribute',
          difficulty,
          promptHe: 'פתחו סוגריים בעזרת חוק הפילוג:',
          stimulus: `${a}(x + ${b})`,
          stimulusDir: 'ltr',
          options: shuffle(Array.from(optSet)),
          correctAnswer: ans,
          hints: [
            'בחוק הפילוג, המספר שלפני הסוגריים כופל כל אחד מהאיברים שבתוך הסוגריים!',
            'למשל: 3(x + 4) = 3x + 12 (כופלים גם את x וגם את 4).',
          ],
          explanationSteps: [
            `כופלים את שני האיברים שבתוך הסוגריים ב-${a}:`,
            `${a} × x + ${a} × ${b} = ${ans}`,
          ],
        };
      }
      const a = randInt(2, 6);
      const c = randInt(2, 5);
      const b = randInt(1, 7);
      const d = randInt(2, 8);
      const ans = `${a + c}x + ${b + d}`;
      const exprSet = new Set<string>([ans]);
      const exprCands = [
        `${a + c + b + d}x`,
        `${a + c}x + ${Math.abs(b - d) + 1}`,
        `${a * c}x + ${b + d}`,
        `${a + c + 1}x + ${b + d}`,
        `${a + c}x + ${b + d + 2}`,
      ];
      for (const cand of exprCands) {
        if (exprSet.size < 4) exprSet.add(cand);
      }
      return {
        id: qid('mae7b'),
        topicId,
        subject: 'math',
        grade: 7,
        strand: 'algebra',
        kind: 'multiple-choice',
        subSkill: 'combine-like',
        difficulty,
        promptHe: 'כנסו איברים דומים ופַּשְּׁטוּ את הביטוי האלגברי:',
        stimulus: `${a}x + ${b} + ${c}x + ${d}`,
        stimulusDir: 'ltr',
        options: shuffle(Array.from(exprSet)),
        correctAnswer: ans,
        hints: [
          'מחברים x-ים רק עם x-ים, ומספרים חופשיים רק עם מספרים חופשיים!',
          'למשל: ב-2x + 3 + 4x + 1 מכנסים (2x + 4x) ו-(3 + 1) ומקבלים 6x + 4.',
        ],
        explanationSteps: [
          `מכנסים את איברי ה-x: ${a}x + ${c}x = ${a + c}x`,
          `מכנסים את המספרים החופשיים: ${b} + ${d} = ${b + d}`,
          `הביטוי המפושט: ${ans}`,
        ],
      };
    }

    case 'math-equations-7': {
      const mode =
        subSkill ||
        (difficulty === 'basic'
          ? 'two-step'
          : difficulty === 'challenge'
            ? 'with-paren'
            : pick(['two-step', 'with-paren']));

      if (mode === 'two-step') {
        const a = randInt(2, difficulty === 'basic' ? 4 : 6);
        const x = randInt(2, difficulty === 'basic' ? 7 : 10);
        const b = randInt(3, 15);
        const rhs = a * x + b;
        return {
          id: qid('meq7a'),
          topicId,
          subject: 'math',
          grade: 7,
          strand: 'algebra',
          kind: 'numeric-input',
          subSkill: 'two-step',
          difficulty,
          promptHe: 'פתרו את המשוואה ומצאו מה שווה x:',
          stimulus: `${a}x + ${b} = ${rhs}`,
          stimulusDir: 'ltr',
          correctAnswer: String(x),
          acceptedAnswers: [`x=${x}`, `x = ${x}`],
          hints: [
            'שלב 1 (מאזניים): בטלו קודם את המספר החופשי על ידי חיסורו משני האגפים.',
            'שלב 2: חלקו את התוצאה במקדם של x כדי לבודד את x.',
          ],
          explanationSteps: [
            `מפחיתים ${b} משני האגפים: ${a}x = ${rhs} - ${b} = ${a * x}`,
            `מחלקים ב-${a}: x = ${a * x} ÷ ${a} = ${x}`,
            `בדיקה: ${a} × ${x} + ${b} = ${rhs} ✓`,
          ],
        };
      }
      const a = randInt(2, 5);
      const b = randInt(2, 6);
      const x = randInt(2, 8);
      const rhs = a * (x + b);
      return {
        id: qid('meq7b'),
        topicId,
        subject: 'math',
        grade: 7,
        strand: 'algebra',
        kind: 'numeric-input',
        subSkill: 'with-paren',
        difficulty,
        promptHe: 'פתרו את המשוואה עם סוגריים (מצאו את x):',
        stimulus: `${a}(x + ${b}) = ${rhs}`,
        stimulusDir: 'ltr',
        correctAnswer: String(x),
        acceptedAnswers: [`x=${x}`, `x = ${x}`],
        hints: [
          'אפשר לפתוח סוגריים בחוק הפילוג, או לחלק תחילה את שני האגפים במספר שלפני הסוגריים!',
          'למשל: ב-2(x + 3) = 14 מחלקים ב-2 → x + 3 = 7 → ומחסירים 3.',
        ],
        explanationSteps: [
          `מחלקים את שני האגפים ב-${a}: x + ${b} = ${rhs} ÷ ${a} = ${x + b}`,
          `מפחיתים ${b} משני האגפים: x = ${x + b} - ${b} = ${x}`,
          `בדיקה: ${a} × (${x} + ${b}) = ${a} × ${x + b} = ${rhs} ✓`,
        ],
      };
    }

    case 'math-coords-7': {
      const quad = pick([
        { name: 'רביע I', dirLabel: 'ימין למעלה', sx: 1, sy: 1 },
        { name: 'רביע II', dirLabel: 'שמאל למעלה', sx: -1, sy: 1 },
        { name: 'רביע III', dirLabel: 'שמאל למטה', sx: -1, sy: -1 },
        { name: 'רביע IV', dirLabel: 'ימין למטה', sx: 1, sy: -1 },
      ]);
      const maxCoord = difficulty === 'basic' ? 5 : difficulty === 'challenge' ? 12 : 8;
      const x = quad.sx * randInt(1, maxCoord);
      const y = quad.sy * randInt(1, maxCoord);
      return {
        id: qid('mc7'),
        topicId,
        subject: 'math',
        grade: 7,
        strand: 'algebra',
        kind: 'multiple-choice',
        subSkill: subSkill || 'quadrant',
        difficulty,
        promptHe: `באיזה רביע במערכת הצירים נמצאת הנקודה (${x}, ${y})?`,
        stimulus: `(${x}, ${y})`,
        stimulusDir: 'ltr',
        options: ['רביע I', 'רביע II', 'רביע III', 'רביע IV'],
        correctAnswer: quad.name,
        hints: [
          'המספר הראשון הוא x (חיובי = ימינה, שלילי = שמאלה) והמספר השני הוא y (חיובי = למעלה, שלילי = למטה).',
          'רביע I נמצא בימין למעלה, ואז סופרים נגד כיוון השעון: II (שמאל למעלה), III (שמאל למטה), IV (ימין למטה).',
        ],
        explanationSteps: [
          `בנקודה (${x}, ${y}): x = ${x} (${x > 0 ? 'ימינה' : 'שמאלה'}) ו-y = ${y} (${y > 0 ? 'למעלה' : 'למטה'}).`,
          `לכן הנקודה נמצאת ב${quad.name} (${quad.dirLabel})!`,
        ],
      };
    }

    case 'geo-angles-parallel-7': {
      const mode =
        subSkill ||
        (difficulty === 'basic'
          ? pick(['adjacent', 'vertical'])
          : difficulty === 'challenge'
            ? pick(['adjacent', 'parallel', 'co-interior'])
            : pick(['adjacent', 'vertical', 'parallel']));

      if (mode === 'adjacent') {
        const a = pick([35, 40, 45, 55, 65, 70, 75, 110, 120, 130, 140]);
        const adj = 180 - a;
        return {
          id: qid('gap7a'),
          topicId,
          subject: 'geometry',
          grade: 7,
          strand: 'geometry',
          kind: 'numeric-input',
          subSkill: 'adjacent',
          difficulty,
          promptHe: `שתי זוויות צמודות מונחות על קו ישר. אם זווית אחת היא ${a}°, מהו גודל הזווית הצמודה לה (במעלות)?`,
          diagram: { type: 'angle-protractor', data: { degrees: a, showSupplement: true } },
          correctAnswer: String(adj),
          acceptedAnswers: [`${adj}°`],
          hints: [
            'סכום שתי זוויות צמודות על קו ישר הוא תמיד 180°.',
            'כדי למצוא את הזווית המשלימה, מחסרים את הזווית הנתונה מ-180°.',
          ],
          explanationSteps: [
            `זוויות צמודות משלימות יחד ל-180°:`,
            `180° - ${a}° = ${adj}°`,
          ],
        };
      }
      if (mode === 'vertical') {
        const a = randInt(40, 130);
        return {
          id: qid('gap7b'),
          topicId,
          subject: 'geometry',
          grade: 7,
          strand: 'geometry',
          kind: 'numeric-input',
          subSkill: 'vertical',
          difficulty,
          promptHe: `שני ישרים נחתכים בצורת X. אחת הזוויות היא ${a}°. מהו גודל הזווית הקודקודית שמולה (במעלות)?`,
          stimulus: `α = ${a}°`,
          stimulusDir: 'ltr',
          correctAnswer: String(a),
          acceptedAnswers: [`${a}°`],
          hints: [
            'זוויות קודקודיות נמצאות בדיוק זו מול זו בחיתוך שני ישרים.',
            'זוויות קודקודיות שוות זו לזו תמיד!',
          ],
          explanationSteps: [
            `זוויות קודקודיות תמיד שוות זו לזו, ולכן הזווית שמולה היא בדיוק ${a}°!`,
          ],
        };
      }
      if (mode === 'co-interior') {
        const a = pick([52, 64, 72, 85, 108, 118, 126]);
        const ans = 180 - a;
        return {
          id: qid('gap7ci'),
          topicId,
          subject: 'geometry',
          grade: 7,
          strand: 'geometry',
          kind: 'numeric-input',
          subSkill: 'co-interior',
          difficulty,
          promptHe: `ישר חותך שני ישרים מקבילים ויוצר זווית של ${a}°. מהו גודל הזווית החד-צדדית הפנימית שלה (במעלות)?`,
          stimulus: `a ∥ b,  α = ${a}°`,
          stimulusDir: 'ltr',
          correctAnswer: String(ans),
          acceptedAnswers: [`${ans}°`],
          hints: [
            'בין ישרים מקבילים, זוויות חד-צדדיות פנימיות אינן בהכרח שוות — מה סכומן?',
            'סכום זוויות חד-צדדיות פנימיות בין ישרים מקבילים הוא תמיד 180°!',
          ],
          explanationSteps: [
            `סכום זוויות חד-צדדיות פנימיות בין מקבילים הוא 180°.`,
            `180° - ${a}° = ${ans}°`,
          ],
        };
      }
      const a = randInt(45, 135);
      const kind = pick(['מתאימות', 'מתחלפות']);
      return {
        id: qid('gap7c'),
        topicId,
        subject: 'geometry',
        grade: 7,
        strand: 'geometry',
        kind: 'numeric-input',
        subSkill: 'parallel',
        difficulty,
        promptHe: `ישר חותך שני ישרים מקבילים ויוצר זווית של ${a}°. מהו גודל הזווית ה${kind === 'מתאימות' ? 'מתאימה' : 'מתחלפת'} לה (במעלות)?`,
        stimulus: `a ∥ b,  α = ${a}°`,
        stimulusDir: 'ltr',
        correctAnswer: String(a),
        acceptedAnswers: [`${a}°`],
        hints: [
          'בין ישרים מקבילים, זוויות מתאימות (צורת F) וזוויות מתחלפות (צורת Z) מקיימות קשר שוויון!',
          'אין צורך לחסר מ-180° — שתי הזוויות שוות בגודלן.',
        ],
        explanationSteps: [
          `בין שני ישרים מקבילים, זוויות ${kind} תמיד שוות — לכן β = ${a}°!`,
        ],
      };
    }

    case 'geo-polygons-area-7': {
      const mode = subSkill || pick(['trapezoid-area', 'isosceles-angle']);
      if (mode === 'trapezoid-area') {
        const b1 = randInt(difficulty === 'basic' ? 4 : 5, difficulty === 'challenge' ? 12 : 9);
        const b2 = b1 + randInt(2, difficulty === 'challenge' ? 10 : 6);
        const h = pick(difficulty === 'basic' ? [4, 6] : [4, 6, 8, 10]);
        const area = ((b1 + b2) * h) / 2;
        return {
          id: qid('gpa7a'),
          topicId,
          subject: 'geometry',
          grade: 7,
          strand: 'geometry',
          kind: 'numeric-input',
          subSkill: 'trapezoid-area',
          difficulty,
          promptHe: `בסיסי טרפז הם ${b1} ס״מ ו-${b2} ס״מ, וגובה הטרפז הוא ${h} ס״מ. מהו שטח הטרפז (בסמ״ר)?`,
          diagram: { type: 'quadrilateral', data: { shape: 'trapezoid', topBase: b1, base: b2, height: h } },
          correctAnswer: String(area),
          hints: [
            'נוסחת שטח טרפז: (סכום הבסיסים × הגובה) חלקי 2.',
            'למשל: לטרפז עם בסיסים 4 ו-6 וגובה 4 — ((4 + 6) × 4) ÷ 2 = 20 סמ״ר.',
          ],
          explanationSteps: [
            `סכום הבסיסים: ${b1} + ${b2} = ${b1 + b2}`,
            `כופלים בגובה: ${b1 + b2} × ${h} = ${(b1 + b2) * h}`,
            `מחלקים ב-2: ${(b1 + b2) * h} ÷ 2 = ${area} סמ״ר`,
          ],
        };
      }
      const topAngle = pick(difficulty === 'basic' ? [40, 60, 80, 100] : [20, 30, 40, 50, 70, 80, 100, 110]);
      const baseAngle = (180 - topAngle) / 2;
      return {
        id: qid('gpa7b'),
        topicId,
        subject: 'geometry',
        grade: 7,
        strand: 'geometry',
        kind: 'numeric-input',
        subSkill: 'isosceles-angle',
        difficulty,
        promptHe: `במשולש שווה-שוקיים זווית הראש היא ${topAngle}°. מהו גודל כל אחת מזוויות הבסיס (במעלות)?`,
        correctAnswer: String(baseAngle),
        acceptedAnswers: [`${baseAngle}°`],
        hints: [
          'סכום הזוויות במשולש הוא 180°, ובמשולש שווה-שוקיים שתי זוויות הבסיס שוות!',
          'שלב 1: חסרו את זווית הראש מ-180°. שלב 2: חלקו את מה שנשאר שווה בשווה ל-2.',
        ],
        explanationSteps: [
          `לשתי זוויות הבסיס יחד נשאר: 180° - ${topAngle}° = ${180 - topAngle}°`,
          `מחלקים ב-2 כי הן שוות: ${180 - topAngle}° ÷ 2 = ${baseAngle}°`,
        ],
      };
    }

    case 'eng-past-prog-7': {
      const items = [
        {
          sub: 'was-were',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'השלימו נכון ב-Past Progressive (פעולה ממושכת בעבר):',
          stimulus: 'I ___ studying when my friend called.',
          options: ['was', 'were', 'am', 'is'],
          ans: 'was',
          audio: 'I was studying when my friend called.',
          exp: 'עם I בעבר ממושך משתמשים ב-was + V-ing.',
        },
        {
          sub: 'was-were',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'השלימו את המשפט בעבר ממושך (They):',
          stimulus: 'They ___ walking in Jerusalem when it started to rain.',
          options: ['were', 'was', 'are', 'did'],
          ans: 'were',
          audio: 'They were walking in Jerusalem when it started to rain.',
          exp: 'עם They / We / You משתמשים תמיד ב-were!',
        },
        {
          sub: 'while-when',
          tier: 'standard' as QuestionDifficulty,
          promptHe: 'בחרו את צורת הפועל הנכונה אחרי while (פעולה ממושכת):',
          stimulus: 'While Dan was ___ his bike, he saw his teacher.',
          options: ['riding', 'rode', 'ride', 'rides'],
          ans: 'riding',
          audio: 'While Dan was riding his bike, he saw his teacher.',
          exp: 'ב-Past Progressive הפועל שאחרי was/were תמיד מקבל ing (riding)!',
        },
        {
          sub: 'while-when',
          tier: 'standard' as QuestionDifficulty,
          promptHe: 'השלימו את הפעולה הקצרה שנקטעה באמצע (Past Simple):',
          stimulus: 'We were eating dinner when the phone ___.',
          options: ['rang', 'was ringing', 'ring', 'ringing'],
          ans: 'rang',
          audio: 'We were eating dinner when the phone rang.',
          exp: 'אחרי when בפעולה פתאומית קצרה משתמשים ב-Past Simple (rang)!',
        },
        {
          sub: 'was-were',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'השלימו את המשפט בעבר ממושך (She):',
          stimulus: "She ___ reading a history book at 8 o'clock last night.",
          options: ['was', 'were', 'is', 'did'],
          ans: 'was',
          audio: "She was reading a history book at 8 o'clock last night.",
          exp: 'עם He / She / It בעבר ממושך משתמשים ב-was + V-ing!',
        },
        {
          sub: 'while-when',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'השלימו את הפעולה שהתרחשה במקביל (While):',
          stimulus: 'While Mom was baking challah, we ___ the table.',
          options: ['were setting', 'setted', 'are setting', 'was setting'],
          ans: 'were setting',
          audio: 'While Mom was baking challah, we were setting the table.',
          exp: 'שתי פעולות ממושכות במקביל בעבר: עם we משתמשים ב-were setting!',
        },
        {
          sub: 'question-neg',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'השלימו את השאלה בעבר ממושך:',
          stimulus: 'What ___ you doing when the bell rang?',
          options: ['were', 'was', 'did', 'are'],
          ans: 'were',
          audio: 'What were you doing when the bell rang?',
          exp: 'בשאלת Past Progressive עם you משתמשים ב-were!',
        },
        {
          sub: 'question-neg',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'השלימו את המשפט בעבר ממושך בשלילה:',
          stimulus: 'Eliav ___ sleeping when his father came home.',
          options: ["wasn't", "weren't", "didn't", "isn't"],
          ans: "wasn't",
          audio: "Eliav wasn't sleeping when his father came home.",
          exp: "בשלילה בעבר ממושך ליחיד משתמשים ב-wasn't + V-ing!",
        },
      ];
      let pool = subSkill ? items.filter((i) => i.sub === subSkill) : items;
      if (pool.length === 0) pool = items;
      if (!subSkill) {
        const diffPool =
          difficulty === 'basic'
            ? pool.filter((i) => i.tier !== 'challenge')
            : difficulty === 'challenge'
              ? pool.filter((i) => i.tier !== 'basic')
              : pool;
        if (diffPool.length > 0) pool = diffPool;
      }
      const it = pickNonRepeating('eng-past-prog-7', pool, (i) => i.stimulus);
      return {
        id: qid('epp7'),
        topicId,
        subject: 'english',
        grade: 7,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: it.sub,
        difficulty,
        promptHe: it.promptHe,
        stimulus: it.stimulus,
        stimulusDir: 'ltr',
        audioText: it.audio,
        options: shuffle(it.options),
        correctAnswer: it.ans,
        hints: ['בדקו מי הגוף במשפט (יחיד מול רבים בעבר ממושך).', 'פעולה ממושכת בעבר = was/were + ing; פעולה פתאומית קצרה = Past Simple.'],
        explanationSteps: [it.exp],
      };
    }

    case 'eng-modals-cond-7': {
      const items = [
        {
          sub: 'conditional',
          tier: 'standard' as QuestionDifficulty,
          promptHe: 'השלימו את משפט התנאי הראשון (First Conditional — שימו לב לכלל של If!):',
          stimulus: 'If you ___ hard, you will succeed!',
          options: ['study', 'will study', 'studied', 'studying'],
          ans: 'study',
          audio: 'If you study hard, you will succeed!',
          exp: 'כלל ברזל: בחלק של ה-If משתמשים ב-Present Simple (study) — לעולם לא will!',
        },
        {
          sub: 'conditional',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'השלימו את התוצאה במשפט תנאי ראשון:',
          stimulus: 'If it rains tomorrow, we ___ stay at home.',
          options: ['will', 'are', 'were', 'did'],
          ans: 'will',
          audio: 'If it rains tomorrow, we will stay at home.',
          exp: 'בחלק התוצאה של תנאי ראשון משתמשים ב-will + V1!',
        },
        {
          sub: 'modals',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'בחרו את ה-Modal המתאים למתן עצה טובה ("כדאי לך"):',
          stimulus: 'You look tired. You ___ get some rest.',
          options: ['should', 'are', 'have', 'was'],
          ans: 'should',
          audio: 'You look tired. You should get some rest.',
          exp: 'should משמש למתן עצה ידידותית ("כדאי / מומלץ").',
        },
        {
          sub: 'modals',
          tier: 'basic' as QuestionDifficulty,
          promptHe: 'בחרו את צורת הפועל הנכונה אחרי Modal (must):',
          stimulus: 'Students must ___ their homework before class.',
          options: ['finish', 'finishing', 'finished', 'to finish'],
          ans: 'finish',
          audio: 'Students must finish their homework before class.',
          exp: 'אחרי Modal (must / should / can) תמיד מגיע פועל בסיסי נקי (V1) בלי to ובלי ing!',
        },
        {
          sub: 'conditional',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'השלימו משפט תנאי ראשון עם גוף שלישי יחיד (He):',
          stimulus: 'If Dan ___ early, he will catch the bus.',
          options: ['leaves', 'will leave', 'left', 'leaving'],
          ans: 'leaves',
          audio: 'If Dan leaves early, he will catch the bus.',
          exp: 'בחלק של ה-If משתמשים ב-Present Simple, ועם Dan (He) מוסיפים s: leaves!',
        },
        {
          sub: 'modals',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'בחרו את ה-Modal המתאים לאיסור ברור ("אסור"):',
          stimulus: 'You ___ talk during the exam.',
          options: ["mustn't", 'should', 'can', 'will'],
          ans: "mustn't",
          audio: "You mustn't talk during the exam.",
          exp: "mustn't מביע איסור מוחלט — אסור לדבר בזמן מבחן.",
        },
        {
          sub: 'conditional',
          tier: 'standard' as QuestionDifficulty,
          promptHe: 'השלימו משפט תנאי ראשון (תוצאה):',
          stimulus: 'If we water the garden, the flowers ___ grow tall.',
          options: ['will', 'were', 'did', 'are'],
          ans: 'will',
          audio: 'If we water the garden, the flowers will grow tall.',
          exp: 'בחלק התוצאה של First Conditional משתמשים ב-will + V1!',
        },
        {
          sub: 'modals',
          tier: 'challenge' as QuestionDifficulty,
          promptHe: 'בחרו את צורת הפועל הנכונה אחרי Modal (should):',
          stimulus: 'We should ___ kind words to everyone.',
          options: ['use', 'using', 'used', 'to use'],
          ans: 'use',
          audio: 'We should use kind words to everyone.',
          exp: 'אחרי should הפועל תמיד נשאר בצורת הבסיס הנקייה (V1): use!',
        },
      ];
      let pool = subSkill ? items.filter((i) => i.sub === subSkill) : items;
      if (pool.length === 0) pool = items;
      if (!subSkill) {
        const diffPool =
          difficulty === 'basic'
            ? pool.filter((i) => i.tier !== 'challenge')
            : difficulty === 'challenge'
              ? pool.filter((i) => i.tier !== 'basic')
              : pool;
        if (diffPool.length > 0) pool = diffPool;
      }
      const it = pickNonRepeating('eng-modals-cond-7', pool, (i) => i.stimulus);
      return {
        id: qid('emc7'),
        topicId,
        subject: 'english',
        grade: 7,
        strand: 'grammar',
        kind: 'multiple-choice',
        subSkill: it.sub,
        difficulty,
        promptHe: it.promptHe,
        stimulus: it.stimulus,
        stimulusDir: 'ltr',
        audioText: it.audio,
        options: shuffle(it.options),
        correctAnswer: it.ans,
        hints: ['אחרי Modal הפועל נשאר נקי (V1) בלי to ובלי ing.', 'במשפט תנאי ראשון: אחרי If יש Present Simple, ובחלק התוצאה עתיד!'],
        explanationSteps: [it.exp],
      };
    }

    default:
      void grade;
      return null;
  }
}
