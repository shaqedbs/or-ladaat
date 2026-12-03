import type { CurriculumTopic, Subject } from '../types';
import { EXPANDED_CURRICULUM_TOPICS } from './curriculumExpansion';

export const CURRICULUM_TOPICS: CurriculumTopic[] = [
  // =========================================================================
  // MATH & GEOMETRY — GRADES 2 TO 7 (תוכנית משרד החינוך לממ"ד + יסודות + העשרה)
  // =========================================================================

  // --- STRAND 1: numbers (יסודות ומספרים טבעיים) ---
  {
    id: 'math-add-sub-2',
    subject: 'math',
    grade: 2,
    strand: 'numbers',
    strandLabel: 'מספרים ופעולות חשבון',
    title: 'חיבור וחיסור עד 1,000 (כולל המרה)',
    shortDesc: 'חיזוק יסודות החיבור והחיסור בעל פה ובמאונך',
    keywords: ['חיבור', 'חיסור', 'מאונך', 'המרה', 'פריטה', 'יסודות', 'עד 100', 'עד 1000'],
    icon: '➕',
    summary: {
      title: 'חיבור וחיסור במאונך',
      rules: [
        {
          heading: 'יישור לפי ערך המקום',
          body: 'כותבים אחדות מתחת לאחדות, עשרות מתחת לעשרות, ומאות מתחת למאות.',
          example: '348 + 175 = 523',
          exampleDir: 'ltr',
        },
        {
          heading: 'המרה בחיבור',
          body: 'כשסכום ספרות מגיע ל-10 או יותר, כותבים את ספרת האחדות ומעבירים 1 לעמודה משמאל.',
        },
        {
          heading: 'פריטה בחיסור',
          body: 'כשהספרה למעלה קטנה מהספרה למטה, "לווים" 1 מהעמודה משמאל (שווה 10 בעמודה הנוכחית).',
        },
      ],
      tip: 'אפשר תמיד לבדוק תרגיל חיסור בעזרת חיבור הפוך!',
    },
  },
  {
    id: 'math-mul-div-3',
    subject: 'math',
    grade: 3,
    strand: 'numbers',
    strandLabel: 'מספרים ופעולות חשבון',
    title: 'לוח הכפל וחילוק (כולל כפל ב-10 ו-100)',
    shortDesc: 'שליטה בטוחה ומהירה בכפל וחילוק בסיסי',
    keywords: ['כפל', 'חילוק', 'לוח הכפל', 'מכפלה', 'מנה', 'כפולות', '10', '100'],
    icon: '✖️',
    summary: {
      title: 'לוח הכפל והחילוק',
      rules: [
        {
          heading: 'חוק החילוף בכפל',
          body: 'אפשר להחליף את סדר הגורמים והתוצאה נשארת זהה!',
          example: '7 × 8 = 8 × 7 = 56',
          exampleDir: 'ltr',
        },
        {
          heading: 'קשר בין כפל לחילוק',
          body: 'חילוק הוא הפעולה ההפוכה לכפל: אם 6 × 9 = 54, אז 54 : 9 = 6.',
          example: '54 ÷ 9 = 6',
          exampleDir: 'ltr',
        },
        {
          heading: 'כפל ב-10 וב-100',
          body: 'כדי לכפול מספר שלם ב-10 מוסיפים 0 בסוף, וב-100 מוסיפים 00.',
          example: '34 × 100 = 3,400',
          exampleDir: 'ltr',
        },
      ],
      tip: 'מתקשים ב-7×8? זכרו 5, 6, 7, 8 — כלומר 56 = 7 × 8!',
    },
  },
  {
    id: 'math-place-value-4',
    subject: 'math',
    grade: 4,
    strand: 'numbers',
    strandLabel: 'מספרים ופעולות חשבון',
    title: 'מבנה עשרוני ומספרים גדולים עד מיליון',
    shortDesc: 'קריאת מספרים גדולים, ערך הספרה, עיגול והשוואה',
    keywords: ['מבנה עשרוני', 'מספרים גדולים', 'אלפים', 'מיליון', 'ערך הספרה', 'עיגול', 'שכנים'],
    icon: '🔢',
    summary: {
      title: 'מבנה עשרוני ומספרים גדולים',
      rules: [
        {
          heading: 'קבוצות של שלוש ספרות',
          body: 'מפרידים בפסיק כל 3 ספרות מימין לשמאל: יחידות, אלפים, מיליונים.',
          example: '428,509 → ארבע מאות עשרים ושמונה אלף וחמש מאות ותשע',
        },
        {
          heading: 'ערך הספרה לעומת הספרה עצמה',
          body: 'במספר 35,420 הספרה 5 נמצאת באלפים ולכן ערכה הוא 5,000.',
        },
        {
          heading: 'כלל העיגול',
          body: 'מסתכלים על הספרה שמימין: מ-0 עד 4 מעגלים כלפי מטה, מ-5 עד 9 מעגלים כלפי מעלה.',
          example: '3,680 מעוגל למאות → 3,700',
        },
      ],
      tip: 'סמנו פסיק אחרי 3 ספרות מימין — זה הופך כל מספר גדול לקל לקריאה!',
    },
  },
  {
    id: 'math-vertical-ops-4',
    subject: 'math',
    grade: 4,
    strand: 'numbers',
    strandLabel: 'מספרים ופעולות חשבון',
    title: 'כפל במאונך וחילוק ארוך (עם ובלי שארית)',
    shortDesc: 'כפל בדו-ספרתי וחילוק מספרים גדולים עם שארית',
    keywords: ['כפל במאונך', 'חילוק ארוך', 'שארית', 'דו ספרתי', 'מאונך'],
    icon: '📐',
    summary: {
      title: 'כפל במאונך וחילוק עם שארית',
      rules: [
        {
          heading: 'כפל בשיטת הפילוג או במאונך',
          body: 'מפרקים את המספר לעשרות ואחדות, כופלים כל חלק ומחברים!',
          example: '24 × 13 = (24 × 10) + (24 × 3) = 240 + 72 = 312',
          exampleDir: 'ltr',
        },
        {
          heading: 'חילוק עם שארית',
          body: 'השארית תמיד חייבת להיות קטנה מהמחלק! בודקים: מנה × מחלק + שארית = מחולק.',
          example: '47 ÷ 5 = 9 (שארית 2) ← כי 9×5 + 2 = 47',
        },
      ],
      tip: 'השתמשו בלוח הטיוטה שעל המסך כדי לכתוב את שלבי החישוב בצורה מסודרת!',
    },
  },
  {
    id: 'math-order-ops-4',
    subject: 'math',
    grade: 4,
    strand: 'numbers',
    strandLabel: 'מספרים ופעולות חשבון',
    title: 'סדר פעולות חשבון וסוגריים',
    shortDesc: 'סוגריים תחילה, אחר כך כפל/חילוק ולבסוף חיבור/חיסור',
    keywords: ['סדר פעולות', 'סוגריים', 'חוק הפילוג', 'חוק הקיבוץ', 'ביטוי'],
    icon: '⚖️',
    summary: {
      title: 'סדר פעולות חשבון',
      rules: [
        {
          heading: 'שלב 1 — סוגריים',
          body: 'תמיד פותרים קודם את מה שבתוך הסוגריים ( ).',
        },
        {
          heading: 'שלב 2 — כפל וחילוק (משמאל לימין)',
          body: 'לכפל וחילוק יש קדימות על פני חיבור וחיסור.',
          example: '5 + 3 × 4 = 5 + 12 = 17  (לא 32!)',
          exampleDir: 'ltr',
        },
        {
          heading: 'שלב 3 — חיבור וחיסור (משמאל לימין)',
          body: 'בסוף מחשבים חיבור וחיסור לפי הסדר משמאל לימין.',
        },
      ],
      tip: 'קו מתחת לפעולה שפותרים עכשיו מונע 90% מהטעויות!',
    },
  },
  {
    id: 'math-divisibility-5',
    subject: 'math',
    grade: 5,
    strand: 'numbers',
    strandLabel: 'מספרים ופעולות חשבון',
    title: 'סימני התחלקות, ראשוניים ופריקים',
    shortDesc: 'התחלקות ב-2, 3, 5, 9, 10, מספרים ראשוניים ופירוק לגורמים',
    keywords: ['התחלקות', 'סימני התחלקות', 'ראשוני', 'פריק', 'גורמים', 'מחלקים', 'זוגי'],
    icon: '🔍',
    summary: {
      title: 'סימני התחלקות וראשוניים',
      rules: [
        {
          heading: 'התחלקות ב-2, 5, 10',
          body: 'ב-2: ספרת אחדות זוגית. ב-5: נגמר ב-0 או 5. ב-10: נגמר ב-0.',
        },
        {
          heading: 'התחלקות ב-3 וב-9',
          body: 'מחברים את כל ספרות המספר! אם הסכום מתחלק ב-3 (או ב-9), כל המספר מתחלק בו.',
          example: '459 → 4+5+9 = 18 → מתחלק גם ב-3 וגם ב-9!',
        },
        {
          heading: 'מספר ראשוני',
          body: 'מספר שיש לו בדיוק שני מחלקים: 1 ועצמו (למשל: 2, 3, 5, 7, 11, 13, 17, 19). המספר 1 אינו ראשוני ואינו פריק.',
        },
      ],
      tip: '2 הוא המספר הזוגי היחיד שהוא ראשוני!',
    },
  },
  {
    id: 'math-powers-6',
    subject: 'math',
    grade: 6,
    strand: 'numbers',
    strandLabel: 'מספרים ופעולות חשבון',
    title: 'חזקות, שורש ריבועי וסדר פעולות מתקדם',
    shortDesc: 'הבנת הבסיס והמעריך, חזקות של 10 ושורשים בסיסיים',
    keywords: ['חזקה', 'חזקות', 'מעריך', 'בסיס', 'שורש', 'בריבוע', 'בשלישית'],
    icon: '🚀',
    summary: {
      title: 'חזקות ושורש ריבועי',
      rules: [
        {
          heading: 'מהי חזקה?',
          body: 'חזקה היא כפל חוזר של אותו מספר בעצמו (הבסיס) כמספר הפעמים שמציין המעריך.',
          example: '2⁴ = 2 × 2 × 2 × 2 = 16  (ולא 2 × 4!)',
          exampleDir: 'ltr',
        },
        {
          heading: 'סדר פעולות עם חזקה',
          body: 'סוגריים → חזקות → כפל/חילוק → חיבור/חיסור.',
        },
        {
          heading: 'שורש ריבועי',
          body: 'איזה מספר חיובי כפול עצמו נותן את המספר שבתוך השורש?',
          example: '√49 = 7  כי  7 × 7 = 49',
          exampleDir: 'ltr',
        },
      ],
      tip: 'כל מספר (שונה מ-0) בחזקת 0 שווה תמיד ל-1!',
    },
  },

  // --- STRAND 2: fractions (שברים, עשרוניים ואחוזים) ---
  {
    id: 'math-frac-intro-4',
    subject: 'math',
    grade: 4,
    strand: 'fractions',
    strandLabel: 'שברים, עשרוניים ואחוזים',
    title: 'הכרת השבר הפשוט, השוואה והרחבה/צמצום',
    shortDesc: 'מונה ומכנה, זיהוי בציור, שברים שווים והשוואה',
    keywords: ['שבר', 'שברים', 'מונה', 'מכנה', 'הרחבה', 'צמצום', 'השוואת שברים', 'חצי', 'רבע'],
    icon: '🍕',
    summary: {
      title: 'שברים פשוטים — יסודות',
      rules: [
        {
          heading: 'מונה ומכנה',
          body: 'המכנה (למטה) אומר לכמה חלקים שווים חילקנו את השלם. המונה (למעלה) אומר כמה חלקים לקחנו.',
          example: '3/4 = שלושה רבעים',
        },
        {
          heading: 'השוואת שברים',
          body: 'אם המכנים שווים — השבר עם המונה הגדול יותר גדול יותר. אם המונים שווים — המכנה הקטן יותר נותן חלק גדול יותר!',
          example: '1/3 > 1/5 (שליש פיצה גדול מחמישית פיצה!)',
          exampleDir: 'ltr',
        },
        {
          heading: 'הרחבה וצמצום',
          body: 'כשכופלים או מחלקים גם את המונה וגם את המכנה באותו מספר, ערך השבר נשאר שווה!',
          example: '2/3 = 4/6 = 6/9',
          exampleDir: 'ltr',
        },
      ],
      tip: 'דמיינו עוגת שבת: ככל שמחלקים ליותר פרוסות, כל פרוסה קטנה יותר!',
    },
  },
  {
    id: 'math-frac-addsub-5',
    subject: 'math',
    grade: 5,
    strand: 'fractions',
    strandLabel: 'שברים, עשרוניים ואחוזים',
    title: 'חיבור וחיסור שברים ומספרים מעורבים',
    shortDesc: 'מכנה משותף, חיבור וחיסור שברים ומעבר למספר מעורב',
    keywords: ['חיבור שברים', 'חיסור שברים', 'מכנה משותף', 'מספר מעורב', 'שבר מדומה'],
    icon: '🧁',
    summary: {
      title: 'חיבור וחיסור שברים',
      rules: [
        {
          heading: 'מכנה זהה',
          body: 'מחברים או מחסרים רק את המונים — המכנה נשאר אותו דבר!',
          example: '2/7 + 3/7 = 5/7',
          exampleDir: 'ltr',
        },
        {
          heading: 'מכנים שונים — מוצאים מכנה משותף',
          body: 'מרחיבים את השברים כך שיהיה להם אותו מכנה, ורק אז מחברים.',
          example: '1/2 + 1/4 = 2/4 + 1/4 = 3/4',
          exampleDir: 'ltr',
        },
        {
          heading: 'מספר מעורב',
          body: 'כשהמונה גדול מהמכנה, מוציאים שלמים: 7/4 = 1 ושלושה רבעים (1 3/4).',
        },
      ],
      tip: 'לפני שמחברים שברים — תמיד שואלים: "האם המכנים כבר שווים?"',
    },
  },
  {
    id: 'math-decimals-5',
    subject: 'math',
    grade: 5,
    strand: 'fractions',
    strandLabel: 'שברים, עשרוניים ואחוזים',
    title: 'מספרים עשרוניים — השוואה, חיבור וחיסור',
    shortDesc: 'עשיריות ומאיות, מיקום על ציר המספרים ופעולות',
    keywords: ['עשרוני', 'עשרוניים', 'נקודה עשרונית', 'עשיריות', 'מאיות', 'ציר מספרים'],
    icon: '💧',
    summary: {
      title: 'מספרים עשרוניים',
      rules: [
        {
          heading: 'משמעות הספרות אחרי הנקודה',
          body: 'הספרה הראשונה מימין לנקודה היא עשיריות (1/10), השנייה מאיות (1/100).',
          example: '0.4 = 4/10   |   0.25 = 25/100 = 1/4',
          exampleDir: 'ltr',
        },
        {
          heading: 'אפסים בסוף לא משנים ערך',
          body: '0.5 שווה בדיוק ל-0.50! זה עוזר מאוד בהשוואה: 0.50 > 0.45.',
        },
        {
          heading: 'חיבור וחיסור עשרוניים',
          body: 'מיישרים תמיד נקודה עשרונית מתחת לנקודה עשרונית!',
          example: '3.40 + 1.25 = 4.65',
          exampleDir: 'ltr',
        },
      ],
      tip: 'חשבו על שקלים ואגורות: 3.50 ₪ זה 3 שקלים ו-50 אגורות!',
    },
  },
  {
    id: 'math-frac-muldiv-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    strandLabel: 'שברים, עשרוניים ואחוזים',
    title: 'כפל וחילוק שברים פשוטים ומספרים מעורבים',
    shortDesc: 'כפל מונה במונה ומכנה במכנה, והשבר ההופכי בחילוק',
    keywords: ['כפל שברים', 'חילוק שברים', 'הופכי', 'שברים ו', 'צמצום בהצלבה'],
    icon: '🎯',
    summary: {
      title: 'כפל וחילוק שברים',
      rules: [
        {
          heading: 'כפל שברים',
          body: 'כופלים מונה במונה ומכנה במכנה (ולא צריך מכנה משותף!). אם יש מספר מעורב — הופכים קודם לשבר מדומה.',
          example: '(2/3) × (4/5) = 8/15',
          exampleDir: 'ltr',
        },
        {
          heading: 'חילוק שברים — כופלים בהופכי',
          body: 'משאירים את השבר הראשון, הופכים חילוק לכפל, והופכים את השבר השני!',
          example: '(3/4) ÷ (1/2) = (3/4) × (2/1) = 6/4 = 1.5',
          exampleDir: 'ltr',
        },
      ],
      tip: 'שיטת "שמור – הפוך – סובב" הופכת כל חילוק שברים לקל במיוחד!',
    },
  },
  {
    id: 'math-dec-muldiv-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    strandLabel: 'שברים, עשרוניים ואחוזים',
    title: 'כפל וחילוק עשרוניים והמרה משבר לעשרוני',
    shortDesc: 'כפל/חילוק ב-10, 100, 1000, כפל עשרוניים ושברים שכיחים',
    keywords: ['כפל עשרוניים', 'חילוק עשרוניים', 'הזזת נקודה', 'המרה לעשרוני'],
    icon: '⚡',
    summary: {
      title: 'כפל וחילוק מספרים עשרוניים',
      rules: [
        {
          heading: 'כפל וחילוק ב-10, 100, 1000',
          body: 'בכפל הנקודה זזה ימינה (המספר גדל), בחילוק הנקודה זזה שמאלה (המספר קטן) לפי מספר האפסים.',
          example: '2.35 × 10 = 23.5   |   45.2 ÷ 100 = 0.452',
          exampleDir: 'ltr',
        },
        {
          heading: 'כפל שני מספרים עשרוניים',
          body: 'כופלים כאילו אין נקודה, ובסוף סופרים כמה ספרות היו אחרי הנקודה בסך הכול בשני המספרים.',
          example: '0.4 × 0.3 → 4×3=12 → שתי ספרות אחרי הנקודה → 0.12',
          exampleDir: 'ltr',
        },
        {
          heading: 'שברים שימושיים שכדאי לזכור',
          body: '1/2 = 0.5 | 1/4 = 0.25 | 3/4 = 0.75 | 1/5 = 0.2 | 1/8 = 0.125',
        },
      ],
      tip: 'תמיד בדקו אם התוצאה הגיונית באמצעות הערכה (אומדן)!',
    },
  },
  {
    id: 'math-percent-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    strandLabel: 'שברים, עשרוניים ואחוזים',
    title: 'אחוזים — חישוב חלק, הנחות ומחיר סופי',
    shortDesc: 'הבנת משמעות האחוז (מתוך 100) ושימוש יומיומי',
    keywords: ['אחוז', 'אחוזים', 'הנחה', '100%', 'מבצע', 'חלק באחוזים'],
    icon: '💯',
    summary: {
      title: 'אחוזים',
      rules: [
        {
          heading: 'מה זה אחוז?',
          body: 'אחוז (%) פירושו חלק מתוך 100. לכן 25% = 25/100 = 1/4 = 0.25.',
        },
        {
          heading: 'קיצורי דרך חכמים',
          body: '50% = חצי (÷2) | 25% = רבע (÷4) | 10% = עשירית (÷10) | 20% = חמישית (÷5).',
          example: '20% מתוך 150 = 150 ÷ 5 = 30',
          exampleDir: 'ltr',
        },
        {
          heading: 'מחיר אחרי הנחה',
          body: 'מחשבים את סכום ההנחה ומחסירים מהמחיר המקורי.',
        },
      ],
      tip: 'למצוא 10% זה הכי קל — מחלקים ב-10! משם קל להגיע ל-20%, 30% ואפילו 5% (חצי מ-10%)!',
    },
  },
  {
    id: 'math-ratio-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    strandLabel: 'שברים, עשרוניים ואחוזים',
    title: 'יחס וקנה מידה',
    shortDesc: 'חלוקה לפי יחס, מתכונים וקנה מידה במפות',
    keywords: ['יחס', 'קנה מידה', 'פרופורציה', 'מפה', 'חלוקה ביחס'],
    icon: '🗺️',
    summary: {
      title: 'יחס וקנה מידה',
      rules: [
        {
          heading: 'יחס בין כמויות',
          body: 'יחס 2:3 אומר שעל כל 2 יחידות מהסוג הראשון יש 3 יחידות מהסוג השני (סך הכל 5 חלקים שווים).',
          example: 'יחס 2:3 שווה ליחס 4:6 וגם ל-10:15',
        },
        {
          heading: 'חלוקה לפי יחס',
          body: 'מחברים את חלקי היחס, מחלקים את הסכום הכולל כדי למצוא "ערך של חלק אחד", וכופלים.',
          example: 'לחלק 30 ביחס 2:3 → 2+3=5 חלקים → חלק אחד=6 → 12 ו-18',
        },
      ],
      tip: 'שימו לב לסדר במילים! "יחס הבנים לבנות" — הראשון במשפט הוא הראשון ביחס.',
    },
  },

  // --- STRAND 3: geometry (גאומטריה ומדידות) ---
  {
    id: 'geo-shapes-3',
    subject: 'geometry',
    grade: 3,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'מצולעים, ישרים מקבילים/מאונכים וסימטריה',
    shortDesc: 'זיהוי צורות, צירי סימטריה, מקבילים ומאונכים',
    keywords: ['מצולע', 'מצולעים', 'מקבילים', 'מאונכים', 'סימטריה', 'ציר סימטריה', 'מחומש', 'משושה'],
    icon: '🔷',
    summary: {
      title: 'מצולעים וסימטריה',
      rules: [
        {
          heading: 'שמות מצולעים לפי מספר צלעות',
          body: '3 = משולש | 4 = מרובע | 5 = מחומש | 6 = משושה | 8 = מתומן.',
        },
        {
          heading: 'מקבילים לעומת מאונכים',
          body: 'ישרים מקבילים לעולם לא נפגשים (כמו פסי רכבת). ישרים מאונכים נפגשים בזווית ישרה (90°).',
        },
        {
          heading: 'ציר סימטריה שיקופית',
          body: 'קו שאם מקפלים לאורכו את הצורה, שני החצאים מתלכדים בדיוק זה על זה.',
        },
      ],
      tip: 'לריבוע יש 4 צירי סימטריה, ולמלבן (שאינו ריבוע) יש רק 2!',
    },
  },
  {
    id: 'geo-angles-4',
    subject: 'geometry',
    grade: 4,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'זוויות — חדה, ישרה, קהה, שטוחה ומד-זווית',
    shortDesc: 'זיהוי סוגי זוויות, קריאת מעלות והשלמה ל-90° ו-180°',
    keywords: ['זווית', 'זוויות', 'חדה', 'ישרה', 'קהה', 'שטוחה', 'מעלות', 'מד זווית'],
    icon: '📐',
    summary: {
      title: 'סוגי זוויות ומדידתן',
      rules: [
        {
          heading: 'ארבעת סוגי הזוויות העיקריים',
          body: 'חדה: קטנה מ-90° | ישרה: בדיוק 90° | קהה: בין 90° ל-180° | שטוחה: בדיוק 180°.',
        },
        {
          heading: 'זוויות צמודות על קו ישר',
          body: 'שתי זוויות שיוצרות יחד קו ישר משלימות ל-180°.',
          example: 'אם זווית אחת היא 120°, הצמודה לה היא 180° - 120° = 60°',
        },
      ],
      tip: 'השוו תמיד לפינה של דף מחברת (90°): קטן מהפינה = חדה, גדול מהפינה = קהה!',
    },
  },
  {
    id: 'geo-rect-area-4',
    subject: 'geometry',
    grade: 4,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'היקף ושטח של מלבן וריבוע',
    shortDesc: 'הבדל בין היקף לשטח, ספירת משבצות ונוסחאות',
    keywords: ['היקף', 'שטח', 'מלבן', 'ריבוע', 'סמר', 'משבצות', 'סוכה'],
    icon: '🟩',
    summary: {
      title: 'היקף ושטח מלבן וריבוע',
      rules: [
        {
          heading: 'היקף — הגדר שמסביב',
          body: 'סכום כל הצלעות! במלבן: 2 × (אורך + רוחב). בריבוע: 4 × צלע.',
          example: 'מלבן 6×4 → היקף = 6+4+6+4 = 20 ס"מ',
        },
        {
          heading: 'שטח — הדשא שבפנים',
          body: 'כמה ריבועי יחידה (סמ"ר) נכנסים בפנים: אורך × רוחב.',
          example: 'מלבן 6×4 → שטח = 6 × 4 = 24 סמ"ר',
        },
      ],
      tip: 'היקף = סביב (ס"מ/מטר). שטח = בפנים (סמ"ר/מ"ר)!',
    },
  },
  {
    id: 'geo-triangles-5',
    subject: 'geometry',
    grade: 5,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'משולשים — מיון, סכום זוויות (180°) ושטח',
    shortDesc: 'שווה צלעות, שווה שוקיים, ישר זווית ונוסחת שטח משולש',
    keywords: ['משולש', 'משולשים', 'שווה שוקיים', 'שווה צלעות', 'ישר זווית', 'שטח משולש', 'גובה', '180'],
    icon: '🔺',
    summary: {
      title: 'משולשים — כל הכללים החשובים',
      rules: [
        {
          heading: 'מיון לפי צלעות',
          body: 'שווה צלעות (3 שוות, כל זווית 60°) | שווה שוקיים (2 שוות) | שונה צלעות.',
        },
        {
          heading: 'סכום הזוויות במשולש',
          body: 'בכל משולש בעולם, סכום שלוש הזוויות הוא תמיד 180°!',
          example: 'זוויות 50° ו-60° → הזווית השלישית: 180 - (50+60) = 70°',
        },
        {
          heading: 'שטח משולש',
          body: '(צלע × גובה לצלע) חלקי 2.',
          example: 'בסיס 8, גובה 5 → שטח = (8 × 5) ÷ 2 = 20 סמ"ר',
        },
      ],
      tip: 'משולש הוא בדיוק חצי ממלבן או מקבילית — לכן תמיד מחלקים ב-2!',
    },
  },
  {
    id: 'geo-quads-5',
    subject: 'geometry',
    grade: 5,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'מרובעים — מקבילית, מעוין, טרפז ודלתון',
    shortDesc: 'תכונות צלעות, אלכסונים, סכום זוויות (360°) ושטח מקבילית',
    keywords: ['מרובע', 'מרובעים', 'מקבילית', 'מעוין', 'טרפז', 'דלתון', 'אלכסון', '360'],
    icon: '🔶',
    summary: {
      title: 'משפחת המרובעים',
      rules: [
        {
          heading: 'הגדרות קצרות',
          body: 'טרפז: זוג אחד (לפחות) של צלעות מקבילות | מקבילית: שני זוגות של צלעות מקבילות | מעוין: כל 4 הצלעות שוות.',
        },
        {
          heading: 'סכום זוויות במרובע',
          body: 'בכל מרובע סכום 4 הזוויות הוא 360° (כי אפשר לחלק אותו ל-2 משולשים).',
        },
        {
          heading: 'שטח מקבילית',
          body: 'צלע × הגובה לצלע (בלי לחלק ב-2!).',
          example: 'בסיס 9, גובה 4 → שטח = 9 × 4 = 36 סמ"ר',
        },
      ],
      tip: 'כל ריבוע הוא גם מלבן, גם מעוין וגם מקבילית!',
    },
  },
  {
    id: 'geo-units-5',
    subject: 'geometry',
    grade: 5,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'המרת יחידות מידה (אורך, משקל, נפח וזמן)',
    shortDesc: 'מטר-ס"מ-ק"מ, ק"ג-גרם, ליטר-מ"ל ושעות-דקות',
    keywords: ['יחידות מידה', 'המרה', 'קילומטר', 'מטר', 'סנטימטר', 'קילוגרם', 'גרם', 'ליטר', 'שעות', 'דקות'],
    icon: '📏',
    summary: {
      title: 'טבלת המרת יחידות מידה',
      rules: [
        {
          heading: 'אורך',
          body: '1 ק"מ = 1,000 מטר | 1 מטר = 100 ס"מ | 1 ס"מ = 10 מ"מ.',
        },
        {
          heading: 'משקל ונפח',
          body: '1 ק"ג = 1,000 גרם | 1 ליטר = 1,000 מ"ל.',
        },
        {
          heading: 'זמן',
          body: '1 שעה = 60 דקות | 1 דקה = 60 שניות | רבע שעה = 15 דקות.',
        },
      ],
      tip: 'מיחידה גדולה לקטנה — כופלים (יהיו יותר חתיכות קטנות). מקטנה לגדולה — מחלקים!',
    },
  },
  {
    id: 'geo-circle-6',
    subject: 'geometry',
    grade: 6,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'מעגל ועיגול — רדיוס, קוטר, היקף ושטח (π)',
    shortDesc: 'קשר בין רדיוס לקוטר, חישוב היקף ושטח עם פאי (3.14)',
    keywords: ['מעגל', 'עיגול', 'רדיוס', 'קוטר', 'פאי', 'היקף מעגל', 'שטח עיגול'],
    icon: '⭕',
    summary: {
      title: 'מעגל ועיגול (π ≈ 3.14)',
      rules: [
        {
          heading: 'רדיוס (r) וקוטר (d)',
          body: 'הקוטר עובר דרך המרכז ושווה בדיוק לפעמיים הרדיוס: d = 2 × r.',
        },
        {
          heading: 'היקף המעגל',
          body: 'קוטר × π (או 2 × r × π). נשתמש ב-π ≈ 3.14.',
          example: 'רדיוס 5 → קוטר 10 → היקף ≈ 10 × 3.14 = 31.4 ס"מ',
        },
        {
          heading: 'שטח העיגול',
          body: 'רדיוס × רדיוס × π (r² × 3.14).',
          example: 'רדיוס 10 → שטח ≈ 10 × 10 × 3.14 = 314 סמ"ר',
        },
      ],
      tip: 'זהירות! בשטח כופלים רדיוס ברדיוס (r×r), ולא רדיוס ב-2!',
    },
  },
  {
    id: 'geo-solids-6',
    subject: 'geometry',
    grade: 6,
    strand: 'geometry',
    strandLabel: 'גאומטריה ומדידות',
    title: 'גופים הנדסיים — נפח תיבה, קובייה ושטח פנים',
    shortDesc: 'פאות, מקצועות, קודקודים, נפח תיבה ומנסרות',
    keywords: ['גופים', 'תיבה', 'קוביה', 'קובייה', 'נפח', 'מנסרה', 'גליל', 'פאות', 'מקצועות', 'שטח פנים'],
    icon: '📦',
    summary: {
      title: 'תיבה, קובייה וגופים הנדסיים',
      rules: [
        {
          heading: 'נפח תיבה',
          body: 'אורך × רוחב × גובה (נמדד בסמ"ק או מ"ק).',
          example: 'תיבה 5×4×3 → נפח = 5 × 4 × 3 = 60 סמ"ק',
        },
        {
          heading: 'תכונות תיבה וקובייה',
          body: 'לכל תיבה יש 6 פאות, 12 מקצועות (צלעות) ו-8 קודקודים.',
        },
        {
          heading: 'שטח פנים של קובייה',
          body: 'שטח פאה אחת כפול 6 פאות: 6 × (צלע × צלע).',
        },
      ],
      tip: 'שטח מודדים ב-2 ממדים (סמ"ר), ונפח ב-3 ממדים (סמ"ק — אורך×רוחב×גובה)!',
    },
  },

  // --- STRAND 4: reasoning (בעיות מילוליות, נתונים והעשרה) ---
  {
    id: 'math-word-4',
    subject: 'math',
    grade: 4,
    strand: 'reasoning',
    strandLabel: 'בעיות מילוליות, נתונים והעשרה',
    title: 'בעיות מילוליות דו-שלביות (חיי יומיום ושבת)',
    shortDesc: 'תרגום סיפור לתרגיל, בחירת הפעולה הנכונה ובדיקה',
    keywords: ['בעיות מילוליות', 'בעיה מילולית', 'דו שלבית', 'כמה בסך הכל', 'פי כמה'],
    icon: '📖',
    summary: {
      title: 'איך פותרים בעיה מילולית בקלות?',
      rules: [
        {
          heading: '1. קוראים לאט ומחפשים נתונים',
          body: 'מסמנים את המספרים ומבינים מה השאלה מבקשת בסוף.',
        },
        {
          heading: '2. מילות מפתח',
          body: '"בסך הכל / ועוד" → חיבור | "הפרש / כמה נשארו" → חיסור | "פי X / בכל חבילה" → כפל | "לחלק שווה בשווה" → חילוק.',
        },
        {
          heading: '3. פותרים שלב אחר שלב',
          body: 'כותבים מה מצאנו בכל שלב ובסוף בודקים אם התשובה הגיונית!',
        },
      ],
      tip: 'קראו שוב את השורה האחרונה של השאלה לפני שבוחרים תשובה!',
    },
  },
  {
    id: 'math-stats-5',
    subject: 'math',
    grade: 5,
    strand: 'reasoning',
    strandLabel: 'בעיות מילוליות, נתונים והעשרה',
    title: 'ממוצע, קריאת גרפים וחקר נתונים',
    shortDesc: 'חישוב ממוצע חשבוני וקריאת דיאגרמות עמודות',
    keywords: ['ממוצע', 'גרף', 'דיאגרמה', 'טבלה', 'נתונים', 'חקר נתונים', 'סטטיסטיקה'],
    icon: '📊',
    summary: {
      title: 'ממוצע וגרפים',
      rules: [
        {
          heading: 'נוסחת הממוצע',
          body: 'מחברים את כל המספרים, ומחלקים בכמות המספרים.',
          example: 'ממוצע של 80, 90, 100 → (80+90+100) ÷ 3 = 90',
        },
        {
          heading: 'תכונת הממוצע',
          body: 'הממוצע תמיד נמצא בין המספר הכי קטן למספר הכי גדול בקבוצה!',
        },
      ],
      tip: 'כשקוראים גרף עמודות — בדקו קודם את קפיצות המספרים על הציר האנכי!',
    },
  },
  {
    id: 'math-word-6',
    subject: 'math',
    grade: 6,
    strand: 'reasoning',
    strandLabel: 'בעיות מילוליות, נתונים והעשרה',
    title: 'בעיות מילוליות מתקדמות (שברים, אחוזים ותנועה)',
    shortDesc: 'בעיות שבר מכמות, הנחות ובעיות מהירות-זמן-דרך',
    keywords: ['בעיות תנועה', 'מהירות', 'זמן', 'דרך', 'שבר מכמות', 'בעיות אחוזים'],
    icon: '🧭',
    summary: {
      title: 'בעיות מתקדמות (כיתה ו׳)',
      rules: [
        {
          heading: 'שבר מכמות',
          body: 'כדי למצוא 3/5 מתוך 40: מחלקים במכנה (40÷5=8) וכופלים במונה (8×3=24).',
        },
        {
          heading: 'משולש דרך–מהירות–זמן',
          body: 'דרך = מהירות × זמן | זמן = דרך ÷ מהירות | מהירות = דרך ÷ זמן.',
          example: 'נסיעה במהירות 60 קמ"ש למשך 3 שעות → דרך = 180 ק"מ',
        },
      ],
      tip: 'שימו לב שהיחידות תואמות: קמ"ש עם שעות (לא דקות!).',
    },
  },
  {
    id: 'math-enrich-7',
    subject: 'math',
    grade: 7,
    strand: 'reasoning',
    strandLabel: 'בעיות מילוליות, נתונים והעשרה',
    title: 'אתגר והעשרה (כיתה ז׳): מספרים מכוונים ואלגברה',
    shortDesc: 'מספרים שליליים, ביטויים עם נעלם x, משוואות וסדרות',
    keywords: ['כיתה ז', 'העשרה', 'אתגר', 'אלגברה', 'משוואות', 'נעלם', 'מספרים שליליים', 'מכוונים'],
    icon: '🌟',
    summary: {
      title: 'הצצה לכיתה ז׳ — מספרים מכוונים ומשוואות',
      rules: [
        {
          heading: 'מספרים מכוונים על ציר המספרים',
          body: 'משמאל ל-0 נמצאים המספרים השליליים. ככל שזזים ימינה — המספר גדל! (לכן -2 גדול מ-7-).',
          example: '-3 + 5 = 2   |   4 - 9 = -5',
          exampleDir: 'ltr',
        },
        {
          heading: 'פתרון משוואה פשוטה עם x',
          body: 'שומרים על מאזניים שווים: מבצעים את אותה פעולה הפוכה בשני הצדדים כדי לבודד את x.',
          example: '3x + 5 = 20 → 3x = 15 → x = 5',
          exampleDir: 'ltr',
        },
      ],
      tip: 'במשוואות תמיד מציבים בסוף את x שמצאנו כדי לוודא ששני הצדדים שווים!',
    },
  },

  // =========================================================================
  // ENGLISH — GRADES 3 TO 7 (משרד החינוך — Pre-Foundation, Band I & Band II)
  // =========================================================================

  // --- STRAND 1: vocabulary (קריאה, צלילים ואוצר מילים) ---
  {
    id: 'eng-phonics-3',
    subject: 'english',
    grade: 3,
    strand: 'vocabulary',
    strandLabel: 'קריאה ואוצר מילים',
    title: 'צלילים, צירופי אותיות (sh, ch, th) וראשית קריאה',
    shortDesc: 'חיזוק יסודות הקריאה, צירופי אותיות ו-Magic E',
    keywords: ['אותיות', 'צלילים', 'קריאה', 'phonics', 'sh', 'ch', 'th', 'magic e', 'יסודות'],
    icon: '🔤',
    summary: {
      title: 'צירופי אותיות וצלילים באנגלית',
      rules: [
        {
          heading: 'צירופים חשובים',
          body: 'sh = שׁ (ship) | ch = צ׳ (chair) | th = ת׳/ד׳ (three, the) | ph = פֿ (phone).',
          example: 'shop, cheese, thank you, photo',
          exampleDir: 'ltr',
        },
        {
          heading: 'Magic E (ה-e הקסומה בסוף מילה)',
          body: 'כשהאות e בסוף המילה שותקת, היא גורמת לתנועה שלפניה להישמע בשם האות שלה!',
          example: 'cap → cape   |   kit → kite   |   hop → hope',
          exampleDir: 'ltr',
        },
      ],
      tip: 'לחצו על כפתור הרמקול כדי לשמוע כל מילה בקול (וגם לאט 🐢)!',
    },
  },
  {
    id: 'eng-vocab-4',
    subject: 'english',
    grade: 4,
    strand: 'vocabulary',
    strandLabel: 'קריאה ואוצר מילים',
    title: 'אוצר מילים כיתה ד׳ (משפחה, בית ספר, חיות, אוכל)',
    shortDesc: 'מילים שימושיות ליומיום, ימות השבוע, מספרים וצבעים',
    keywords: ['אוצר מילים', 'מילים', 'משפחה', 'חיות', 'אוכל', 'בית ספר', 'ימים', 'vocabulary'],
    icon: '🌻',
    summary: {
      title: 'אוצר מילים בסיסי — כיתה ד׳',
      rules: [
        {
          heading: 'משפחה ושבת',
          body: 'mother (אמא), father (אבא), brother (אח), sister (אחות), grandmother (סבתא), candle (נר), table (שולחן).',
        },
        {
          heading: 'ימות השבוע (תמיד באות גדולה!)',
          body: 'Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday (Shabbat).',
          example: 'Friday is before Shabbat.',
          exampleDir: 'ltr',
        },
      ],
      tip: 'באנגלית ימות השבוע, חודשים ושמות אנשים מתחילים תמיד באות גדולה (Capital Letter)!',
    },
  },
  {
    id: 'eng-vocab-5',
    subject: 'english',
    grade: 5,
    strand: 'vocabulary',
    strandLabel: 'קריאה ואוצר מילים',
    title: 'אוצר מילים כיתה ה׳ (שגרה, טבע, מזג אוויר ותחביבים)',
    shortDesc: 'פעלים יומיומיים, עונות השנה, מקומות ותארים',
    keywords: ['שגרה', 'עונות', 'מזג אוויר', 'תחביבים', 'טבע', 'מקומות', 'תארים'],
    icon: '🌤️',
    summary: {
      title: 'אוצר מילים — כיתה ה׳',
      rules: [
        {
          heading: 'עונות ומזג אוויר',
          body: 'summer (קיץ), winter (חורף), spring (אביב), autumn/fall (סתיו), sunny (שמשי), rainy (גשום), windy (סוער/רוח).',
        },
        {
          heading: 'פעלי שגרה',
          body: 'wake up (להתעורר), pray (להתפלל), eat breakfast, study (ללמוד), help (לעזור), visit (לבקר).',
        },
      ],
      tip: 'כשלומדים מילה חדשה, נסו להמציא איתה משפט קצר על היום שלכם!',
    },
  },
  {
    id: 'eng-vocab-6',
    subject: 'english',
    grade: 6,
    strand: 'vocabulary',
    strandLabel: 'קריאה ואוצר מילים',
    title: 'אוצר מילים כיתה ו׳ (Band I — טיולים, ערכים וקהילה)',
    shortDesc: 'אוצר מילים ליבה של משרד החינוך לכיתה ו׳ במשפטים',
    keywords: ['band 1', 'אוצר מילים ו', 'רגשות', 'קהילה', 'טיול', 'פעלים', 'מילים ו'],
    icon: '🧭',
    summary: {
      title: 'אוצר מילים ליבה — כיתה ו׳',
      rules: [
        {
          heading: 'מילות מפתח חשובות (Band I)',
          body: 'important (חשוב), different (שונה), together (ביחד), careful (זהיר), decide (להחליט), remember (לזכור), share (לשתף).',
        },
        {
          heading: 'מילים דומות שנפוצות במבחנים',
          body: 'quiet (שקט) ≠ quite (די) | know (לדעת) ≠ now (עכשיו) | hear (לשמוע) ≠ here (כאן).',
        },
      ],
      tip: 'קריאת המשפט כולו (הקשר) עוזרת להבין גם מילים שפחות בטוחים בהן!',
    },
  },
  {
    id: 'eng-vocab-7',
    subject: 'english',
    grade: 7,
    strand: 'vocabulary',
    strandLabel: 'קריאה ואוצר מילים',
    title: 'העשרה כיתה ז׳ — מילים נרדפות, הפכים וביטויים',
    shortDesc: 'הרחבת אוצר המילים לרמת חטיבת ביניים (Band II)',
    keywords: ['נרדפות', 'הפכים', 'synonyms', 'antonyms', 'העשרה', 'כיתה ז', 'band 2'],
    icon: '✨',
    summary: {
      title: 'מילים נרדפות והפכים — אתגר כיתה ז׳',
      rules: [
        {
          heading: 'Synonyms (מילים נרדפות)',
          body: 'מילים שונות בעלות משמעות דומה: huge = enormous | clever = smart | brave = courageous | begin = start.',
        },
        {
          heading: 'Antonyms (הפכים)',
          body: 'ancient (עתיק) ↔ modern (מודרני) | generous (נדיב) ↔ selfish | polite (מנומס) ↔ rude.',
        },
      ],
      tip: 'לימוד מילה ביחד עם ההפך שלה מכפיל את הזיכרון פי שניים!',
    },
  },

  // --- STRAND 2: grammar (דקדוק) ---
  {
    id: 'eng-be-pronouns-4',
    subject: 'english',
    grade: 4,
    strand: 'grammar',
    strandLabel: 'דקדוק ותחביר',
    title: 'כינויי גוף, פועל To Be (am / is / are) ו-a / an',
    shortDesc: 'הבסיס לבניית משפט נכון באנגלית',
    keywords: ['to be', 'am', 'is', 'are', 'pronouns', 'כינויי גוף', 'a an', 'דקדוק ד'],
    icon: '🧩',
    summary: {
      title: 'פועל To Be ו-a / an',
      rules: [
        {
          heading: 'am / is / are',
          body: 'I → am | He, She, It (יחיד) → is | You, We, They (רבים) → are.',
          example: 'I am happy.  |  She is kind.  |  We are ready.',
          exampleDir: 'ltr',
        },
        {
          heading: 'a לעומת an',
          body: 'משתמשים ב-an לפני צליל של תנועה (a, e, i, o, u), וב-a לפני שאר האותיות.',
          example: 'an apple, an orange  |  a book, a dog',
          exampleDir: 'ltr',
        },
      ],
      tip: 'זכרו את השלישייה: He / She / It תמיד אוהבים את is!',
    },
  },
  {
    id: 'eng-have-can-4',
    subject: 'english',
    grade: 4,
    strand: 'grammar',
    strandLabel: 'דקדוק ותחביר',
    title: 'Have / Has, Can, There is / There are ורבים',
    shortDesc: 'שייכות, יכולת, קיום והטיית שמות עצם לרבים',
    keywords: ['have', 'has', 'can', 'there is', 'there are', 'plural', 'רבים'],
    icon: '🎒',
    summary: {
      title: 'Have/Has, There is/are ורבים',
      rules: [
        {
          heading: 'Have לעומת Has',
          body: 'He / She / It → has. כל השאר (I, You, We, They) → have.',
          example: 'Eliav has a telescope. We have two books.',
          exampleDir: 'ltr',
        },
        {
          heading: 'There is (יש יחיד) / There are (יש רבים)',
          body: 'בודקים את השם שאחריו: יחיד → There is, רבים → There are.',
          example: 'There is one apple.  |  There are five apples.',
          exampleDir: 'ltr',
        },
        {
          heading: 'רבים (Plurals)',
          body: 'לרוב מוסיפים s. אחרי s/sh/ch/x/o מוסיפים es. יוצאי דופן: child→children, tooth→teeth, mouse→mice.',
        },
      ],
      tip: 'אחרי can הפועל תמיד נשאר בצורתו הפשוטה בלי תוספות (She can swim)!',
    },
  },
  {
    id: 'eng-pres-simple-5',
    subject: 'english',
    grade: 5,
    strand: 'grammar',
    strandLabel: 'דקדוק ותחביר',
    title: 'Present Simple (הווה פשוט — הרגלים ועובדות)',
    shortDesc: 'תוספת s/es/ies לפועל, משפטי שלילה ושאלות עם Do ו-Does',
    keywords: ['present simple', 'הווה פשוט', 'do', 'does', 'dont', 'doesnt', 'every day', 'always'],
    icon: '☀️',
    summary: {
      title: 'Present Simple — הווה פשוט',
      rules: [
        {
          heading: 'מתי משתמשים?',
          body: 'בהרגלים, עובדות ושגרה (מילות רמז: always, usually, often, sometimes, every day).',
        },
        {
          heading: 'כלל ה-He / She / It',
          body: 'בחיוב בלבד מוסיפים s/es/ies לפועל! בשלילה ושאלה משתמשים ב-does / doesn׳t והפועל חוזר לבסיס (בלי s!).',
          example: 'She reads every day. → Does she read? → She doesn\'t read.',
          exampleDir: 'ltr',
        },
      ],
      tip: 'does "בולע" את ה-s של הפועל — אסור לשים s פעמיים באותו משפט!',
    },
  },
  {
    id: 'eng-pres-prog-5',
    subject: 'english',
    grade: 5,
    strand: 'grammar',
    strandLabel: 'דקדוק ותחביר',
    title: 'Present Progressive (הווה ממושך) ומילות יחס',
    shortDesc: 'מה קורה ממש עכשיו (am/is/are + V-ing) ו-in/on/under',
    keywords: ['present progressive', 'continuous', 'ing', 'הווה ממושך', 'now', 'prepositions', 'מילות יחס'],
    icon: '🏃',
    summary: {
      title: 'Present Progressive — הווה ממושך',
      rules: [
        {
          heading: 'הנוסחה',
          body: 'גוף + am / is / are + פועל עם ing (מילות רמז: now, right now, Look!, Listen!).',
          example: 'Look! The birds are singing right now.',
          exampleDir: 'ltr',
        },
        {
          heading: 'כללי איות של ing',
          body: 'מילה שנגמרת ב-e שותקת משמיטה אותה (write → writing). CVC קצר מכפיל אות אחרונה (run → running).',
        },
      ],
      tip: 'אל תשכחו את פועל העזר am/is/are לפני ה-ing!',
    },
  },
  {
    id: 'eng-past-simple-6',
    subject: 'english',
    grade: 6,
    strand: 'grammar',
    strandLabel: 'דקדוק ותחביר',
    title: 'Past Simple (עבר פשוט — רגילים ויוצאי דופן)',
    shortDesc: 'תוספת ed, פעלים חריגים (went, ate, saw), didn׳t ו-Did',
    keywords: ['past simple', 'עבר פשוט', 'ed', 'did', 'didnt', 'yesterday', 'last week', 'irregular', 'יוצאי דופן'],
    icon: '⏳',
    summary: {
      title: 'Past Simple — עבר פשוט',
      rules: [
        {
          heading: 'מילות זמן של עבר',
          body: 'yesterday, last week, last year, two days ago, in 2020.',
        },
        {
          heading: 'פעלים רגילים ויוצאי דופן',
          body: 'רגילים: מוסיפים ed (walk → walked, study → studied). יוצאי דופן: go→went, see→saw, eat→ate, make→made, write→wrote.',
        },
        {
          heading: 'שלילה ושאלה — Did / Didn׳t',
          body: 'בשאלה (Did) ובשלילה (didn׳t) הפועל תמיד חוזר לצורת הבסיס (V1)!',
          example: 'We went to Jerusalem. → Did you go? → We didn\'t go.',
          exampleDir: 'ltr',
        },
      ],
      tip: 'זכרו: ברגע ש-Did או didn׳t נכנסים למשפט, הפועל חוזר מיד לצורת V1 (בלי ed ובלי צורת עבר)!',
    },
  },
  {
    id: 'eng-future-comp-6',
    subject: 'english',
    grade: 6,
    strand: 'grammar',
    strandLabel: 'דקדוק ותחביר',
    title: 'Future (Will / Going to), השוואת תארים ו-Wh-Questions',
    shortDesc: 'זמן עתיד, bigger / the biggest ומילות שאלה',
    keywords: ['future', 'will', 'going to', 'עתיד', 'comparative', 'superlative', 'השוואת תארים', 'wh', 'מילות שאלה'],
    icon: '🚀',
    summary: {
      title: 'עתיד, השוואת תארים ומילות שאלה',
      rules: [
        {
          heading: 'זמן עתיד (tomorrow, next week)',
          body: 'will + פועל בסיסי (I will help you) או am/is/are going to + פועל בסיסי.',
        },
        {
          heading: 'השוואת תארים',
          body: 'תואר קצר: +er than (taller than) / the +est (the tallest). תואר ארוך: more ... than / the most .... יוצא דופן: good → better → the best.',
          example: 'Mt. Hermon is higher than Mt. Tabor.',
          exampleDir: 'ltr',
        },
        {
          heading: 'Wh-Questions',
          body: 'Who (מי), What (מה), Where (איפה), When (מתי), Why (למה), How (איך).',
        },
      ],
      tip: 'אחרי will הפועל תמיד נשאר נקי בצורת V1!',
    },
  },
  {
    id: 'eng-tenses-7',
    subject: 'english',
    grade: 7,
    strand: 'grammar',
    strandLabel: 'דקדוק ותחביר',
    title: 'אתגר כיתה ז׳ — שילוב זמנים, Modals ו-Past Progressive',
    shortDesc: 'בחירת הזמן הנכון לפי הקשר, must/should/could ו-was/were+ing',
    keywords: ['modals', 'should', 'must', 'could', 'past progressive', 'זמנים', 'כיתה ז', 'העשרה'],
    icon: '🎓',
    summary: {
      title: 'שילוב זמנים ו-Modals (כיתה ז׳)',
      rules: [
        {
          heading: 'Modals (פעלי אופן)',
          body: 'should (כדאי/מומלץ), must (חייב), mustn׳t (אסור), could (יכולתי/אפשר). אחריהם תמיד פועל בסיסי (V1)!',
          example: 'You should drink water on a hot hike.',
          exampleDir: 'ltr',
        },
        {
          heading: 'Past Progressive (עבר ממושך)',
          body: 'was / were + V-ing — פעולה שהייתה באמצע להתרחש בעבר.',
          example: 'While we were walking, it started to rain.',
          exampleDir: 'ltr',
        },
      ],
      tip: 'חפשו תמיד את "מילת הזמן" במשפט — היא המצפן שמגלה איזה זמן לבחור!',
    },
  },

  // --- STRAND 3: reading (הבנת הנקרא) ---
  {
    id: 'eng-reading-4',
    subject: 'english',
    grade: 4,
    strand: 'reading',
    strandLabel: 'הבנת הנקרא',
    title: 'הבנת הנקרא — כיתה ד׳ (סיפורים קצרים מהחיים)',
    shortDesc: 'סיפורים ידידותיים על משפחה, שבת, טבע וחברים (כולל הקראה)',
    keywords: ['הבנת הנקרא', 'קריאה', 'טקסט', 'סיפור', 'reading', 'unseen', 'אנסין'],
    icon: '📚',
    summary: {
      title: 'טיפים לאנסין (הבנת הנקרא)',
      rules: [
        {
          heading: '1. קוראים את הכותרת קודם',
          body: 'הכותרת כבר מספרת לנו על מה הסיפור!',
        },
        {
          heading: '2. מחפשים מילים מוכרות ושמות',
          body: 'לא חייבים להבין כל מילה כדי להבין את הסיפור. שימו לב לשמות, מספרים וימים.',
        },
        {
          heading: '3. מאזינים לסיפור',
          body: 'אפשר ללחוץ על כפתור הרמקול כדי לשמוע את הקטע תוך כדי קריאה!',
        },
      ],
      tip: 'התשובה כמעט תמיד "מתחבאת" בתוך הטקסט — חזרו לפסקה הרלוונטית ובדקו!',
    },
  },
  {
    id: 'eng-reading-5',
    subject: 'english',
    grade: 5,
    strand: 'reading',
    strandLabel: 'הבנת הנקרא',
    title: 'הבנת הנקרא — כיתה ה׳ (ירושלים, עזרה לזולת וטבע)',
    shortDesc: 'קטעי קריאה עשירים עם שאלות הבנה והקשר',
    keywords: ['אנסין ה', 'הבנת הנקרא ה', 'reading 5', 'קטע קריאה'],
    icon: '🌿',
    summary: {
      title: 'הבנת הנקרא — כיתה ה׳',
      rules: [
        {
          heading: 'שאלות Wh- על הטקסט',
          body: 'Who = שם של אדם | Where = מקום | When = זמן/יום | Why = סיבה (חפשו because!).',
        },
        {
          heading: 'הבנה מתוך הקשר',
          body: 'מילה לא מוכרת? קראו את המשפט שלפניה ואחריה כדי לנחש את המשמעות.',
        },
      ],
      tip: 'המילה "because" בטקסט כמעט תמיד מסמנת תשובה לשאלת Why!',
    },
  },
  {
    id: 'eng-reading-6',
    subject: 'english',
    grade: 6,
    strand: 'reading',
    strandLabel: 'הבנת הנקרא',
    title: 'הבנת הנקרא — כיתה ו׳ (ארץ ישראל, מדע וחסד)',
    shortDesc: 'קטעי אנסין ברמת סיום יסודי עם שאלות הסקה',
    keywords: ['אנסין ו', 'הבנת הנקרא ו', 'reading 6', 'מיצ״ב', 'הסקה'],
    icon: '🏛️',
    summary: {
      title: 'אסטרטגיות לאנסין — כיתה ו׳',
      rules: [
        {
          heading: 'סריקה מהירה + קריאה מעמיקה',
          body: 'קראו את הטקסט פעם אחת להבנה כללית, ואז קראו את השאלות וחזרו למשפט המדויק.',
        },
        {
          heading: 'זיהוי רעיון מרכזי',
          body: 'הרעיון המרכזי (Main Idea) מופיע לרוב בכותרת ובמשפט הפתיחה או הסיום.',
        },
      ],
      tip: 'בשאלות "נכון / לא נכון" שימו לב למילים קטנות כמו not, never, always, only!',
    },
  },
  {
    id: 'eng-reading-7',
    subject: 'english',
    grade: 7,
    strand: 'reading',
    strandLabel: 'הבנת הנקרא',
    title: 'הבנת הנקרא העשרה — כיתה ז׳',
    shortDesc: 'קטעי מידע וערכים מאתגרים עם הסקת מסקנות',
    keywords: ['אנסין ז', 'reading 7', 'העשרה קריאה'],
    icon: '🔭',
    summary: {
      title: 'קריאה מתקדמת — אתגר כיתה ז׳',
      rules: [
        {
          heading: 'הסקת מסקנות (Inference)',
          body: 'לפעמים התשובה לא כתובה במילים זהות אלא במילים נרדפות — חפשו את הרעיון!',
        },
      ],
      tip: 'נסו לסכם לעצמכם כל פסקה במשפט אחד קצר בעברית.',
    },
  },

  // --- STRAND 4: skills (שמיעה, איות, בניית משפטים ודיבור) ---
  {
    id: 'eng-listening-4',
    subject: 'english',
    grade: 4,
    strand: 'skills',
    strandLabel: 'שמיעה, איות ודיבור',
    title: 'הבנת הנשמע (Listening) — מילים ומשפטים בקול',
    shortDesc: 'האזנה להגייה טבעית באנגלית ובחירת המשמעות הנכונה',
    keywords: ['listening', 'שמיעה', 'האזנה', 'הבנת הנשמע', 'קול'],
    icon: '🎧',
    summary: {
      title: 'איך מצליחים בהבנת הנשמע?',
      rules: [
        {
          heading: 'הקשיבו פעמיים',
          body: 'פעם ראשונה במהירות רגילה, ואם צריך — לחצו על כפתור הצב 🐢 להאזנה איטית וברורה!',
        },
        {
          heading: 'התמקדו במילות המפתח',
          body: 'שמות עצם, פעלים, מספרים וזמנים מספרים את עיקר המשפט.',
        },
      ],
      tip: 'אפשר לשנות בין הגייה אמריקאית לבריטית בהגדרות ההורים!',
    },
  },
  {
    id: 'eng-spelling-4',
    subject: 'english',
    grade: 5,
    strand: 'skills',
    strandLabel: 'שמיעה, איות ודיבור',
    title: 'איות ובניית משפטים (Spelling & Sentence Builder)',
    shortDesc: 'סידור מילים למשפט תקין באנגלית ותרגול כתיב נכון',
    keywords: ['איות', 'הכתבה', 'כתיבה', 'בניית משפטים', 'spelling', 'writing', 'dictation'],
    icon: '✍️',
    summary: {
      title: 'סדר המילים במשפט אנגלי',
      rules: [
        {
          heading: 'מבנה משפט חיוב',
          body: 'נושא (מי?) + פועל (עושה מה?) + משלים (את מה / איפה / מתי).',
          example: 'Eliav   reads   a book   every evening.',
          exampleDir: 'ltr',
        },
        {
          heading: 'תואר לפני שם עצם!',
          body: 'הפוך מעברית! באנגלית התואר בא לפני השם: a blue sky (שמיים כחולים).',
          example: 'a big red apple  (ולא: an apple big red)',
          exampleDir: 'ltr',
        },
      ],
      tip: 'באנגלית תמיד מתחילים באות גדולה ומסיימים בנקודה או סימן שאלה!',
    },
  },
  {
    id: 'eng-speaking-4',
    subject: 'english',
    grade: 5,
    strand: 'skills',
    strandLabel: 'שמיעה, איות ודיבור',
    title: 'תרגול דיבור והגייה במיקרופון (Speaking)',
    shortDesc: 'הקשבה למילה או משפט ואמירתם בקול למיקרופון',
    keywords: ['דיבור', 'הגייה', 'מיקרופון', 'speaking', 'pronunciation'],
    icon: '🎙️',
    summary: {
      title: 'תרגול דיבור בביטחון',
      rules: [
        {
          heading: 'שלב 1 — מאזינים קודם',
          body: 'לחצו על "השמע" כדי לשמוע איך הוגים את המשפט בצורה ברורה.',
        },
        {
          heading: 'שלב 2 — מדברים רגוע וברור',
          body: 'לחצו על כפתור המיקרופון ואמרו את המשפט בקצב נעים (אין צורך למהר!).',
        },
      ],
      tip: 'ככל שמדברים יותר בקול רם — ככה האנגלית הופכת לטבעית וזורמת!',
    },
  },

  // =========================================================================
  // HEBREW READING & WRITING — גן חובה עד כיתה א׳ (תהילה!)
  // =========================================================================
  {
    id: 'heb-letters-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'letters',
    strandLabel: 'אוֹתִיּוֹת וּצְלִילִים',
    title: 'אוֹצַר הָאוֹתִיּוֹת (א׳–ת׳ וְסוֹפִיּוֹת)',
    shortDesc: 'הכרת שמות האותיות, צלילים ואותיות סופיות במשחקים צבעוניים',
    keywords: ['אותיות', 'אלף בית', 'סופיות', 'גן חובה', 'קריאה'],
    icon: '🅰️',
    summary: {
      title: 'אוֹתִיּוֹת הָאָלֶף-בֵּית וְסוֹפִיּוֹת',
      rules: [
        {
          heading: '22 אותיות + 5 אותיות סופיות',
          body: 'בסוף מילה, 5 אותיות מתיישרות ומתארכות: מַנְצְפַּ״ךְ — ך, ם, ן, ף, ץ!',
          example: 'גַּן · שָׁלוֹם · עֵץ · מֶלֶךְ · כַּף',
        },
      ],
      tip: 'כדאי ללחוץ על כפתור הרמקול כדי לשמוע כל אות ומילה בקול!',
    },
  },
  {
    id: 'heb-phonemic-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'phonemic',
    strandLabel: 'מוֹדָעוּת פוֹנוֹלוֹגִית',
    title: 'צְלִיל פּוֹתֵחַ וּצְלִיל סוֹגֵר',
    shortDesc: 'זיהוי האות שפותחת כל מילה דרך תמונות והקראה בקול',
    keywords: ['צליל פותח', 'צליל סוגר', 'פונולוגית', 'הקשבה'],
    icon: '👂',
    summary: {
      title: 'צליל פותח במילה',
      rules: [
        {
          heading: 'מקשיבים לתחילת המילה',
          body: 'אומרים את שם התמונה לאט ושומעים איזו אות פותחת אותה!',
          example: 'שֶׁמֶשׁ → ש׳ | פֶּרַח → פ׳ | תְּהִילָּה → ת׳',
        },
      ],
      tip: 'שחקו "באיזו אות מתחיל..." גם בנסיעה או ליד שולחן שבת!',
    },
  },
  {
    id: 'heb-nikud-a-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'nikud',
    strandLabel: 'קְרִיאָה עִם נִקּוּד',
    title: 'תְּנוּעַת אַה — קָמָץ וּפַתַח (אָ, בָּ, שַׁ)',
    shortDesc: 'השער הראשון לקריאה אמיתית: אַבָּא, גַּן, דָּג, שַׁבָּת, חַלָּה',
    keywords: ['קמץ', 'פתח', 'ניקוד', 'תנועה', 'אבא'],
    icon: '☀️',
    summary: {
      title: 'קָמָץ ( ָ ) וּפַתַח ( ַ ) — צליל "אַה!"',
      rules: [
        {
          heading: 'פותחים פה גדול — אַה!',
          body: 'קו קטן או T קטנה מתחת לאות נותנים לה את הצליל "אַה".',
          example: 'אַבָּא · בַּיִת · שַׁבָּת · חַלָּה · דָּג',
        },
      ],
      tip: 'ברגע שמכירים קמץ ופתח כבר אפשר לקרוא עשרות מילים אמיתיות!',
    },
  },
  {
    id: 'heb-nikud-i-e-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'nikud',
    strandLabel: 'קְרִיאָה עִם נִקּוּד',
    title: 'תְּנוּעוֹת אִי וְאֵי — חִירִיק, צֵירֵי וְסֶגּוֹל',
    shortDesc: 'קריאת אִמָּא, תְּהִילָּה, נֵר, לֵב, סֵפֶר, שֶׁמֶשׁ וּפֶרַח',
    keywords: ['חיריק', 'צירי', 'סגול', 'אמא', 'תהילה'],
    icon: '🌸',
    summary: {
      title: 'חִירִיק ( ִ ), צֵירֵי ( ֵ ) וְסֶגּוֹל ( ֶ )',
      rules: [
        {
          heading: 'חִירִיק — נקודה אחת למטה = "אִי!"',
          body: 'חיוך רחב — אִמָּא, שִׁיר, תְּהִילָּה!',
        },
        {
          heading: 'צֵירֵי (2 נקודות) וְסֶגּוֹל (3 נקודות) = "אֵה!"',
          body: 'נֵר, לֵב, עֵץ, סֵפֶר, שֶׁמֶשׁ, פֶּרַח!',
        },
      ],
      tip: 'שימו לב למספר הנקודות מתחת לאות: 1 = אִי, 2 או 3 = אֵה!',
    },
  },
  {
    id: 'heb-nikud-o-u-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'nikud',
    strandLabel: 'קְרִיאָה עִם נִקּוּד',
    title: 'תְּנוּעוֹת אוֹ וְאוּ — חוֹלָם וְשׁוּרוּק',
    shortDesc: 'קריאת אוֹר, שָׁלוֹם, תּוֹרָה, כּוֹכָב, סוּס וְתוּת',
    keywords: ['חולם', 'שורוק', 'קובוץ', 'אור', 'שלום', 'תורה'],
    icon: '✨',
    summary: {
      title: 'חוֹלָם ( וֹ ) וְשׁוּרוּק ( וּ )',
      rules: [
        {
          heading: 'חוֹלָם — נקודה למעלה = "אוֹ!"',
          body: 'אוֹר, שָׁלוֹם, תּוֹרָה, כּוֹכָב!',
        },
        {
          heading: 'שׁוּרוּק — נקודה בבטן של ה-ו׳ = "אוּ!"',
          body: 'סוּס, תּוּת, תַּפּוּחַ!',
        },
      ],
      tip: 'נקודה על הראש = אוֹ! נקודה בבטן = אוּ!',
    },
  },
  {
    id: 'heb-syllables-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'reading',
    strandLabel: 'בְּנִיַּת מִלִּים וּקְרִיאָה',
    title: 'מְחַבְּרִים הֲבָרוֹת לְמִלִּים!',
    shortDesc: 'בניית מילים מאותיות והברות צבעוניות — כולל תְּהִילָּה, אַבָּא וְאִמָּא',
    keywords: ['הברות', 'בניית מילים', 'חיבור אותיות', 'משחק מילים'],
    icon: '🧩',
    summary: {
      title: 'מחברים אותיות למילה שלמה',
      rules: [
        {
          heading: 'קוראים מימין לשמאל ומחברים',
          body: 'כל אריח הוא צליל אחד — לוחצים עליהם לפי הסדר ומגלים את המילה!',
          example: 'תְּ + הִי + לָּ + ה = תְּהִילָּה 🌟',
        },
      ],
      tip: 'קראו כל הברה בקול רם ואז חברו אותן מהר יותר!',
    },
  },
  {
    id: 'heb-words-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'reading',
    strandLabel: 'בְּנִיַּת מִלִּים וּקְרִיאָה',
    title: 'קְרִיאַת מִלִּים עִם נִקּוּד וְהַתְאָמָה לִתְמוּנָה',
    shortDesc: 'קוראים מילים יומיומיות ומשפחתיות ומתאימים לתמונה הנכונה',
    keywords: ['קריאת מילים', 'מילים', 'ניקוד', 'תמונות'],
    icon: '📖',
    summary: {
      title: 'קוראים מילים אמיתיות!',
      rules: [
        {
          heading: 'עוצרים על כל אות + הניקוד שלה',
          body: 'רואים את האות, מסתכלים מה הניקוד מתחתיה או לידה, ומחברים את הצלילים.',
          example: 'בַּ + יִ + ת = בַּיִת 🏠',
        },
      ],
      tip: 'כל מילה שתקראי היום תצטרף לאוסף המילים שאת כבר מכירה!',
    },
  },
  {
    id: 'heb-writing-0',
    subject: 'hebrew',
    grade: 0,
    strand: 'writing',
    strandLabel: 'כְּתִיבָה חֲוָיָתִית',
    title: 'כְּתִיבַת אוֹתִיּוֹת וּמִלִּים עַל הַמָּסָךְ',
    shortDesc: 'עוברים על קו מנחה צבעוני ולומדים לכתוב א׳–ת׳, תְּהִילָּה, אַבָּא וְאִמָּא',
    keywords: ['כתיבה', 'כתיבת אותיות', 'מעקב', 'ציור אותיות'],
    icon: '✏️',
    summary: {
      title: 'איך כותבים אותיות יפה?',
      rules: [
        {
          heading: 'מתחילים למעלה ועוברים בנחת',
          body: 'עוברים עם האצבע (בנייד) או העכבר (במחשב) על האות המנוקדת וצובעים אותה בצבעי קשת!',
        },
      ],
      tip: 'במשחק "לוח כתיבה ואותיות" אפשר לבחור לבד כל אות ומילה שרוצים לכתוב!',
    },
  },
  {
    id: 'heb-sentences-1',
    subject: 'hebrew',
    grade: 1,
    strand: 'reading',
    strandLabel: 'הֲכָנָה לְכִתָּה א׳',
    title: 'קְרִיאַת מִשְׁפָּטִים קְצָרִים (הַעֲשָׁרָה כִּתָּה א׳)',
    shortDesc: 'אתגר משמח לקוראות צעירות: משפטים קצרים ומנוקדים עם הבנה',
    keywords: ['משפטים', 'כיתה א', 'העשרה', 'סיפורים קצרים'],
    icon: '🌟',
    summary: {
      title: 'קריאת משפט שלם!',
      rules: [
        {
          heading: 'מילה ועוד מילה = סיפור קטן',
          body: 'קוראים מילה אחת בכל פעם, ומבינים מה קורה בסיפור!',
          example: 'אִמָּא מַדְלִיקָה נֵרוֹת שַׁבָּת. 🕯️',
        },
      ],
      tip: 'אפשר תמיד ללחוץ על הרמקול כדי לבדוק אם קראת בדיוק נכון!',
    },
  },
  // =========================================================================
  // KINDERGARTEN / GRADE 1 VISUAL MATH — גן חובה וכיתה א׳ (תהילה!)
  // =========================================================================
  {
    id: 'math-count-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    strandLabel: 'חֶשְׁבּוֹן לַגַּן',
    title: 'סְפִירָה וְהַכָּרַת הַסְּפָרוֹת (1–10)',
    shortDesc: 'סופרים תפוחים, כוכבים ופרחים צבעוניים ומתאימים את המספר הנכון',
    keywords: ['ספירה', 'מספרים עד 10', 'גן חובה', 'כמות'],
    icon: '🍎',
    summary: {
      title: 'סופרים בנחת עם האצבע!',
      rules: [
        {
          heading: 'סופרים אחד אחד',
          body: 'מצביעים על כל תמונה וסופרים בקול: אחת, שתיים, שלוש...',
          example: '🍎 🍎 🍎 🍎 = 4',
        },
      ],
      tip: 'המספר האחרון שאמרנו בספירה הוא הכמות הכוללת!',
    },
  },
  {
    id: 'math-compare-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    strandLabel: 'חֶשְׁבּוֹן לַגַּן',
    title: 'יּוֹתֵר, פָּחוֹת אוֹ שָׁוֶה (עַד 10)',
    shortDesc: 'בודקים איפה יש יותר, איפה פחות, ומי המספר שבא אחרי',
    keywords: ['גדול קטן', 'יותר פחות', 'השוואת כמויות', 'מספר עוקב'],
    icon: '⚖️',
    summary: {
      title: 'מי גדול יותר?',
      rules: [
        {
          heading: 'משווים שתי קבוצות',
          body: 'סופרים כל קבוצה ובודקים היכן יש יותר חפצים או איזה מספר בא אחרי!',
          example: '7 גדול מ-4 | אחרי 5 בא 6',
        },
      ],
      tip: 'אפשר תמיד להיעזר באצבעות של שתי הידיים!',
    },
  },
  {
    id: 'math-add-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    strandLabel: 'חֶשְׁבּוֹן לַגַּן',
    title: 'חִבּוּר שָׂמֵחַ עַד 10 עִם תְּמוּנוֹת',
    shortDesc: 'מחברים שתי קבוצות של תמונות ומגלים כמה יש ביחד!',
    keywords: ['חיבור עד 10', 'חיבור לגן', 'ועוד', 'כמה ביחד'],
    icon: '➕',
    summary: {
      title: 'חיבור = מצרפים ביחד!',
      rules: [
        {
          heading: 'סופרים את שתי הקבוצות יחד',
          body: 'לוקחים את הכמות הראשונה וממשיכים לספור גם את הקבוצה השנייה.',
          example: '🌸🌸 + 🌸🌸🌸 = 5',
        },
      ],
      tip: 'מתחילים מהמספר הגדול וממשיכים לספור קדימה על האצבעות!',
    },
  },
  {
    id: 'math-sub-0',
    subject: 'math',
    grade: 1,
    strand: 'numbers',
    strandLabel: 'הֲכָנָה לְכִתָּה א׳',
    title: 'חִסּוּר עַד 10 עִם תְּמוּנוֹת',
    shortDesc: 'כמה נשארו אחרי שאכלנו או נתנו לחברה? חיסור ברור וכיפי!',
    keywords: ['חיסור עד 10', 'פחות', 'כמה נשאר', 'כיתה א'],
    icon: '➖',
    summary: {
      title: 'חיסור = כמה נשאר?',
      rules: [
        {
          heading: 'מורידים וסופרים מה שנשאר',
          body: 'התמונות המוצללות ירדו — סופרים רק את מה שנשאר צבעוני!',
          example: '🍓🍓🍓🍓🍓 פחות 2 = 3',
        },
      ],
      tip: 'מרימים אצבעות לפי הכמות הראשונה ומורידים את מה שנתנו!',
    },
  },
  {
    id: 'math-shapes-0',
    subject: 'math',
    grade: 0,
    strand: 'geometry',
    strandLabel: 'צוּרוֹת וְגֵאוֹמֶטְרִיָּה לַגַּן',
    title: 'צוּרוֹת הַנְדָּסִיּוֹת צִבְעוֹנִיּוֹת',
    shortDesc: 'מכירים עיגול, משולש, ריבוע, מלבן וכוכב במשחקי צורות שמחים',
    keywords: ['צורות', 'עיגול', 'משולש', 'ריבוע', 'מלבן'],
    icon: '🔷',
    summary: {
      title: 'מזהים צורות לפי הפינות!',
      rules: [
        {
          heading: 'סופרים צלעות ופינות',
          body: 'לעיגול אין פינות, למשולש יש 3 פינות, ולריבוע ומלבן יש 4 פינות!',
        },
      ],
      tip: 'חפשו צורות גם סביבכם בבית — צלחת היא עיגול, ספר הוא מלבן!',
    },
  },
  ...EXPANDED_CURRICULUM_TOPICS,
];

export function getTopicsBySubject(subject: Subject): CurriculumTopic[] {
  return CURRICULUM_TOPICS.filter((t) => t.subject === subject);
}

export function getTopicById(id: string): CurriculumTopic | undefined {
  return CURRICULUM_TOPICS.find((t) => t.id === id);
}
