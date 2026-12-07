/**
 * Daily Values, Parasha & Middot Riddles — rotating every single day of the year!
 * Separate age-calibrated banks:
 * - DAILY_RIDDLES_OLDER: Eliav & Hodaya (Grades 3-7)
 * - DAILY_RIDDLES_KINDER: Tehila (Kindergarten / Grade 1, with nikud & Hebrew audio!)
 */

import { getLocalDayNumber } from '../utils/hebrew';

export interface DailyRiddle {
  id: string;
  category: string;
  emoji: string;
  question: string;
  audioHe?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  coins: number;
}

export const DAILY_RIDDLES_OLDER: DailyRiddle[] = [
  {
    id: 'r-1',
    category: 'פרשת בראשית',
    emoji: '🌈',
    question: 'מה היה הסימן שהקב״ה נתן לנח אחרי המבול שיותר לא יהיה מבול על העולם?',
    options: ['קשת בענן', 'ענן כבוד', 'עלה של זית', 'כוכב מיוחד'],
    correctIndex: 0,
    explanation: '״אֶת קַשְׁתִּי נָתַתִּי בֶּעָנָן״ — הקשת מזכירה את ברית השלום עם העולם.',
    coins: 15,
  },
  {
    id: 'r-2',
    category: 'מידות טובות',
    emoji: '🤝',
    question: 'איזו מידה מפורסמת לימד אותנו אברהם אבינו כשישב בפתח האוהל בחום היום?',
    options: ['הכנסת אורחים', 'שמירת הלשון', 'השבת אבידה', 'ביקור חולים'],
    correctIndex: 0,
    explanation: 'אברהם אבינו פתח אוהל לארבע רוחות כדי לארח בשמחה כל עובר אורח!',
    coins: 15,
  },
  {
    id: 'r-3',
    category: 'פרקי אבות',
    emoji: '🦁',
    question: 'השלימו את המשנה: ״אֵיזֶהוּ גִּבּוֹר? ...״',
    options: ['הַכּוֹבֵשׁ אֶת יִצְרוֹ', 'הַמְּנַצֵּחַ בְּמִלְחָמָה', 'הָרָץ הֲכִי מַהֵר', 'הַלּוֹמֵד הֲכִי הַרְבֵּה'],
    correctIndex: 0,
    explanation: 'גבורה אמיתית היא שליטה עצמית, סבלנות ובחירה בטוב גם כשקשה!',
    coins: 15,
  },
  {
    id: 'r-4',
    category: 'פרשת וישב',
    emoji: '🎨',
    question: 'מה העניק יעקב אבינו לבנו יוסף כמתנה מיוחדת?',
    options: ['כתונת פסים', 'מטה של עץ זית', 'גביע של כסף', 'מגילת קלף'],
    correctIndex: 0,
    explanation: 'יעקב עשה ליוסף כתונת פסים צבעונית ומיוחדת.',
    coins: 15,
  },
  {
    id: 'r-5',
    category: 'פרשת שמות',
    emoji: '🔥',
    question: 'איזה מראה מופלא ראה משה רבנו במדבר כשהוא רעה את צאן יתרו?',
    options: ['סנה בוער באש ואיננו אוכל', 'נהר שזורם הפוך', 'עמוד אש באמצע הים', 'עץ שמצמיח כסף'],
    correctIndex: 0,
    explanation: 'הסנה בער באש ולא נשרף — ומשם קרא ה׳ למשה להוציא את ישראל ממצרים!',
    coins: 15,
  },
  {
    id: 'r-6',
    category: 'חגי ישראל',
    emoji: '🍯',
    question: 'למה אוכלים תפוח בדבש בערב ראש השנה?',
    options: ['כדי שתתחדש עלינו שנה טובה ומתוקה', 'כי תפוח גדל רק בתשרי', 'זכר למן במדבר', 'כדי לחגוג את קציר החיטים'],
    correctIndex: 0,
    explanation: '״יְהִי רָצוֹן שֶׁתְּחַדֵּשׁ עָלֵינוּ שָׁנָה טוֹבָה וּמְתוּקָה״!',
    coins: 15,
  },
  {
    id: 'r-7',
    category: 'ארץ ישראל',
    emoji: '🫒',
    question: 'איזה פרי אינו נמנה בין שבעת המינים שנשתבחה בהם ארץ ישראל?',
    options: ['תפוח', 'רימון', 'תמר', 'תאנה'],
    correctIndex: 0,
    explanation: 'שבעת המינים הם: חיטה, שעורה, גפן, תאנה, רימון, זית ותמר!',
    coins: 15,
  },
  {
    id: 'r-8',
    category: 'פרשת בשלח',
    emoji: '🍞',
    question: 'איך נקרא הלחם שירד מן השמיים לבני ישראל במדבר במשך 40 שנה?',
    options: ['מָן', 'לֶחֶם הַפָּנִים', 'מַצָּה', 'חַלָּה'],
    correctIndex: 0,
    explanation: 'בכל בוקר ירד המן, וביום שישי ירדה מנת לחם משנה לכבוד השבת!',
    coins: 15,
  },
  {
    id: 'r-9',
    category: 'פרקי אבות',
    emoji: '😊',
    question: 'השלימו: ״אֵיזֶהוּ עָשִׁיר? ...״',
    options: ['הַשָּׂמֵחַ בְּחֶלְקוֹ', 'שֶׁיֵּשׁ לוֹ הַרְבֵּה זָהָב', 'שֶׁיֵּשׁ לוֹ בַּיִת גָּדוֹל', 'שֶׁלֹּא צָרִיךְ לַעֲבֹד'],
    correctIndex: 0,
    explanation: 'העושר האמיתי הוא הכרת הטוב ושמחה במה שיש לנו!',
    coins: 15,
  },
  {
    id: 'r-10',
    category: 'שבת קודש',
    emoji: '🕯️',
    question: 'למה מניחים שתי חלות שלמות על שולחן השבת?',
    options: ['זכר ללחם המשנה שירד במדבר ביום שישי', 'כדי שיספיק לכל השבוע', 'זכר לשני לוחות הברית בלבד', 'כדי שיהיו שני טעמים שונים'],
    correctIndex: 0,
    explanation: 'ביום שישי ירד במדבר מן כפול (לחם משנה), ולכן אנו מברכים על שתי חלות שלמות!',
    coins: 15,
  },
  {
    id: 'r-11',
    category: 'פרשת יתרו',
    emoji: '⛰️',
    question: 'על איזה הר ניתנה התורה ועשרת הדיברות לעם ישראל?',
    options: ['הר סיני', 'הר הכרמל', 'הר החרמון', 'הר נבו'],
    correctIndex: 0,
    explanation: 'הר סיני היה הר נמוך וצנוע, ללמד אותנו שהתורה אוהבת מידת ענווה!',
    coins: 15,
  },
  {
    id: 'r-12',
    category: 'מידות טובות',
    emoji: '💛',
    question: 'איזו מצווה אומרת לנו להחזיר לחבר חפץ שאבד לו?',
    options: ['השבת אבידה', 'כיבוד הורים', 'ביקור חולים', 'מתן בסתר'],
    correctIndex: 0,
    explanation: 'השבת אבידה היא אחת המצוות היפות של אחריות ודאגה לאחר!',
    coins: 15,
  },
  {
    id: 'r-13',
    category: 'חגי ישראל',
    emoji: '🕎',
    question: 'כמה ימים דלק פך השמן הקטן בנס חנוכה?',
    options: ['שמונה ימים', 'שבעה ימים', 'עשרה ימים', 'שישה ימים'],
    correctIndex: 0,
    explanation: 'פך שמן שהספיק ליום אחד דלק בנס במשך שמונה ימים שלמים!',
    coins: 15,
  },
  {
    id: 'r-14',
    category: 'פרשת שלח',
    emoji: '🍇',
    question: 'מי היו שני המרגלים שדיברו טוב על ארץ ישראל ואמרו ״טוֹבָה הָאָרֶץ מְאֹד מְאֹד״?',
    options: ['יהושע בן נון וכלב בן יפונה', 'אהרן ומרים', 'נדב ואביהוא', 'משה ואהרן'],
    correctIndex: 0,
    explanation: 'יהושע וכלב ראו את הטוב בארץ ישראל והאמינו בה׳ באומץ!',
    coins: 15,
  },
  {
    id: 'r-15',
    category: 'פרקי אבות',
    emoji: '📖',
    question: 'השלימו: ״אֵיזֶהוּ חָכָם? ...״',
    options: ['הַלּוֹמֵד מִכָּל אָדָם', 'הַיּוֹדֵעַ הַכֹּל לְבַד', 'הַמְּדַבֵּר הֲכִי הַרְבֵּה', 'הַקּוֹרֵא הֲכִי מַהֵר'],
    correctIndex: 0,
    explanation: 'מכל אדם — גדול או קטן — אפשר ללמוד דבר טוב וחכם!',
    coins: 15,
  },
  {
    id: 'r-16',
    category: 'תנ״ך',
    emoji: '🎵',
    question: 'באיזה כלי נגינה ניגן דוד המלך כדי לשמח את שאול המלך ולכתוב את מזמורי תהילים?',
    options: ['כינור (נבל)', 'חצוצרה', 'תוף מרים', 'חליל'],
    correctIndex: 0,
    explanation: 'דוד נקרא ״נעים זמירות ישראל״ וניגן בכינור בנעימות!',
    coins: 15,
  },
  {
    id: 'r-17',
    category: 'חגי ישראל',
    emoji: '🌿',
    question: 'מהם ארבעת המינים שנוטלים בחג הסוכות?',
    options: ['אתרוג, לולב, הדס וערבה', 'רימון, זית, תמר ותאנה', 'חיטה, שעורה, גפן וזית', 'אתרוג, תפוח, לולב ושופר'],
    correctIndex: 0,
    explanation: 'ארבעת המינים מאוגדים יחד ומסמלים את האחדות של כל עם ישראל!',
    coins: 15,
  },
  {
    id: 'r-18',
    category: 'מידות טובות',
    emoji: '🗣️',
    question: 'איזו מצווה מלמדת אותנו לדבר טוב על חברים ולא לספר דברים פוגעים מאחורי הגב?',
    options: ['שמירת הלשון', 'הכנסת אורחים', 'ביכורים', 'צדקה'],
    correctIndex: 0,
    explanation: '״נְצֹר לְשׁוֹנְךָ מֵרָע״ — מילה טובה בונה עולם שלם!',
    coins: 15,
  },
  {
    id: 'r-19',
    category: 'ארץ ישראל',
    emoji: '🏛️',
    question: 'איזו עיר נקראת ״עִיר דָּוִד״ ו״עִיר הַשָּׁלוֹם״?',
    options: ['ירושלים', 'חברון', 'צפת', 'טבריה'],
    correctIndex: 0,
    explanation: 'ירושלים — עיר הבירה שלנו, שהתפילות של עם ישראל פונות אליה מכל העולם!',
    coins: 15,
  },
  {
    id: 'r-20',
    category: 'חגי ישראל',
    emoji: '🎭',
    question: 'אילו מצוות מיוחדות של חסד ושמחה מקיימים בחג הפורים?',
    options: ['משלוח מנות ומתנות לאביונים', 'הדלקת נרות חנוכה', 'ישיבה בסוכה', 'תקיעה בשופר'],
    correctIndex: 0,
    explanation: 'בפורים שולחים משלוח מנות לחבר ונותנים מתנות לאביונים כדי שכולם ישמחו!',
    coins: 15,
  },
  {
    id: 'r-21',
    category: 'פרשת וירא',
    emoji: '⭐',
    question: 'למה דימה הקב״ה את מספר בניו וצאצאיו של אברהם אבינו?',
    options: ['לכוכבי השמיים ולחול אשר על שפת הים', 'לעצים שביער', 'להרים שבאזור', 'לטיפות הגשם'],
    correctIndex: 0,
    explanation: '״הַבֶּט נָא הַשָּׁמַיְמָה וּסְפֹר הַכּוֹכָבִים״ — ברכה נפלאה שעם ישראל יהיה גדול ומאיר!',
    coins: 15,
  },
  {
    id: 'r-22',
    category: 'פרקי אבות',
    emoji: '🌱',
    question: '״וְהֱוֵי מְקַבֵּל אֶת כָּל הָאָדָם ...״ — איך צריך לקבל כל אדם?',
    options: ['בְּסֵבֶר פָּנִים יָפוֹת', 'בְּמַהִירוּת רַבָּה', 'בְּשֶׁקֶט מֻחְלָט', 'בְּמַתָּנָה יְקָרָה'],
    correctIndex: 0,
    explanation: 'חיוך אמיתי ומאור פנים משמחים את הלב של כל מי שפוגש אותנו!',
    coins: 15,
  },
  {
    id: 'r-23',
    category: 'חגי ישראל',
    emoji: '🌳',
    question: 'באיזה חג נוהגים לנטוע עצים ולאכול מפירות ארץ ישראל?',
    options: ['ט״ו בשבט', 'ל״ג בעומר', 'שבועות', 'חנוכה'],
    correctIndex: 0,
    explanation: 'ט״ו בשבט הוא ראש השנה לאילנות — חג הטבע, הנטיעות ושבעת המינים!',
    coins: 15,
  },
  {
    id: 'r-24',
    category: 'תנ״ך',
    emoji: '🐳',
    question: 'איזה נביא שהה שלושה ימים במעי הדג הגדול ולאחר מכן הלך להזהיר את אנשי נינווה?',
    options: ['יונה הנביא', 'אליהו הנביא', 'שמואל הנביא', 'ירמיהו הנביא'],
    correctIndex: 0,
    explanation: 'ספר יונה נקרא במנחה של יום הכיפורים ומלמד אותנו על כוחה של התשובה!',
    coins: 15,
  },
];

