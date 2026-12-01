import type { PetCompanion, ThemeId, WorldEffectId, WorldSceneId } from '../types';

export interface ShopTheme {
  id: ThemeId;
  name: string;
  desc: string;
  price: number;
  previewColors: [string, string, string];
}

export interface ShopAvatar {
  id: string;
  name: string;
  title?: string;
  category: 'portrait' | 'heroes' | 'animal' | 'nature' | 'space';
  price: number;
  imageSrc?: string;
}

export interface ShopFrame {
  id: string;
  name: string;
  price: number;
  borderStyle: string;
}

export interface WorldItem {
  id: string;
  name: string;
  category: 'heroes' | 'nature' | 'space' | 'israel';
  price: number;
  emoji: string;
  imageSrc?: string;
  defaultX: number;
  defaultY: number;
  speechLines: string[];
}

export type AgeTier = 'senior' | 'middle' | 'kinder';

export interface WorldSceneDef {
  id: WorldSceneId;
  name: string;
  subtitle: string;
  emoji: string;
  imageSrc: string;
  price: number;
}

export interface BaseStationDef {
  id: string;
  tier: AgeTier;
  name: string;
  icon: string;
  x: number;
  y: number;
  desc: string;
  perk: string;
  levelNames: [string, string, string];
  costs: [number, number, number];
  powerPerLevel: [number, number, number];
}

export interface WorldEffectDef {
  id: WorldEffectId;
  name: string;
  emoji: string;
  price: number;
}

export interface PetDef {
  id: PetCompanion['petId'];
  name: string;
  defaultNick: string;
  stages: { minXp: number; label: string; emoji: string }[];
  cheers: string[];
}

export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export const SHOP_THEMES: ShopTheme[] = [
  {
    id: 'space-explorer',
    name: 'חוקר החלל והתגליות',
    desc: 'כחול-ספיר נקי עם נגיעות זהב — רגוע ובוגר',
    price: 0,
    previewColors: ['#145B82', '#1E8A7A', '#E0921B'],
  },
  {
    id: 'botanical-nature',
    name: 'גן הטבע והשלווה',
    desc: 'ירוק-מרווה, שמנת חמימה ואפרסק עדין',
    price: 0,
    previewColors: ['#2D7D5F', '#D96B43', '#D49A2A'],
  },
  {
    id: 'sunshine-garden',
    name: 'גן השמש והקשת',
    desc: 'שמנת חמימה, תות-קורל, שמש זהובה ומנטה שמחה',
    price: 0,
    previewColors: ['#D95F4C', '#E09B18', '#2F9B82'],
  },
  {
    id: 'jerusalem-gold',
    name: 'ירושלים של זהב',
    desc: 'אבן ירושלמית חמימה, כחול מלכותי וזהב',
    price: 90,
    previewColors: ['#1F558A', '#C7891C', '#F6EFE0'],
  },
  {
    id: 'ocean-breeze',
    name: 'בריזת הים התיכון',
    desc: 'טורקיז צלול, תכלת רגוע וחול זהוב',
    price: 110,
    previewColors: ['#0E7A8E', '#E28730', '#E8F5F7'],
  },
  {
    id: 'desert-sunset',
    name: 'שקיעה בנגב ובעין גדי',
    desc: 'חמרה חמימה, זית רענן וכתום מדברי',
    price: 140,
    previewColors: ['#B8522E', '#4E7A4B', '#D68E23'],
  },
  {
    id: 'starry-calm',
    name: 'לילה כוכבי רגוע',
    desc: 'כחול לילה עמוק ונעים לעיניים עם כוכבי זהב',
    price: 180,
    previewColors: ['#132234', '#3FA6BE', '#F0B642'],
  },
];

export const SHOP_AVATARS: ShopAvatar[] = [
  // Personal portraits (free)
  { id: 'portrait-eliav', name: 'חוקר הכוכבים (אליאב)', category: 'portrait', price: 0, imageSrc: './assets/avatar-eliav.jpg' },
  { id: 'portrait-hodaya', name: 'חוקרת הטבע (הודיה)', category: 'portrait', price: 0, imageSrc: './assets/avatar-hodaya.jpg' },
  { id: 'portrait-tehila', name: 'חוקרת האותיות (תהילה)', category: 'portrait', price: 0, imageSrc: './assets/avatar-tehila.jpg' },

  // Original Illustrated Heroes in the spirit of "חבורת שליחי המצוות / תרי״ג" (aspirational prices 180-600!)
  {
    id: 'hero-shabbat',
    name: 'אביר השבת',
    title: 'שליח אור ושמחת שבת',
    category: 'heroes',
    price: 180,
    imageSrc: './assets/hero-shabbat.jpg',
  },
  {
    id: 'hero-chessed',
    name: 'שומרת החסד',
    title: 'שליחת הלב הטוב והנתינה',
    category: 'heroes',
    price: 180,
    imageSrc: './assets/hero-chessed.jpg',
  },
  {
    id: 'hero-detective',
    name: 'בלש הפרשה',
    title: 'מפצח חידות התורה והחכמה',
    category: 'heroes',
    price: 260,
    imageSrc: './assets/hero-detective.jpg',
  },
  {
    id: 'hero-inventor',
    name: 'ממציאת החכמה',
    title: 'בונה המצאות וגאומטריה',
    category: 'heroes',
    price: 260,
    imageSrc: './assets/hero-inventor.jpg',
  },
  {
    id: 'hero-navigator',
    name: 'נווט ארץ ישראל',
    title: 'מגלה שבילי הארץ והטבע',
    category: 'heroes',
    price: 420,
    imageSrc: './assets/hero-navigator.jpg',
  },
  {
    id: 'hero-captain',
    name: 'קפטן תרי״ג — שומר האור',
    title: 'דרגת אגדה! מפקד חבורת האור',
    category: 'heroes',
    price: 600,
    imageSrc: './assets/hero-captain.jpg',
  },

  // Animals, Nature & Rare Space Avatars (starter + tiered)
  { id: 'owl', name: 'ינשוף חכם', category: 'animal', price: 0 },
  { id: 'lion', name: 'גור אריות אמיץ', category: 'animal', price: 0 },
  { id: 'deer', name: 'צבי ארץ-ישראלי', category: 'animal', price: 0 },
  { id: 'rocket', name: 'חללית גילוי', category: 'space', price: 0 },
  { id: 'butterfly', name: 'פרפר אביבי', category: 'nature', price: 0 },
  { id: 'dolphin', name: 'דולפין סקרן', category: 'animal', price: 65 },
  { id: 'eagle', name: 'נשר הגולן', category: 'animal', price: 85 },
  { id: 'compass', name: 'מצפן הזהב', category: 'space', price: 90 },
  { id: 'olive-dove', name: 'יונת השלום ועלה זית', category: 'nature', price: 110 },
  { id: 'planet', name: 'כוכב שבתאי', category: 'space', price: 130 },
  { id: 'fox', name: 'שועל המדבר', category: 'animal', price: 120 },
  { id: 'lantern', name: 'פנס אור לדעת', category: 'nature', price: 150 },
  { id: 'phoenix-gold', name: 'עוף החול הזהוב (נדיר!)', category: 'nature', price: 220 },
  { id: 'astro-whale', name: 'לווייתן הכוכבים (נדיר!)', category: 'space', price: 280 },
  { id: 'jerusalem-crown', name: 'כתר ירושלים של זהב (אגדי!)', category: 'space', price: 380 },
];

export const SHOP_FRAMES: ShopFrame[] = [
  { id: 'frame-classic', name: 'מסגרת קלאסית', price: 0, borderStyle: '3px solid var(--primary)' },
  { id: 'frame-gold', name: 'עיטור זהב ירושלמי', price: 80, borderStyle: '4px solid #E0A31C' },
  { id: 'frame-emerald', name: 'עלי זית רעננים', price: 100, borderStyle: '4px solid #2E9E6E' },
  { id: 'frame-starlight', name: 'הילת כוכבים', price: 140, borderStyle: '4px double #3FA6BE' },
  { id: 'frame-rainbow', name: 'מסגרת קשת שמחה', price: 180, borderStyle: '4px solid #D95F4C' },
  { id: 'frame-taryag', name: 'הילת שליחי המצוות', price: 260, borderStyle: '5px double #C88A14' },
  { id: 'frame-royal', name: 'כתר אלופי הדעת (אגדי)', price: 380, borderStyle: '5px ridge #D4AF37' },
];