export const DAILY_RIDDLES_KINDER: DailyRiddle[] = [
  {
    id: 'rk-1',
    category: 'שַׁבָּת שָׁלוֹם',
    emoji: '🕯️',
    question: 'מָה מַדְלִיקִים בְּעֶרֶב שַׁבָּת כְּדֵי לְקַבֵּל אֶת הַשַּׁבָּת בְּאוֹר?',
    audioHe: 'חידת היום לתהילה! מה מדליקים בערב שבת כדי לקבל את השבת באור?',
    options: ['🕯️ נֵרוֹת שַׁבָּת', '☂️ מִטְרִיָּה', '⚽ כַּדּוּר'],
    correctIndex: 0,
    explanation: 'כָּל הַכָּבוֹד! מַדְלִיקִים נֵרוֹת שַׁבָּת וּמְבָרְכִים בְּשִׂמְחָה!',
    coins: 15,
  },
  {
    id: 'rk-2',
    category: 'מִדּוֹת טוֹבוֹת',
    emoji: '🤝',
    question: 'אִם חֲבֵרָה שָׁכְחָה אֶת הַכָּרִיךְ בַּבַּיִת, מָה יָפֶה לַעֲשׂוֹת?',
    audioHe: 'חידת היום לתהילה! אם חברה שכחה את הכריך בבית, מה יפה לעשות?',
    options: ['💛 לְכַבֵּד אוֹתָהּ וְלַחֲלֹק אִתָּהּ', '🙈 לְהַסְתִּיר אֶת הָאֹכֶל', '🏃 לִבְרֹחַ מַהֵר'],
    correctIndex: 0,
    explanation: 'איזה לב טוב! לוותר ולחלוק עם חברה זו מצוות חסד נהדרת!',
    coins: 15,
  },
  {
    id: 'rk-3',
    category: 'פָּרָשַׁת נֹחַ',
    emoji: '🌈',
    question: 'מָה הוֹפִיעַ בַּשָּׁמַיִם אַחֲרֵי שֶׁנִּגְמַר הַגֶּשֶׁם בְּתֵיבַת נֹחַ?',
    audioHe: 'חידת היום! מה הופיע בשמיים אחרי שנגמר הגשם בתיבת נח?',
    options: ['🌈 קֶשֶׁת בֶּעָנָן', '🚲 אוֹפַנַּיִם', '📚 סֵפֶר'],
    correctIndex: 0,
    explanation: 'נכון! קשת צבעונית ויפה הופיעה בשמיים!',
    coins: 15,
  },
  {
    id: 'rk-4',
    category: 'חַגֵּי יִשְׂרָאֵל',
    emoji: '🍯',
    question: 'בְּמָה טוֹבְלִים אֶת הַתַּפּוּחַ בְּרֹאשׁ הַשָּׁנָה לְשָׁנָה מְתוּקָה?',
    audioHe: 'חידת היום! במה טובלים את התפוח בראש השנה לשנה מתוקה?',
    options: ['🍯 בִּדְבַשׁ', '🧂 בְּמֶלַח', '💧 בְּמַיִם'],
    correctIndex: 0,
    explanation: 'תפוח בדבש! שתהיה לנו תמיד שנה טובה ומתוקה!',
    coins: 15,
  },
  {
    id: 'rk-5',
    category: 'שַׁבָּת שָׁלוֹם',
    emoji: '🍞',
    question: 'אֵיזֶה לֶחֶם מְיֻחָד, קָלוּעַ וְטָעִים אוֹכְלִים בְּשַׁבָּת?',
    audioHe: 'חידת היום! איזה לחם מיוחד, קלוע וטעים אוכלים בשבת?',
    options: ['🍞 חַלָּה', '🍦 גְּלִידָה', '🥕 גֶּזֶר'],
    correctIndex: 0,
    explanation: 'חַלָּה טעימה לכבוד שבת קודש!',
    coins: 15,
  },
  {
    id: 'rk-6',
    category: 'כִּבּוּד הוֹרִים',
    emoji: '🏠',
    question: 'אֵיךְ מְקַיְּמִים אֶת מִצְוַת כִּבּוּד אָב וָאֵם בַּבַּיִת?',
    audioHe: 'חידת היום! איך מקיימים את מצוות כיבוד אבא ואמא בבית?',
    options: ['💖 עוֹזְרִים וּמַקְשִׁיבִים בְּשִׂמְחָה', '🧸 מְפַזְּרִים אֶת כָּל הַצַּעֲצוּעִים', '😠 כּוֹעֲסִים'],
    correctIndex: 0,
    explanation: 'כָּל הַכָּבוֹד! לעזור לאבא ולאמא בשמחה זו מצווה גדולה וחשובה!',
    coins: 15,
  },
  {
    id: 'rk-7',
    category: 'חַגֵּי יִשְׂרָאֵל',
    emoji: '🕎',
    question: 'מָה מַדְלִיקִים בְּכָל עֶרֶב בְּחַג הַחֲנֻכָּה?',
    audioHe: 'חידת היום! מה מדליקים בכל ערב בחג החנוכה?',
    options: ['🕎 חֲנֻכִּיָּה', '⏰ שָׁעוֹן', '🎈 בָּלוֹן'],
    correctIndex: 0,
    explanation: 'חֲנֻכִּיָּה מאירה ויפה לשמונה ימי חנוכה!',
    coins: 15,
  },
  {
    id: 'rk-8',
    category: 'חַגֵּי יִשְׂרָאֵל',
    emoji: '🌳',
    question: 'מָה נוֹטְעִים בָּאֲדָמָה בְּחַג ט״וּ בִּשְׁבָט?',
    audioHe: 'חידת היום! מה נוטעים באדמה בחג טו בשבט?',
    options: ['🌳 עֵצִים וּפְרָחִים', '🚗 מְכוֹנִיּוֹת', '👟 נַעֲלַיִם'],
    correctIndex: 0,
    explanation: 'נוטעים עצים ופרחים כדי לקשט את ארץ ישראל!',
    coins: 15,
  },
  {
    id: 'rk-9',
    category: 'מִדּוֹת טוֹבוֹת',
    emoji: '🙏',
    question: 'מָה אוֹמְרִים בַּבֹּקֶר כְּשֶׁקָּמִים מֵהַשֵּׁנָה לְהוֹדוֹת לַה׳?',
    audioHe: 'חידת היום! מה אומרים בבוקר כשקמים מהשינה להודות להשם?',
    options: ['☀️ מוֹדֶה / מוֹדָה אֲנִי', '🌙 לַיְלָה טוֹב', '🎂 יוֹם הֻלֶּדֶת'],
    correctIndex: 0,
    explanation: '״מוֹדָה אֲנִי לְפָנֶיךָ״ — מתחילים כל בוקר בתודה ובשמחה!',
    coins: 15,
  },
  {
    id: 'rk-10',
    category: 'אֶרֶץ יִשְׂרָאֵל',
    emoji: '🕊️',
    question: 'אֵיזוֹ צִפּוֹר חָזְרָה לְתֵיבַת נֹחַ עִם עֲלֵה זַיִת בַּפֶּה?',
    audioHe: 'חידת היום! איזו ציפור חזרה לתיבת נח עם עלה זית בפה?',
    options: ['🕊️ יוֹנָה', '🐟 דָּג', '🐴 סוּס'],
    correctIndex: 0,
    explanation: 'היונה חזרה עם עלה זית — סימן לשלום ושמחה!',
    coins: 15,
  },
];