export const WORLD_SCENES: WorldSceneDef[] = [
  {
    id: 'space-station',
    name: 'מפקדת האור והחלל',
    subtitle: 'מרכז פיקוד חללי הצופה לגלקסיה ולירושלים',
    emoji: '🚀',
    imageSrc: './assets/world-space-hq.jpg',
    price: 0,
  },
  {
    id: 'jerusalem-night',
    name: 'מצודת ירושלים הלילית',
    subtitle: 'מבצר אבן מוזהב תחת גשם כוכבים ומדורת גיבורים',
    emoji: '🏰',
    imageSrc: './assets/world-jerusalem-citadel.jpg',
    price: 110,
  },
  {
    id: 'kinneret-sunset',
    name: 'שמורת בית העץ והמפל',
    subtitle: 'בית עץ עם טלסקופ, מפל טורקיז ושקדיות פורחות',
    emoji: '🌿',
    imageSrc: './assets/world-nature-sanctuary.jpg',
    price: 90,
  },
  {
    id: 'israel-day',
    name: 'גן הקשת הקסום',
    subtitle: 'אחו פרחים שמח עם קשת בשמיים ובית פיות',
    emoji: '🌈',
    imageSrc: './assets/world-kinder-meadow.jpg',
    price: 0,
  },
];

export const BASE_STATIONS: BaseStationDef[] = [
  // SENIOR (Grade 5–7 — Eliav's Hero Command HQ)
  {
    id: 'hq-radar',
    tier: 'senior',
    name: 'מכ״ם הגלקסיה',
    icon: '📡',
    x: 18,
    y: 44,
    desc: 'סורק כוכבי אנרגיה ופותח אתגרי ניקוד כפול',
    perk: '+25% סיכוי לכוכבי זהב במשימת הבסיס',
    levelNames: ['מכ״ם בסיסי', 'מכ״ם קוונטי', 'מכ״ם אגדי של האור'],
    costs: [55, 130, 240],
    powerPerLevel: [35, 80, 150],
  },
  {
    id: 'hq-shield',
    tier: 'senior',
    name: 'מחולל מגן האור',
    icon: '🛡️',
    x: 82,
    y: 46,
    desc: 'מגן אנרגיה זהוב שמאריך את זמן משימת ההגנה',
    perk: '+3 שניות לכל רמה במשחק ההגנה!',
    levelNames: ['שדה מגן 1', 'מגן פלזמה זהוב', 'כיפת תרי״ג בלתי חדירה'],
    costs: [65, 150, 260],
    powerPerLevel: [40, 90, 170],
  },
  {
    id: 'hq-vault',
    tier: 'senior',
    name: 'כספת אוצר החכמה',
    icon: '📜',
    x: 50,
    y: 40,
    desc: 'מגילת ההישגים והכוח של המפקדה',
    perk: 'מגדיל עוצמת בסיס ומקפיץ דרגת מפקד!',
    levelNames: ['ארון המגילות', 'היכל החכמה', 'כספת הזהב של ירושלים'],
    costs: [80, 170, 300],
    powerPerLevel: [50, 110, 210],
  },
  {
    id: 'hq-launcher',
    tier: 'senior',
    name: 'כן שיגור שביטים',
    icon: '🚀',
    x: 24,
    y: 74,
    desc: 'משגר גשושיות אור לחקר הכוכבים',
    perk: 'בונוס נקודות בכל פגיעה בקומבו!',
    levelNames: ['כן שיגור α', 'מאיץ שביטים', 'ספינת הדגל של אור לדעת'],
    costs: [90, 190, 340],
    powerPerLevel: [55, 125, 240],
  },

  // MIDDLE (Grade 2–4 — Hodaya's Enchanted Nature Sanctuary)
  {
    id: 'sanct-observatory',
    tier: 'middle',
    name: 'מצפה הכוכבים בעץ',
    icon: '🔭',
    x: 24,
    y: 38,
    desc: 'מרפסת עץ קסומה לצפייה בכוכבים ובציפורים',
    perk: '+3 שניות נוספות במשחק הגחליליות!',
    levelNames: ['מרפסת תצפית', 'מצפה הפנסים', 'מגדל הכוכבים הקסום'],
    costs: [55, 125, 220],
    powerPerLevel: [35, 80, 150],
  },
  {
    id: 'sanct-greenhouse',
    tier: 'middle',
    name: 'חממת הפרחים הנדירים',
    icon: '🌸',
    x: 78,
    y: 66,
    desc: 'מטפחת שקדיות, כלניות ופרחי אור זוהרים',
    perk: 'מוסיף פרחים נדירים שווים ×2 במשחק!',
    levelNames: ['ערוגת אביב', 'גן השקדיות', 'חממת הפלאות הזוהרת'],
    costs: [60, 135, 240],
    powerPerLevel: [40, 85, 165],
  },
  {
    id: 'sanct-studio',
    tier: 'middle',
    name: 'סטודיו היצירה והאור',
    icon: '🎨',
    x: 48,
    y: 54,
    desc: 'פינת אומנות, סיפורים ופנסי נייר זוהרים',
    perk: 'מגדיל את עוצמת השמורה והדרגה!',
    levelNames: ['שולחן צבעים', 'סדנת האומנית', 'היכל היצירה הזהוב'],
    costs: [75, 160, 270],
    powerPerLevel: [45, 100, 190],
  },
  {
    id: 'sanct-harp',
    tier: 'middle',
    name: 'במת הנבל והמפל',
    icon: '🎵',
    x: 76,
    y: 38,
    desc: 'מוזיקה נעימה שמזמינה פרפרים וגחליליות',
    perk: 'מכפיל את ניקוד הקומבו בשמורה!',
    levelNames: ['פעמוני רוח', 'נבל המפל', 'תזמורת האור המלאה'],
    costs: [85, 175, 310],
    powerPerLevel: [55, 115, 220],
  },

  // KINDER (Kindergarten — Tehila's Magic Rainbow Meadow)
  {
    id: 'kinder-rainbow-arch',
    tier: 'kinder',
    name: 'קֶשֶׁת הַפְּרָחִים',
    icon: '🌈',
    x: 50,
    y: 28,
    desc: 'קֶשֶׁת צִבְעוֹנִית עִם בּוּעוֹת שְׂמֵחוֹת',
    perk: 'עוֹד בּוּעוֹת קֶסֶם בַּמִּשְׂחָק!',
    levelNames: ['קֶשֶׁת קְטַנָּה', 'קֶשֶׁת מְנַצְנֶצֶת', 'קֶשֶׁת הַפְּלָאוֹת!'],
    costs: [40, 90, 160],
    powerPerLevel: [30, 70, 130],
  },
  {
    id: 'kinder-cottage',
    tier: 'kinder',
    name: 'בֵּית הַפֵּיוֹת',
    icon: '🏡',
    x: 78,
    y: 54,
    desc: 'בַּיִת חָמוּד עִם פְּרָחִים עַל הַגַּג',
    perk: 'פַּרְפָּרִים חֲדָשִׁים מַגִּיעִים לַגָּן!',
    levelNames: ['בֵּית פְּרָחִים', 'בֵּית הַפַּרְפָּרִים', 'אַרְמוֹן הַגָּן הַקָּסוּם!'],
    costs: [50, 110, 190],
    powerPerLevel: [35, 80, 150],
  },
  {
    id: 'kinder-carousel',
    tier: 'kinder',
    name: 'גַּן הַבּוּעוֹת',
    icon: '🫧',
    x: 24,
    y: 62,
    desc: 'מְעַיַּן בּוּעוֹת סַבּוֹן צִבְעוֹנִיּוֹת',
    perk: 'כּוֹכְבֵי זָהָב מְרַקְּדִים בַּגָּן!',
    levelNames: ['בּוּעוֹת שְׂמֵחוֹת', 'מַזְרֵקַת בּוּעוֹת', 'מְסִבַּת הַקֶּשֶׁת!'],
    costs: [45, 100, 180],
    powerPerLevel: [35, 75, 145],
  },
];

export function getChildAgeTier(child: { id: string; grade: number }): AgeTier {
  if (child.id === 'tehila' || child.grade === 0) return 'kinder';
  if (child.grade >= 5 || child.id === 'eliav') return 'senior';
  return 'middle';
}

export function getWorldRank(power: number, tier: AgeTier): { title: string; badge: string; nextAt: number | null } {
  const ranks =
    tier === 'senior'
      ? [
          { min: 0, title: 'סייר כוכבים', badge: '🛰️' },
          { min: 140, title: 'מפקד סיור', badge: '🧭' },
          { min: 320, title: 'אביר האור', badge: '🛡️' },
          { min: 560, title: 'מפקד שליחי המצוות', badge: '⚡' },
          { min: 850, title: 'קפטן תרי״ג אגדי!', badge: '👑' },
        ]
      : tier === 'middle'
        ? [
            { min: 0, title: 'חוקרת אביב', badge: '🌱' },
            { min: 140, title: 'שומרת הפרחים', badge: '🌸' },
            { min: 320, title: 'אומנית השמורה', badge: '🎨' },
            { min: 560, title: 'כוכבת החכמה', badge: '✨' },
            { min: 850, title: 'מלכת הגן הקסום!', badge: '👑' },
          ]
        : [
            { min: 0, title: 'חֲבֵרַת הַפַּרְפָּר', badge: '🦋' },
            { min: 100, title: 'כּוֹכֶבֶת הַגָּן', badge: '⭐' },
            { min: 250, title: 'נְסִיכַת הַקֶּשֶׁת', badge: '🌈' },
            { min: 450, title: 'מַלְכַּת הַפְּרָחִים!', badge: '👑' },
          ];

  let idx = 0;
  for (let i = 0; i < ranks.length; i++) {
    if (power >= ranks[i].min) idx = i;
  }
  return {
    title: ranks[idx].title,
    badge: ranks[idx].badge,
    nextAt: ranks[idx + 1] ? ranks[idx + 1].min : null,
  };
}