/**
 * Diverse General Knowledge Riddles tailored for Grade 4 (הודיה) — Science, Nature, Geography,
 * Space, Human Body, Inventions, Logic & Israel (100% harmonious with Jewish-Torani values!)
 */
export const DAILY_RIDDLES_GRADE4_GK: DailyRiddle[] = [
  {
    id: 'gk4-1',
    category: 'מדע וטבע',
    emoji: '🌿',
    question: 'מה הצמחים צריכים מאור השמש, מהמים ומהאוויר כדי לייצר לעצמם מזון ולפלוט חמצן?',
    options: ['תהליך הפוטוסינתזה (הטמעה)', 'התאדות', 'כוח הכבידה', 'מגנטיות'],
    correctIndex: 0,
    explanation: 'בפוטוסינתזה העלים הירוקים הופכים אור שמש, מים ופחמן דו-חמצני למזון ולחמצן שאנחנו נושמים!',
    coins: 15,
  },
  {
    id: 'gk4-2',
    category: 'גיאוגרפיה וארץ ישראל',
    emoji: '🌊',
    question: 'איזה ים בישראל הוא המקום הנמוך ביותר בעולם כולו, ואי אפשר לטבוע בו בגלל המליחות?',
    options: ['ים המלח', 'הכנרת', 'הים התיכון', 'ים סוף'],
    correctIndex: 0,
    explanation: 'ים המלח נמצא יותר מ-430 מטר מתחת לפני הים, והמליחות הגבוהה שלו גורמת לנו לצוף בקלות!',
    coins: 15,
  },
  {
    id: 'gk4-3',
    category: 'חלל ואסטרונומיה',
    emoji: '🌙',
    question: 'מדוע הירח נראה לנו זורח בשמיים בלילה?',
    options: ['הוא מחזיר אלינו את אור השמש', 'יש עליו מדורות ענקיות', 'יש עליו פנסים של לוויינים', 'הוא עשוי מחשמל'],
    correctIndex: 0,
    explanation: 'לירח אין אור משלו — הוא פועל כמו מראה ענקית ומחזיר אלינו את אור השמש!',
    coins: 15,
  },
  {
    id: 'gk4-4',
    category: 'גוף האדם ובריאות',
    emoji: '🫀',
    question: 'איזה איבר בגוף שלנו פועל כמו משאבה שלא נחה אפילו לרגע אחד — גם כשאנחנו ישנים?',
    options: ['הלב', 'הקיבה', 'האוזן', 'האצבע'],
    correctIndex: 0,
    explanation: 'הלב פועם כ-100,000 פעמים ביום ומזרים דם עשיר בחמצן לכל הגוף!',
    coins: 15,
  },
  {
    id: 'gk4-5',
    category: 'עולם החי',
    emoji: '🐝',
    question: 'איך דבורים מספרות לחברותיהן בכוורת איפה נמצא שדה מלא בפרחים עם צוף?',
    options: ['באמצעות "ריקוד" מיוחד בצורת שמינייה', 'הן שרות שיר גבוה', 'הן מציירות על העלים', 'הן מדליקות אור'],
    correctIndex: 0,
    explanation: 'דבורים מבצעות "ריקוד דבורים" מדויק שמצביע על הכיוון והמרחק אל הפרחים!',
    coins: 15,
  },
  {
    id: 'gk4-6',
    category: 'המצאות מדהימות',
    emoji: '💡',
    question: 'איזו המצאה מפורסמת שינתה את העולם ואפשרה לקרוא ספרים בקלות גם בשעות החשכה?',
    options: ['הנורה החשמלית', 'המצפן הימי', 'הטלסקופ', 'האופניים'],
    correctIndex: 0,
    explanation: 'תומס אדיסון וצוותו פיתחו את הנורה החשמלית המעשית שהאירה בתים ורחובות בכל העולם!',
    coins: 15,
  },
  {
    id: 'gk4-7',
    category: 'שפה וחשיבה',
    emoji: '🔤',
    question: 'איזו מילה בעברית נקראת בדיוק אותו דבר מימין לשמאל וגם משמאל לימין (פלינדרום)?',
    options: ['אבא', 'ספר', 'שולחן', 'חלון'],
    correctIndex: 0,
    explanation: 'א-ב-א (וגם א-מ-א, ס-ו-ס, ש-מ-ש) הן מילות פלינדרום שנקראות אותו דבר משני הכיוונים!',
    coins: 15,
  },
  {
    id: 'gk4-8',
    category: 'מזג אוויר וטבע',
    emoji: '🌈',
    question: 'כמה צבעים עיקריים אנחנו רואים בדרך כלל בקשת בענן אחרי הגשם?',
    options: ['7 צבעים', '3 צבעים', '12 צבעים', '2 צבעים'],
    correctIndex: 0,
    explanation: 'שבעת צבעי הקשת: אדום, כתום, צהוב, ירוק, תכלת, כחול וסגול — נוצרים כשאור השמש עובר דרך טיפות הגשם!',
    coins: 15,
  },
  {
    id: 'gk4-9',
    category: 'יבשות ואוקיינוסים',
    emoji: '🌍',
    question: 'איזו יבשת היא היבשת הגדולה ביותר על פני כדור הארץ (שבה נמצאת גם ארץ ישראל)?',
    options: ['אסיה', 'אירופה', 'אוסטרליה', 'אנטארקטיקה'],
    correctIndex: 0,
    explanation: 'אסיה היא היבשת הגדולה והמאוכלסת ביותר בעולם — וישראל נמצאת במערב יבשת אסיה!',
    coins: 15,
  },
  {
    id: 'gk4-10',
    category: 'חשיבה לוגית',
    emoji: '🧠',
    question: 'מה כבד יותר: קילוגרם אחד של נוצות או קילוגרם אחד של ברזל?',
    options: ['שניהם שוקלים בדיוק אותו דבר!', 'הברזל כבד הרבה יותר', 'הנוצות כבדות יותר', 'תלוי במזג האוויר'],
    correctIndex: 0,
    explanation: 'קילוגרם אחד הוא תמיד קילוגרם אחד (1,000 גרם) — רק הנפח של הנוצות גדול יותר!',
    coins: 15,
  },
  {
    id: 'gk4-11',
    category: 'חקלאות והמצאות ישראליות',
    emoji: '💧',
    question: 'איזו המצאה ישראלית חכמה חוסכת המון מים ומשקה כל צמח ישירות בשורש שלו טיפה אחר טיפה?',
    options: ['הטפטפות', 'הממטרה הענקית', 'המחרשה', 'הטרקטור'],
    correctIndex: 0,
    explanation: 'השקיה בטפטוף פותחה בישראל על ידי שמחה בלאס ועוזרת לגדל מזון אפילו במדבר בכל העולם!',
    coins: 15,
  },
  {
    id: 'gk4-12',
    category: 'עולם החי',
    emoji: '🐪',
    question: 'מה מאוחסן בתוך הדבשת של הגמל שעוזר לו לעבור ימים ארוכים במדבר?',
    options: ['שומן שנותן לו אנרגיה', 'דלי ענק של מים קרים', 'חול מהמדבר', 'אוויר חם'],
    correctIndex: 0,
    explanation: 'בניגוד למה שרבים חושבים, הדבשת של הגמל מלאה בשומן שמתפרק לאנרגיה (ואפילו מייצר מים בתהליך)!',
    coins: 15,
  },
  {
    id: 'gk4-13',
    category: 'מדע במטבח',
    emoji: '❄️',
    question: 'באיזו טמפרטורה מים טהורים הופכים לקרח (נקודת הקיפאון)?',
    options: ['0 מעלות צלזיוס', '100 מעלות צלזיוס', '25 מעלות צלזיוס', '50 מעלות צלזיוס'],
    correctIndex: 0,
    explanation: 'ב-0°C מים קופאים לקרח, וב-100°C הם רותחים והופכים לאדים!',
    coins: 15,
  },
  {
    id: 'gk4-14',
    category: 'מוזיקה וצלילים',
    emoji: '🎵',
    question: 'כמה תווים בסיסיים יש בסולם המוזיקלי המוכר (דו, רה, מי...)?',
    options: ['7 תווים', '5 תווים', '10 תווים', '4 תווים'],
    correctIndex: 0,
    explanation: 'שבעת התווים הם: דו, רה, מי, פה, סול, לה, סי!',
    coins: 15,
  },
];