export const WORLD_EFFECTS: WorldEffectDef[] = [
  { id: 'none', name: 'רגוע וצלול', emoji: '🍃', price: 0 },
  { id: 'rainbow', name: 'קשת צבעונית', emoji: '🌈', price: 75 },
  { id: 'stars', name: 'כוכבים נופלים', emoji: '✨', price: 110 },
  { id: 'snow', name: 'שלג בירושלים!', emoji: '❄️', price: 150 },
  { id: 'fireworks', name: 'זיקוקי חגיגה!', emoji: '🎆', price: 210 },
];

export const PET_CATALOG: PetDef[] = [
  {
    id: 'lion-cub',
    name: 'גור אריות ירושלמי',
    defaultNick: 'אריאל הגור',
    stages: [
      { minXp: 0, label: 'ביצה מוזהבת', emoji: '🥚' },
      { minXp: 40, label: 'גור קטן וסקרן', emoji: '🐱' },
      { minXp: 120, label: 'אריה צעיר ואמיץ', emoji: '🦁' },
      { minXp: 260, label: 'אריה יהודה האגדי!', emoji: '👑🦁' },
    ],
    cheers: [
      'שאגה של גאווה! כל הכבוד על ההתמדה! 🦁',
      'אני מתחזק בכל פעם שאת/ה מתרגל/ת!',
      'בואו נכבוש עוד כוכבים ביחד היום! ⭐',
    ],
  },
  {
    id: 'wise-owl',
    name: 'ינשוף החכמה',
    defaultNick: 'חכמון',
    stages: [
      { minXp: 0, label: 'ביצה כחולה', emoji: '🥚' },
      { minXp: 40, label: 'גוזל חוקר', emoji: '🐣' },
      { minXp: 120, label: 'ינשוף הספרים', emoji: '🦉' },
      { minXp: 260, label: 'ינשוף האור האגדי!', emoji: '✨🦉' },
    ],
    cheers: [
      'הו-הו! איזה מוח חד ומבריק יש לך! 🦉',
      'ידעת שינשוף יכול לסובב את הראש כמעט בסיבוב שלם?',
      'עוד שאלה אחת ואנחנו מתפתחים לשלב הבא!',
    ],
  },
  {
    id: 'israel-deer',
    name: 'צבי ארץ-ישראל',
    defaultNick: 'צְבִי הַגָּן',
    stages: [
      { minXp: 0, label: 'עופר ישנוני', emoji: '🌿' },
      { minXp: 40, label: 'עופר קופצני', emoji: '🦌' },
      { minXp: 120, label: 'צבי מהיר וגאה', emoji: '🦌✨' },
      { minXp: 260, label: 'צבי ארץ הצבי האגדי!', emoji: '👑🦌' },
    ],
    cheers: [
      'קפיצה שמחה! איזה כיף לרוץ איתך בעולם שלנו! 🦌',
      '״הֱוֵי קַל כַּנֶּשֶׁר וְרָץ כַּצְּבִי״!',
      'תודה שטיפלת בי! את/ה חבר/ה מדהימ/ה! 💚',
    ],
  },
  {
    id: 'golden-butterfly',
    name: 'פרפר הזהב',
    defaultNick: 'פַּרְפָּרוֹן',
    stages: [
      { minXp: 0, label: 'זחל קטן וחמוד', emoji: '🐛' },
      { minXp: 40, label: 'גולם קסום', emoji: '✨' },
      { minXp: 120, label: 'פרפר צבעוני', emoji: '🦋' },
      { minXp: 260, label: 'פרפר הקשת האגדי!', emoji: '🌈🦋' },
    ],
    cheers: [
      'פִּרְפּוּר שָׂמֵחַ! אֵיזֶה כֵּיף שֶׁבָּאתָ לְשַׂחֵק אִתִּי! 🦋',
      'כָּל אוֹת וְתַרְגִּיל צוֹבְעִים לִי אֶת הַכְּנָפַיִם!',
      'אַתְּ אַלּוּפָה אֲמִתִּית! 🌟',
    ],
  },
];