/**
 * Diverse General Knowledge Riddles tailored for Grade 6 (אליאב) — Physics, Space,
 * World Geography, Science, Inventions, Israeli Innovation, Logic & Heritage!
 */
export const DAILY_RIDDLES_GRADE6_GK: DailyRiddle[] = [
  {
    id: 'gk6-1',
    category: 'חלל ואסטרונומיה',
    emoji: '🪐',
    question: 'איזה כוכב לכת במערכת השמש שלנו הוא הגדול ביותר, ויש עליו סופה אדומה ענקית?',
    options: ['צדק (Jupiter)', 'שבתאי (Saturn)', 'מאדים (Mars)', 'נוגה (Venus)'],
    correctIndex: 0,
    explanation: 'צדק הוא ענק הגזים הגדול במערכת השמש — יותר מ-1,300 כדורי ארץ היו יכולים להיכנס לתוכו!',
    coins: 15,
  },
  {
    id: 'gk6-2',
    category: 'פיזיקה ומדע',
    emoji: '⚡',
    question: 'מדוע בזמן סופת ברקים אנחנו תמיד רואים קודם את הברק, ורק אחר כך שומעים את הרעם?',
    options: ['מהירות האור מהירה פי כמעט מיליון ממהירות הקול', 'הברק קורה לפני הרעם', 'העננים חוסמים את האור', 'הקול מגיע מהאדמה'],
    correctIndex: 0,
    explanation: 'האור נע בכ-300,000 ק״מ בשנייה, בעוד הקול נע רק ב-340 מטר בשנייה — לכן כל 3 שניות הפרש הן כקילומטר מרחק!',
    coins: 15,
  },
  {
    id: 'gk6-3',
    category: 'גיאוגרפיה עולמית',
    emoji: '🗺️',
    question: 'איזה נהר הוא הארוך ביותר באפריקה (ומוזכר גם בסיפור יציאת מצרים)?',
    options: ['נהר הנילוס (היאור)', 'נהר האמזונס', 'נהר הירדן', 'נהר התמזה'],
    correctIndex: 0,
    explanation: 'נהר הנילוס באורך של כ-6,650 ק״מ חוצה 11 מדינות באפריקה ונשפך אל הים התיכון במצרים!',
    coins: 15,
  },
  {
    id: 'gk6-4',
    category: 'טכנולוגיה והמצאות ישראליות',
    emoji: '💾',
    question: 'איזה התקן אחסון קטן ונייד שמיליארדי אנשים בעולם השתמשו בו (Disk-On-Key) הומצא בישראל?',
    options: ['הדיסק און קי (USB Flash Drive)', 'הטלפון הקווי', 'מנוע הקיטור', 'הדפוס הראשון'],
    correctIndex: 0,
    explanation: 'חברת M-Systems הישראלית (בהובלת דב מורן) המציאה את ה-DiskOnKey ושינתה את הדרך שבה שומרים קבצים!',
    coins: 15,
  },
  {
    id: 'gk6-5',
    category: 'כימיה וחומרים',
    emoji: '💧',
    question: 'מה מייצגת הנוסחה הכימית המפורסמת H₂O?',
    options: ['מולקולת מים (2 אטומי מימן ואטום חמצן)', 'אוויר קר', 'מלח שולחן', 'זהב טהור'],
    correctIndex: 0,
    explanation: 'כל מולקולת מים בנויה מ-2 אטומי מימן (H) ואטום חמצן אחד (O) — ומכאן השם H₂O!',
    coins: 15,
  },
  {
    id: 'gk6-6',
    category: 'גוף האדם ומדע',
    emoji: '🧠',
    question: 'איזה חלק בגוף האדם אחראי על זיכרון, חשיבה, תנועה ופענוח כל החושים, למרות שמשקלו רק כ-2% ממשקל הגוף?',
    options: ['המוח', 'הריאות', 'הכבד', 'העצמות'],
    correctIndex: 0,
    explanation: 'המוח מכיל כ-86 מיליארד תאי עצב וצורך כ-20% מהאנרגיה והחמצן של הגוף כולו!',
    coins: 15,
  },
  {
    id: 'gk6-7',
    category: 'היסטוריה ומדע',
    emoji: '🧭',
    question: 'מה גורם למחט של מצפן להצביע תמיד לכיוון צפון?',
    options: ['השדה המגנטי של כדור הארץ', 'כיוון הרוח בים', 'אור השמש בצהריים', 'גלי האוקיינוס'],
    correctIndex: 0,
    explanation: 'כדור הארץ פועל כמו מגנט ענקי בעל קוטב צפוני ודרומי, שמכוון את המחט המגנטית של המצפן!',
    coins: 15,
  },
  {
    id: 'gk6-8',
    category: 'חשיבה לוגית ומתמטיקה',
    emoji: '🧩',
    question: 'בחדר יש 3 קופסאות. בתוך כל קופסה יש 2 קופסאות קטנות יותר, ובתוך כל קופסה קטנה יש 3 גולות. כמה גולות יש בסך הכל?',
    options: ['18 גולות', '8 גולות', '12 גולות', '24 גולות'],
    correctIndex: 0,
    explanation: '3 קופסאות × 2 קופסאות קטנות = 6 קופסאות קטנות; 6 × 3 גולות = 18 גולות!',
    coins: 15,
  },
  {
    id: 'gk6-9',
    category: 'אקלים וגיאוגרפיה',
    emoji: '🏔️',
    question: 'מהו ההר הגבוה ביותר במדינת ישראל (מגיע לגובה של מעל 2,200 מטרים בשטח ישראל)?',
    options: ['הר החרמון', 'הר תבור', 'הר הכרמל', 'הר ארבל'],
    correctIndex: 0,
    explanation: 'הר החרמון הוא "העיניים של המדינה" והפסגה הגבוהה בישראל — ושלגיו ממלאים את מעיינות הירדן והכנרת!',
    coins: 15,
  },
  {
    id: 'gk6-10',
    category: 'חלל ואסטרונומיה',
    emoji: '🌍',
    question: 'כמה זמן בערך לוקח לכדור הארץ להשלים סיבוב אחד מלא סביב עצמו (היוצר יום ולילה)?',
    options: ['24 שעות (יממה אחת)', '365 ימים (שנה)', '30 ימים (חודש)', '12 שעות'],
    correctIndex: 0,
    explanation: 'סיבוב כדור הארץ סביב צירו נמשך 24 שעות (יום ולילה), ואילו הקפת השמש נמשכת 365 ימים (שנה)!',
    coins: 15,
  },
  {
    id: 'gk6-11',
    category: 'ביולוגיה וטבע',
    emoji: '🐋',
    question: 'איזה בעל חיים הוא הגדול ביותר שחי אי פעם על פני כדור הארץ (יונק ימי)?',
    options: ['הלווייתן הכחול', 'הפיל האפריקני', 'הג׳ירפה', 'הכריש הלבן'],
    correctIndex: 0,
    explanation: 'הלווייתן הכחול יכול להגיע לאורך של 30 מטרים — הוא יונק שנושם אוויר וגדול יותר מכל חיה יבשתית!',
    coins: 15,
  },
  {
    id: 'gk6-12',
    category: 'שפה ותרבות',
    emoji: '📚',
    question: 'מי היה האיש שהוביל את החייאת השפה העברית המדוברת בארץ ישראל וחידש מילים כמו "גלידה", "מילון" ו"אופניים"?',
    options: ['אליעזר בן-יהודה', 'בנימין זאב הרצל', 'חיים נחמן ביאליק', 'דוד בן-גוריון'],
    correctIndex: 0,
    explanation: 'אליעזר בן-יהודה חיבר את המילון העברי הגדול והחזיר את העברית להיות שפת הדיבור היומיומית בארץ!',
    coins: 15,
  },
  {
    id: 'gk6-13',
    category: 'מדע וטבע',
    emoji: '🌊',
    question: 'איזה גז מהווה את החלק הגדול ביותר (כ-78%) באוויר שאנחנו נושמים סביבנו?',
    options: ['חנקן', 'חמצן', 'פחמן דו-חמצני', 'הליום'],
    correctIndex: 0,
    explanation: 'האוויר מורכב מכ-78% חנקן וכ-21% חמצן — והשילוב המדויק הזה מאפשר חיים בטוחים על פני הארץ!',
    coins: 15,
  },
  {
    id: 'gk6-14',
    category: 'לוגיקה וחידות',
    emoji: '⏱️',
    question: 'לכמה חודשים בשנה הלועזית יש 28 ימים?',
    options: ['לכל 12 החודשים!', 'רק לפברואר', 'ל-6 חודשים', 'ל-4 חודשים'],
    correctIndex: 0,
    explanation: 'טריק לוגי קלאסי: לפברואר יש בדיוק 28 (או 29), אבל לכל 12 החודשים יש לפחות 28 ימים!',
    coins: 15,
  },
];