export function getPetStage(pet: PetCompanion) {
  const def = PET_CATALOG.find((p) => p.id === pet.petId) || PET_CATALOG[0];
  let stageIdx = 0;
  for (let i = 0; i < def.stages.length; i++) {
    if (pet.xp >= def.stages[i].minXp) stageIdx = i;
  }
  const current = def.stages[stageIdx];
  const next = def.stages[stageIdx + 1] || null;
  return { def, stageIdx, current, next };
}

export const WORLD_ITEMS: WorldItem[] = [
  {
    id: 'world-olive',
    name: 'עץ זית עתיק',
    category: 'israel',
    price: 0,
    emoji: '🫒',
    defaultX: 18,
    defaultY: 66,
    speechLines: [
      'עץ זית יכול לחיות אלפי שנים בארץ ישראל! 🫒',
      'שמן זית זך האיר את המנורה בבית המקדש!',
    ],
  },
  {
    id: 'world-telescope',
    name: 'טלסקופ כוכבים',
    category: 'space',
    price: 0,
    emoji: '🔭',
    defaultX: 74,
    defaultY: 64,
    speechLines: [
      'הציצו למעלה! בשביל החלב יש מעל 100 מיליארד כוכבים! ✨',
      '״מָה רַבּוּ מַעֲשֶׂיךָ ה׳!״ — איזה יקום מופלא!',
    ],
  },
  {
    id: 'world-flowers',
    name: 'ערוגת כלניות ופרחים',
    category: 'nature',
    price: 0,
    emoji: '🌺',
    defaultX: 66,
    defaultY: 74,
    speechLines: [
      'הכלנית היא הפרח הלאומי של ארץ ישראל! 🌺',
      'איזה ריח נהדר של אביב בגינה שלך!',
    ],
  },
  // Placeable interactive Hero characters in the world!
  {
    id: 'world-hero-shabbat',
    name: 'אביר השבת בעולם',
    category: 'heroes',
    price: 160,
    emoji: '🕯️',
    imageSrc: './assets/hero-shabbat.jpg',
    defaultX: 32,
    defaultY: 62,
    speechLines: [
      'שבת שלום ומבורך! העששית שלי מאירה את כל העולם שלך! ✨',
      'מוכן/ה למשימת מצווה חדשה היום? 💪',
    ],
  },
  {
    id: 'world-hero-chessed',
    name: 'שומרת החסד בעולם',
    category: 'heroes',
    price: 160,
    emoji: '💛',
    imageSrc: './assets/hero-chessed.jpg',
    defaultX: 54,
    defaultY: 64,
    speechLines: [
      'סל של לבבות טובים! כל עזרה קטנה בבית היא מצווה ענקית! 💛',
      'איזה כיף שהזמנת אותי לגן שלך! 🌸',
    ],
  },
  {
    id: 'world-hero-detective',
    name: 'בלש הפרשה בעולם',
    category: 'heroes',
    price: 220,
    emoji: '🔍',
    imageSrc: './assets/hero-detective.jpg',
    defaultX: 25,
    defaultY: 56,
    speechLines: [
      'מצאתי רמז חדש במגילה! האם פתרת כבר את חידת היום? 🔍',
      'זכוכית המגדלת שלי מגלה שהתקדמת המון השבוע! 📜',
    ],
  },
  {
    id: 'world-hero-inventor',
    name: 'ממציאת החכמה בעולם',
    category: 'heroes',
    price: 260,
    emoji: '⚙️',
    imageSrc: './assets/hero-inventor.jpg',
    defaultX: 68,
    defaultY: 58,
    speechLines: [
      'המצאתי מצפן גאומטרי חדש לבסיס! בואי/בוא נבדוק אותו! ⚙️',
      'כל תרגיל חשבון הוא המצאה קטנה של המוח! 💡',
    ],
  },
  {
    id: 'world-hero-navigator',
    name: 'נווט ארץ ישראל בעולם',
    category: 'heroes',
    price: 340,
    emoji: '🧭',
    imageSrc: './assets/hero-navigator.jpg',
    defaultX: 38,
    defaultY: 66,
    speechLines: [
      'המפה פתוחה — מאילת ועד החרמון, יוצאים למשימה! 🧭',
      'בואו נחקור שבילי ארץ ישראל ונאסוף עוד כוכבים! 🏔️',
    ],
  },
  {
    id: 'world-hero-captain',
    name: 'קפטן תרי״ג בעולם!',
    category: 'heroes',
    price: 450,
    emoji: '⭐',
    imageSrc: './assets/hero-captain.jpg',
    defaultX: 50,
    defaultY: 46,
    speechLines: [
      'הצדעה לאלוף/ת אור לדעת! הגעת לדרגה הגבוהה ביותר! 👑',
      'יחד נאיר את העולם בתורה, במדע ובמידות טובות! 🌟',
    ],
  },
  // Rich interactive world objects
  {
    id: 'world-arch',
    name: 'קשת אבן ירושלמית',
    category: 'israel',
    price: 55,
    emoji: '🏛️',
    defaultX: 48,
    defaultY: 58,
    speechLines: ['אבן ירושלמית מוזהבת בשמש השקיעה! 🏛️', 'ירושלים — עיר השלום והשמחה!'],
  },
  {
    id: 'world-rocket',
    name: 'חללית מחקר',
    category: 'space',
    price: 75,
    emoji: '🚀',
    defaultX: 82,
    defaultY: 28,
    speechLines: ['3... 2... 1... המראה לחלל! 🚀', 'החללית ״בראשית״ הביאה את דגל ישראל עד הירח! 🇮🇱'],
  },
  {
    id: 'world-deer',
    name: 'צבי מטייל',
    category: 'nature',
    price: 60,
    emoji: '🦌',
    defaultX: 34,
    defaultY: 72,
    speechLines: ['קפצתי לומר שלום מהרי יהודה! 🦌', 'הצבי הארץ-ישראלי רץ עד 80 קמ״ש!'],
  },
  {
    id: 'world-books',
    name: 'ספריית גן פתוחה',
    category: 'israel',
    price: 70,
    emoji: '📚',
    defaultX: 56,
    defaultY: 72,
    speechLines: ['איזה סיפור נקרא היום? 📚', '״עֲשֵׂה לְךָ רַב וּקְנֵה לְךָ חָבֵר״!'],
  },
  {
    id: 'world-palm',
    name: 'עץ תמר מהנגב',
    category: 'israel',
    price: 45,
    emoji: '🌴',
    defaultX: 84,
    defaultY: 66,
    speechLines: ['״צַדִּיק כַּתָּמָר יִפְרָח!״ 🌴', 'תמרים מתוקים מהערבה — אחד משבעת המינים!'],
  },
  {
    id: 'world-butterfly',
    name: 'להקת פרפרים',
    category: 'nature',
    price: 40,
    emoji: '🦋',
    defaultX: 30,
    defaultY: 36,
    speechLines: ['פִּרְפּוּר צבעוני מעל הפרחים! 🦋', 'ידעת שפרפרים טועמים עם הרגליים שלהם?!'],
  },
  {
    id: 'world-moon',
    name: 'ירח וכוכבים מאירים',
    category: 'space',
    price: 85,
    emoji: '🌙',
    defaultX: 20,
    defaultY: 20,
    speechLines: ['לפי הירח אנו קובעים את החודשים העבריים! 🌙', 'חודש טוב ומבורך!'],
  },
  {
    id: 'world-tent',
    name: 'אוהל טיול וגילוי',
    category: 'nature',
    price: 80,
    emoji: '⛺',
    defaultX: 42,
    defaultY: 68,
    speechLines: ['מוכנים ללינת שטח תחת הכוכבים? ⛺', 'האוהל של אברהם אבינו היה פתוח לכל האורחים!'],
  },
  {
    id: 'world-rainbow',
    name: 'קשת בענן',
    category: 'nature',
    price: 100,
    emoji: '🌈',
    defaultX: 52,
    defaultY: 22,
    speechLines: ['שבעה צבעים זוהרים אחרי הגשם! 🌈', 'ברית השלום של הקב״ה עם העולם!'],
  },
  {
    id: 'world-lighthouse',
    name: 'מגדלור הדעת',
    category: 'israel',
    price: 120,
    emoji: '🗼',
    defaultX: 14,
    defaultY: 50,
    speechLines: ['מאיר את הדרך לספינות בים התיכון! 🗼', '״כִּי נֵר מִצְוָה וְתוֹרָה אוֹר״!'],
  },
  {
    id: 'world-balloon',
    name: 'כדור פורח מעל העמק',
    category: 'space',
    price: 135,
    emoji: '🎈',
    defaultX: 68,
    defaultY: 24,
    speechLines: ['עולים גבוה ורואים את כל הרי הגליל! 🎈', 'רוח נעימה לוקחת אותנו להרפתקה חדשה!'],
  },
  {
    id: 'world-fountain',
    name: 'מזרקת מים חיים',
    category: 'israel',
    price: 145,
    emoji: '⛲',
    defaultX: 40,
    defaultY: 76,
    speechLines: ['שפריץ מרענן! ⛲', '״וּשְׁאַבְתֶּם מַיִם בְּשָׂשׂוֹן!״'],
  },
  {
    id: 'world-chest',
    name: 'תיבת אוצר המצוות',
    category: 'israel',
    price: 220,
    emoji: '🧰',
    defaultX: 78,
    defaultY: 75,
    speechLines: ['פתחת את תיבת האוצר! האוצר האמיתי הוא הידע שצברת! 💎', 'איזה השקעה מרשימה — מגיע לך כפיים! 👏'],
  },
  {
    id: 'world-castle',
    name: 'ארמון החכמה (אגדי!)',
    category: 'israel',
    price: 340,
    emoji: '🏰',
    defaultX: 48,
    defaultY: 42,
    speechLines: ['ברוכים הבאים לארמון החכמה של אור לדעת! 🏰', 'רק המתמידים הגדולים ביותר זוכים לבנות ארמון כזה! 👑'],
  },
];