function shuffleRiddleOptions(riddle: DailyRiddle, dayNum: number): DailyRiddle {
  const n = riddle.options.length;
  if (n <= 1) return riddle;
  // Deterministic hash from riddle.id + dayNum so option order stays consistent all day yet varies across riddles!
  let seed = dayNum * 31 + 17;
  for (let i = 0; i < riddle.id.length; i++) {
    seed = (seed * 37 + riddle.id.charCodeAt(i)) >>> 0;
  }
  const indices = riddle.options.map((_, idx) => idx);
  for (let i = n - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  const shuffledOptions = indices.map((origIdx) => riddle.options[origIdx]);
  const newCorrectIndex = indices.indexOf(riddle.correctIndex);
  return {
    ...riddle,
    options: shuffledOptions,
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
  };
}

/**
 * Rotates daily across General Knowledge (Science, Space, Geography, Inventions, Body, Logic)
 * interleaved harmoniously with ALL 24 Jewish Heritage & Values riddles, calibrated to each child's age!
 */
export function getTodaysRiddle(isKindergarten: boolean, childGrade = 4): DailyRiddle {
  const dayNum = getLocalDayNumber();
  if (isKindergarten) {
    const raw = DAILY_RIDDLES_KINDER[dayNum % DAILY_RIDDLES_KINDER.length];
    return shuffleRiddleOptions(raw, dayNum);
  }
  const gkPool = childGrade >= 6 ? DAILY_RIDDLES_GRADE6_GK : DAILY_RIDDLES_GRADE4_GK;
  // Full 96-day cycle: 3 general-knowledge days + 1 heritage/values day covering 100% of both pools!
  const combined: DailyRiddle[] = [];
  let gkIdx = 0;
  for (let h = 0; h < DAILY_RIDDLES_OLDER.length; h++) {
    combined.push(gkPool[gkIdx++ % gkPool.length]);
    combined.push(gkPool[gkIdx++ % gkPool.length]);
    combined.push(gkPool[gkIdx++ % gkPool.length]);
    combined.push(DAILY_RIDDLES_OLDER[h]);
  }
  // Offset Eliav & Hodaya slightly so they don't always get identical category on the same day
  const offset = childGrade >= 6 ? 0 : 1;
  const chosen = combined[(dayNum + offset) % combined.length];
  return shuffleRiddleOptions(chosen, dayNum);
}