export const BADGE_DEFS: BadgeDef[] = [
  { id: 'badge-welcome', name: 'תחילת המסע', desc: 'הצטרפת לאור לדעת — בהצלחה!', icon: '🌱' },
  { id: 'badge-diag-math', name: 'מצפן החשבון', desc: 'השלמת אבחון היכרות בחשבון וגאומטריה', icon: '🧭' },
  { id: 'badge-diag-eng', name: 'מצפן האנגלית', desc: 'השלמת אבחון היכרות באנגלית', icon: '🌍' },
  { id: 'badge-diag-heb', name: 'מצפן האותיות', desc: 'השלמת משחק ההיכרות בקריאה וכתיבה', icon: '🅰️' },
  { id: 'badge-heb-writer', name: 'סופרת צעירה', desc: 'כתבת 5 אותיות או מילים בלוח הכתיבה!', icon: '✏️' },
  { id: 'badge-heb-reader', name: 'כוכבת הקריאה', desc: '3 כוכבים בנושא קריאה וכתיבה', icon: '📖' },
  { id: 'badge-brave-ask', name: 'לא הביישן למד', desc: 'אמרת "לא יודע/ת" ולמדת מההסבר!', icon: '💡' },
  { id: 'badge-streak-3', name: 'מתמיד/ה 3 ימים', desc: 'תרגול 3 ימים ברצף!', icon: '🔥' },
  { id: 'badge-streak-7', name: 'שבוע של אור', desc: 'תרגול 7 ימים ברצף!', icon: '🏆' },
  { id: 'badge-exam-ready', name: 'מוכן/ה למבחן', desc: 'השלמת מבחן דמה בהכנה למבחן', icon: '🎯' },
  { id: 'badge-math-star', name: 'כוכב החשבון', desc: '3 כוכבים בנושא בחשבון/גאומטריה', icon: '⭐' },
  { id: 'badge-eng-star', name: 'כוכב האנגלית', desc: '3 כוכבים בנושא באנגלית', icon: '🌟' },
  { id: 'badge-mul-master', name: 'אלוף/ת לוח הכפל', desc: 'פתרון 20 תרגילי כפל בהצלחה', icon: '⚡' },
  { id: 'badge-speaker', name: 'דובר/ת בביטחון', desc: 'תרגול דיבור והגייה באנגלית', icon: '🎙️' },
  { id: 'badge-collector', name: 'בונה עולמות', desc: 'רכישת 3 פריטים בחנות הפרסים', icon: '🎨' },
  { id: 'badge-taryag-hero', name: 'שליח/ת המצוות', desc: 'פתיחת גיבור מאויר מסדרת שליחי המצוות!', icon: '🛡️' },
  { id: 'badge-pet-evolve', name: 'חבר נאמן', desc: 'פיתוח החבר למסע לשלב הבא בעולם האישי!', icon: '🦁' },
  { id: 'badge-daily-riddle', name: 'חכם/ת הפרשה', desc: 'פיצוח חידת הערכים והפרשה היומית!', icon: '📜' },
];
