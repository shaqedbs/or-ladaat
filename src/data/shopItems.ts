import type { ChildId, ChildProfile, Gender, PetCompanion, ThemeId, WorldEffectId, WorldSceneId } from '../types';
import { resolveGenderedHebrew } from '../utils/hebrew';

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
  /** Strictly restricts which child(ren) can see, buy & equip this avatar/hero */
  allowedChildren: ChildId[];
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
  /** Optional restriction so heroes & themed props match the child's age & gender */
  allowedChildren?: ChildId[];
}

export type AgeTier = 'senior' | 'middle' | 'kinder';

export interface WorldSceneDef {
  id: WorldSceneId;
  name: string;
  subtitle: string;
  emoji: string;
  imageSrc: string;
  price: number;
  allowedChildren: ChildId[];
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
  cheersMasc: string[];
  cheersFem: string[];
}

export type BadgeActionRoute = 'writing' | 'world' | 'smileys' | 'games' | 'hub';

export interface BadgeDef {
  id: string;
  nameMasc: string;
  nameFem: string;
  descMasc: string;
  descFem: string;
  icon: string;
  /** Restricts badge strictly to children who can actually earn it! */
  allowedChildren?: ChildId[];
  /** Direct 1-tap action button shown on locked medals so kids never search for how to earn it! */
  actionRoute?: BadgeActionRoute;
  actionLabelMasc?: string;
  actionLabelFem?: string;
  /** Keep optional display helpers for backward compatibility */
  name: string;
  desc: string;
}

export type SmileyShapeId =
  | 'heart'
  | 'star'
  | 'flower'
  | 'cloud'
  | 'diamond'
  | 'crown'
  | 'butterfly'
  | 'sun'
  | 'ribbon'
  | 'sparkle';

export interface ShopSmiley {
  id: string;
  name: string;
  shape: SmileyShapeId;
  shapeLabelHe: string;
  faceEmoji: string;
  bgFrom: string;
  bgTo: string;
  borderColor: string;
  price: number;
  cheerLine: string;
  allowedChildren: ChildId[];
}

export const SHOP_THEMES: ShopTheme[] = [
  {
    id: 'space-explorer',
    name: 'חוקר החלל והתגליות',
    desc: 'כחול-ספיר נקי עם טורקיז ונגיעות זהב',
    price: 0,
    previewColors: ['#145B82', '#1E8A7A', '#E0921B'],
  },
  {
    id: 'botanical-nature',
    name: 'גן הטבע והשלווה',
    desc: 'ירוק-מרווה, אפרסק עדין וזהב חמים',
    price: 0,
    previewColors: ['#2D7D5F', '#D96B43', '#D49A2A'],
  },
  {
    id: 'sunshine-garden',
    name: 'גן השמש והקשת',
    desc: 'תות-קורל שמח, שמש זהובה ומנטה רעננה',
    price: 0,
    previewColors: ['#D95F4C', '#E09B18', '#2F9B82'],
  },
  {
    id: 'jerusalem-gold',
    name: 'ירושלים של זהב',
    desc: 'כחול מלכותי, זהב ירושלמי ואבן חמימה',
    price: 90,
    previewColors: ['#1F558A', '#C7891C', '#EAD8B1'],
  },
  {
    id: 'ocean-breeze',
    name: 'בריזת הים התיכון',
    desc: 'טורקיז צלול, כתום שקיעה ותכלת בהיר',
    price: 110,
    previewColors: ['#0E7A8E', '#E28730', '#7AD0DE'],
  },
  {
    id: 'desert-sunset',
    name: 'שקיעה בנגב ובעין גדי',
    desc: 'חמרה מדברית, ירוק זית וזהב חם',
    price: 140,
    previewColors: ['#B8522E', '#4E7A4B', '#D68E23'],
  },
  {
    id: 'starry-calm',
    name: 'לילה כוכבי רגוע',
    desc: 'כחול לילה עמוק, תכלת כוכבים וזהב',
    price: 180,
    previewColors: ['#132234', '#3FA6BE', '#F0B642'],
  },
];

export const SHOP_AVATARS: ShopAvatar[] = [
  // =========================================================================
  // 1. ELIAV (BOY, GRADE 6) — Exclusive Personal Portrait, Boy Heroes & Boy Avatars
  // =========================================================================
  {
    id: 'portrait-eliav',
    name: 'אליאב — חוקר הכוכבים',
    category: 'portrait',
    price: 0,
    imageSrc: './assets/avatar-eliav.jpg',
    allowedChildren: ['eliav'],
  },
  {
    id: 'hero-shabbat',
    name: 'אביר השבת',
    title: 'שליח אור ושמחת שבת',
    category: 'heroes',
    price: 160,
    imageSrc: './assets/hero-shabbat.jpg',
    allowedChildren: ['eliav'],
  },
  {
    id: 'hero-detective',
    name: 'בלש הפרשה',
    title: 'מפצח חידות התורה והחכמה',
    category: 'heroes',
    price: 210,
    imageSrc: './assets/hero-detective.jpg',
    allowedChildren: ['eliav'],
  },
  {
    id: 'hero-eliav-inventor',
    name: 'ממציא החכמה',
    title: 'בונה המצאות, רובוטים וגאומטריה',
    category: 'heroes',
    price: 260,
    imageSrc: './assets/hero-eliav-inventor.jpg',
    allowedChildren: ['eliav'],
  },
  {
    id: 'hero-navigator',
    name: 'נווט ארץ ישראל',
    title: 'מגלה שבילי הארץ, ההרים והמדבר',
    category: 'heroes',
    price: 340,
    imageSrc: './assets/hero-navigator.jpg',
    allowedChildren: ['eliav'],
  },
  {
    id: 'hero-eliav-astro',
    name: 'סייר הכוכבים של ירושלים',
    title: 'מפקד תחנת החלל והגלקסיה',
    category: 'heroes',
    price: 440,
    imageSrc: './assets/hero-eliav-astro.jpg',
    allowedChildren: ['eliav'],
  },
  {
    id: 'hero-captain',
    name: 'קפטן תרי״ג — שומר האור',
    title: 'דרגת אגדה! מפקד חבורת האור',
    category: 'heroes',
    price: 600,
    imageSrc: './assets/hero-captain.jpg',
    allowedChildren: ['eliav'],
  },
  // Eliav's Exclusive Boy Avatars
  { id: 'lion', name: 'גור אריות אמיץ', category: 'animal', price: 0, allowedChildren: ['eliav'] },
  { id: 'rocket', name: 'חללית גילוי', category: 'space', price: 0, allowedChildren: ['eliav'] },
  { id: 'boy-robot', name: 'רובוט המפקדה', category: 'space', price: 65, allowedChildren: ['eliav'] },
  { id: 'eagle', name: 'נשר הגולן', category: 'animal', price: 85, allowedChildren: ['eliav'] },
  { id: 'compass', name: 'מצפן הזהב', category: 'space', price: 95, allowedChildren: ['eliav'] },
  { id: 'fox', name: 'שועל המדבר', category: 'animal', price: 115, allowedChildren: ['eliav'] },
  { id: 'planet', name: 'כוכב שבתאי', category: 'space', price: 135, allowedChildren: ['eliav'] },
  { id: 'boy-shield', name: 'מגן תרי״ג הכחול', category: 'space', price: 185, allowedChildren: ['eliav'] },
  { id: 'astro-whale', name: 'לווייתן הכוכבים (נדיר!)', category: 'space', price: 280, allowedChildren: ['eliav'] },
  { id: 'jerusalem-crown', name: 'כתר ירושלים של זהב (אגדי!)', category: 'space', price: 380, allowedChildren: ['eliav'] },

  // =========================================================================
  // 2. HODAYA (OLDER GIRL, GRADE 4) — Exclusive Portrait, Girl Heroes & Girl Avatars
  // =========================================================================
  {
    id: 'portrait-hodaya',
    name: 'הודיה — חוקרת הטבע',
    category: 'portrait',
    price: 0,
    imageSrc: './assets/avatar-hodaya.jpg',
    allowedChildren: ['hodaya'],
  },
  {
    id: 'hero-chessed',
    name: 'שומרת החסד',
    title: 'שליחת הלב הטוב, השמחה והנתינה',
    category: 'heroes',
    price: 160,
    imageSrc: './assets/hero-chessed.jpg',
    allowedChildren: ['hodaya'],
  },
  {
    id: 'hero-inventor',
    name: 'ממציאת החכמה',
    title: 'בונה המצאות, שעונים וגאומטריה',
    category: 'heroes',
    price: 210,
    imageSrc: './assets/hero-inventor.jpg',
    allowedChildren: ['hodaya'],
  },
  {
    id: 'hero-hodaya-detective',
    name: 'בלשית הפרשה',
    title: 'מפצחת חידות ומגילות בספריית הזהב',
    category: 'heroes',
    price: 260,
    imageSrc: './assets/hero-hodaya-detective.jpg',
    allowedChildren: ['hodaya'],
  },
  {
    id: 'hero-hodaya-navigator',
    name: 'סיירת ארץ ישראל',
    title: 'מגלה שבילי פרחים ונופי הגליל',
    category: 'heroes',
    price: 340,
    imageSrc: './assets/hero-hodaya-navigator.jpg',
    allowedChildren: ['hodaya'],
  },
  {
    id: 'hero-hodaya-artist',
    name: 'אמנית האור והשבת',
    title: 'מציירת כוכבים ואור בשערי ירושלים',
    category: 'heroes',
    price: 440,
    imageSrc: './assets/hero-hodaya-artist.jpg',
    allowedChildren: ['hodaya'],
  },
  {
    id: 'hero-hodaya-captain',
    name: 'מפקדת אור תרי״ג',
    title: 'דרגת אגדה! מנהיגת חבורת האור',
    category: 'heroes',
    price: 600,
    imageSrc: './assets/hero-hodaya-captain.jpg',
    allowedChildren: ['hodaya'],
  },
  // Hodaya's Exclusive Older-Girl Avatars
  { id: 'deer', name: 'צבייה ארץ-ישראלית', category: 'animal', price: 0, allowedChildren: ['hodaya'] },
  { id: 'owl', name: 'ינשופת החכמה', category: 'animal', price: 0, allowedChildren: ['hodaya'] },
  { id: 'dolphin', name: 'דולפינה סקרנית', category: 'animal', price: 65, allowedChildren: ['hodaya'] },
  { id: 'girl-palette', name: 'מכחול הכוכבים', category: 'nature', price: 85, allowedChildren: ['hodaya'] },
  { id: 'olive-dove', name: 'יונת השלום ועלה זית', category: 'nature', price: 110, allowedChildren: ['hodaya'] },
  { id: 'girl-harp', name: 'נבל ירושלים', category: 'nature', price: 135, allowedChildren: ['hodaya'] },
  { id: 'lantern', name: 'פנס אור לדעת', category: 'nature', price: 155, allowedChildren: ['hodaya'] },
  { id: 'phoenix-gold', name: 'ציפור האור הזהובה (נדיר!)', category: 'nature', price: 240, allowedChildren: ['hodaya'] },
  { id: 'girl-starlight', name: 'ירח הקריסטל והשקדייה (נדיר!)', category: 'space', price: 290, allowedChildren: ['hodaya'] },
  { id: 'girl-crown', name: 'נזר ירושלים של זהב (אגדי!)', category: 'nature', price: 380, allowedChildren: ['hodaya'] },

  // =========================================================================
  // 3. TEHILA (LITTLE GIRL, KINDERGARTEN) — Exclusive Portrait, Little-Girl Heroes & Cute Avatars
  // =========================================================================
  {
    id: 'portrait-tehila',
    name: 'תְּהִילָּה — כּוֹכֶבֶת הָאוֹתִיּוֹת',
    category: 'portrait',
    price: 0,
    imageSrc: './assets/avatar-tehila.jpg',
    allowedChildren: ['tehila'],
  },
  {
    id: 'hero-tehila-butterfly',
    name: 'חֲבֵרַת הַפַּרְפָּרִים',
    title: 'שׁוֹמֶרֶת הַפַּרְפָּרִים הַצִּבְעוֹנִיִּים בַּגָּן',
    category: 'heroes',
    price: 90,
    imageSrc: './assets/hero-tehila-butterfly.jpg',
    allowedChildren: ['tehila'],
  },
  {
    id: 'hero-tehila-letters',
    name: 'פֵיַת הָאוֹתִיּוֹת',
    title: 'עוֹזֶרֶת לְגַלּוֹת אוֹתִיּוֹת וּמִלִּים חֲדָשׁוֹת',
    category: 'heroes',
    price: 130,
    imageSrc: './assets/hero-tehila-letters.svg',
    allowedChildren: ['tehila'],
  },
  {
    id: 'hero-tehila-painter',
    name: 'הַצַּיֶּרֶת הַקְּטַנָּה',
    title: 'מְצַיֶּרֶת קֶשֶׁת וּפְרָחִים שְׂמֵחִים',
    category: 'heroes',
    price: 170,
    imageSrc: './assets/hero-tehila-painter.svg',
    allowedChildren: ['tehila'],
  },
  {
    id: 'hero-tehila-shabbat',
    name: 'מַלְכַּת הַחַלָּה וְהַשַּׁבָּת',
    title: 'אוֹפָה חַלָּה זְהוּבָה לִכְבוֹד שַׁבָּת',
    category: 'heroes',
    price: 220,
    imageSrc: './assets/hero-tehila-shabbat.svg',
    allowedChildren: ['tehila'],
  },
  {
    id: 'hero-tehila-rainbow',
    name: 'נְסִיכַת הַקֶּשֶׁת וְהַבּוּעוֹת',
    title: 'נְסִיכָה אַגָּדִית שֶׁל כָּל הַגָּן הַקָּסוּם!',
    category: 'heroes',
    price: 320,
    imageSrc: './assets/hero-tehila-rainbow.svg',
    allowedChildren: ['tehila'],
  },
  // Tehila's Exclusive Cute Kindergarten-Girl Avatars
  { id: 'butterfly', name: 'פַּרְפַּר אֲבִיבִי', category: 'nature', price: 0, allowedChildren: ['tehila'] },
  { id: 'kinder-bunny', name: 'אַרְנְבוֹנִית חֲמוּדָה', category: 'animal', price: 0, allowedChildren: ['tehila'] },
  { id: 'kinder-kitten', name: 'חֲתַלְתּוּלָה מְתוּקָה', category: 'animal', price: 45, allowedChildren: ['tehila'] },
  { id: 'kinder-flower', name: 'פֶּרַח הַשֶּׁמֶשׁ', category: 'nature', price: 55, allowedChildren: ['tehila'] },
  { id: 'kinder-rainbow', name: 'קֶשֶׁת שְׂמֵחָה', category: 'nature', price: 75, allowedChildren: ['tehila'] },
  { id: 'kinder-cupcake', name: 'עוּגַת שַׁבָּת', category: 'nature', price: 95, allowedChildren: ['tehila'] },
  { id: 'kinder-star', name: 'כּוֹכֶבֶת זָהָב', category: 'space', price: 130, allowedChildren: ['tehila'] },
  { id: 'kinder-crown', name: 'כֶּתֶר הַגָּן הַקָּסוּם', category: 'nature', price: 210, allowedChildren: ['tehila'] },
];

export const SHOP_FRAMES: ShopFrame[] = [
  { id: 'frame-classic', name: 'מסגרת קלאסית', price: 0, borderStyle: '3px solid var(--primary)' },
  { id: 'frame-gold', name: 'עיטור זהב ירושלמי', price: 80, borderStyle: '4px solid #E0A31C' },
  { id: 'frame-emerald', name: 'עלי זית רעננים', price: 100, borderStyle: '4px solid #2E9E6E' },
  { id: 'frame-starlight', name: 'הילת כוכבים', price: 140, borderStyle: '4px double #3FA6BE' },
  { id: 'frame-rainbow', name: 'מסגרת קשת שמחה', price: 180, borderStyle: '4px solid #D95F4C' },
  { id: 'frame-taryag', name: 'הילת שליחי המצוות', price: 260, borderStyle: '5px double #C88A14' },
  { id: 'frame-royal', name: 'כתר אור לדעת (אגדי)', price: 380, borderStyle: '5px ridge #D4AF37' },
];

export const WORLD_SCENES: WorldSceneDef[] = [
  // Eliav (Boy, Grade 6) — 3 exclusive boy worlds!
  {
    id: 'space-station',
    name: 'מפקדת האור והחלל',
    subtitle: 'מרכז פיקוד חללי הצופה לגלקסיה ולירושלים',
    emoji: '🚀',
    imageSrc: './assets/world-space-hq.jpg',
    price: 0,
    allowedChildren: ['eliav'],
  },
  {
    id: 'inventor-lab',
    name: 'מעבדת הממציאים והרובוטיקה',
    subtitle: 'מעבדת כיפת אבן עם הולוגרמות גאומטריה ורובוט חוקר',
    emoji: '⚡',
    imageSrc: './assets/world-inventor-lab.jpg',
    price: 90,
    allowedChildren: ['eliav'],
  },
  {
    id: 'jerusalem-night',
    name: 'מצודת ירושלים הלילית',
    subtitle: 'מבצר אבן מוזהב תחת גשם כוכבים ומדורת גיבורים',
    emoji: '🏰',
    imageSrc: './assets/world-jerusalem-citadel.jpg',
    price: 140,
    allowedChildren: ['eliav'],
  },

  // Hodaya (Older Girl, Grade 4) — 2 exclusive girl worlds!
  {
    id: 'kinneret-sunset',
    name: 'שמורת בית העץ והמפל',
    subtitle: 'בית עץ עם טלסקופ, מפל טורקיז ושקדיות פורחות',
    emoji: '🌿',
    imageSrc: './assets/world-nature-sanctuary.jpg',
    price: 0,
    allowedChildren: ['hodaya'],
  },
  {
    id: 'starlight-conservatory',
    name: 'היכל הפרפרים והכוכבים',
    subtitle: 'חממת זכוכית זוהרת עם שקדיות, כן ציור וטלסקופ כוכבים',
    emoji: '✨',
    imageSrc: './assets/world-starlight-conservatory.jpg',
    price: 110,
    allowedChildren: ['hodaya'],
  },

  // Tehila (Little Girl, Kindergarten) — 2 exclusive kindergarten-girl worlds!
  {
    id: 'israel-day',
    name: 'גַּן הַקֶּשֶׁת הַקָּסוּם',
    subtitle: 'אחו פרחים שמח עם קשת בשמיים ובית פיות',
    emoji: '🌈',
    imageSrc: './assets/world-kinder-meadow.jpg',
    price: 0,
    allowedChildren: ['tehila'],
  },
  {
    id: 'kinder-palace',
    name: 'אַרְמוֹן הַבּוּעוֹת וְהַפְּרָחִים',
    subtitle: 'מגלשת קשת, ארנבונים חמודים ובועות סבון צבעוניות',
    emoji: '🎀',
    imageSrc: './assets/world-kinder-palace.jpg',
    price: 90,
    allowedChildren: ['tehila'],
  },
];

export const BASE_STATIONS: BaseStationDef[] = [
  // SENIOR (Grade 5–7 — Eliav's Boy Command HQ)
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
    desc: 'מגן אנרגיה זהוב שמחזק את הגנת החללית במשחק ה-60 שניות',
    perk: '+1 מגן 3D פתיחה + קצב לייזר מהיר יותר במשחק!',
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
    desc: 'מגילת ההישגים והפרסים של המפקדה',
    perk: '+10% ניקוד בונוס לכל רמה במשחק ה-60 שניות!',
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
    perk: 'לייזר מהיר יותר + בונוס ניקוד במשחק ה-60 שניות!',
    levelNames: ['כן שיגור α', 'מאיץ שביטים', 'ספינת הדגל של אור לדעת'],
    costs: [90, 190, 340],
    powerPerLevel: [55, 125, 240],
  },

  // MIDDLE (Grade 2–4 — Hodaya's Enchanted Girl Sanctuary)
  {
    id: 'sanct-observatory',
    tier: 'middle',
    name: 'מצפה הכוכבים בעץ',
    icon: '🔭',
    x: 24,
    y: 38,
    desc: 'מרפסת עץ קסומה לצפייה בכוכבים ובציפורים',
    perk: 'מגדיל את טווח המשיכה והניקוד במשחק ה-60 שניות!',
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
    perk: '+10% ניקוד בונוס לכל רמה במשחק ה-60 שניות!',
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
    perk: 'בונוס ניקוד מצטבר לכל פרפר וטבעת קשת בשמורה!',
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
    perk: 'פַּרְפָּרִים וְנִקּוּד בּוֹנוּס בַּגָּן!',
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
    perk: 'כּוֹכְבֵי זָהָב וּבוֹנוּס נִקּוּד בַּגָּן!',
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

export function getScenesForChild(childId: ChildId): WorldSceneDef[] {
  return WORLD_SCENES.filter((sc) => sc.allowedChildren.includes(childId));
}

export function getAvatarsForChild(childId: ChildId): ShopAvatar[] {
  return SHOP_AVATARS.filter((av) => av.allowedChildren.includes(childId));
}

export function getWorldItemsForChild(childId: ChildId): WorldItem[] {
  return WORLD_ITEMS.filter((it) => !it.allowedChildren || it.allowedChildren.includes(childId));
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
    cheersMasc: [
      'שאגה של גאווה! כל הכבוד על ההתמדה, אלוף! 🦁',
      'אני מתחזק בכל פעם שאתה מתרגל!',
      'בוא נכבוש עוד כוכבים ביחד היום! ⭐',
    ],
    cheersFem: [
      'שאגה של גאווה! כל הכבוד על ההתמדה, אלופה! 🦁',
      'אני מתחזק בכל פעם שאת מתרגלת!',
      'בואי נכבוש עוד כוכבים ביחד היום! ⭐',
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
    cheersMasc: [
      'הו-הו! איזה מוח חד ומבריק יש לך! 🦉',
      'ידעת שינשוף יכול לסובב את הראש כמעט בסיבוב שלם?',
      'עוד שאלה אחת ואנחנו מתפתחים לשלב הבא!',
    ],
    cheersFem: [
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
    cheersMasc: [
      'קפיצה שמחה! איזה כיף לרוץ איתך בעולם שלנו! 🦌',
      '״הֱוֵי קַל כַּנֶּשֶׁר וְרָץ כַּצְּבִי״!',
      'תודה שטיפלת בי! אתה חבר מדהים! 💚',
    ],
    cheersFem: [
      'קפיצה שמחה! איזה כיף לרוץ איתך בשמורה שלנו! 🦌',
      '״הֱוֵי קַל כַּנֶּשֶׁר וְרָץ כַּצְּבִי״!',
      'תודה שטיפלת בי! את חברה מדהימה! 💚',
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
    cheersMasc: [
      'פִּרְפּוּר שָׂמֵחַ! אֵיזֶה כֵּיף שֶׁבָּאתָ לְשַׂחֵק אִתִּי! 🦋',
      'כָּל תַּרְגִּיל צוֹבֵעַ לִי אֶת הַכְּנָפַיִם!',
      'אַתָּה אַלּוּף אֲמִתִּי! 🌟',
    ],
    cheersFem: [
      'פִּרְפּוּר שָׂמֵחַ! אֵיזֶה כֵּיף שֶׁבָּאתְ לְשַׂחֵק אִתִּי! 🦋',
      'כָּל אוֹת וְתַרְגִּיל צוֹבְעִים לִי אֶת הַכְּנָפַיִם!',
      'אַתְּ אַלּוּפָה אֲמִתִּית! 🌟',
    ],
  },
];

export function getPetCheers(def: PetDef, gender: Gender): string[] {
  return gender === 'male' ? def.cheersMasc : def.cheersFem;
}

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
  // =========================================================================
  // ELIAV'S EXCLUSIVE BOY HEROES (6 placeable heroes)
  // =========================================================================
  {
    id: 'world-hero-shabbat',
    name: 'אביר השבת',
    category: 'heroes',
    price: 150,
    emoji: '🕯️',
    imageSrc: './assets/hero-shabbat.jpg',
    defaultX: 30,
    defaultY: 62,
    allowedChildren: ['eliav'],
    speechLines: [
      'שבת שלום ומבורך! העששית שלי מאירה את כל המפקדה שלך! ✨',
      'מוכן למשימת מצווה חדשה היום, אליאב? 💪',
    ],
  },
  {
    id: 'world-hero-detective',
    name: 'בלש הפרשה',
    category: 'heroes',
    price: 200,
    emoji: '🔍',
    imageSrc: './assets/hero-detective.jpg',
    defaultX: 24,
    defaultY: 56,
    allowedChildren: ['eliav'],
    speechLines: [
      'מצאתי רמז חדש במגילה! האם פתרת כבר את חידת היום? 🔍',
      'זכוכית המגדלת שלי מגלה שהתקדמת המון השבוע, אלוף! 📜',
    ],
  },
  {
    id: 'world-hero-eliav-inventor',
    name: 'ממציא החכמה',
    category: 'heroes',
    price: 250,
    emoji: '⚙️',
    imageSrc: './assets/hero-eliav-inventor.jpg',
    defaultX: 68,
    defaultY: 58,
    allowedChildren: ['eliav'],
    speechLines: [
      'המצאתי מצפן גאומטרי חדש למפקדה! בוא נבדוק אותו! ⚙️',
      'כל תרגיל חשבון הוא המצאה קטנה של המוח! 💡',
    ],
  },
  {
    id: 'world-hero-navigator',
    name: 'נווט ארץ ישראל',
    category: 'heroes',
    price: 320,
    emoji: '🧭',
    imageSrc: './assets/hero-navigator.jpg',
    defaultX: 40,
    defaultY: 66,
    allowedChildren: ['eliav'],
    speechLines: [
      'המפה פתוחה — מאילת ועד החרמון, יוצאים למשימה! 🧭',
      'בוא נחקור שבילי ארץ ישראל ונאסוף עוד כוכבים! 🏔️',
    ],
  },
  {
    id: 'world-hero-eliav-astro',
    name: 'סייר הכוכבים',
    category: 'heroes',
    price: 400,
    emoji: '🌌',
    imageSrc: './assets/hero-eliav-astro.jpg',
    defaultX: 74,
    defaultY: 48,
    allowedChildren: ['eliav'],
    speechLines: [
      'מכ״ם הכוכבים מזהה אנרגיית חכמה אדירה במפקדה שלך! 🌌',
      'מירושלים ועד הגלקסיה — אתה שולט במשימה! 🚀',
    ],
  },
  {
    id: 'world-hero-captain',
    name: 'קפטן תרי״ג!',
    category: 'heroes',
    price: 480,
    emoji: '⭐',
    imageSrc: './assets/hero-captain.jpg',
    defaultX: 50,
    defaultY: 46,
    allowedChildren: ['eliav'],
    speechLines: [
      'הצדעה לאלוף אור לדעת! הגעת לדרגה הגבוהה ביותר! 👑',
      'יחד נאיר את העולם בתורה, במדע ובמידות טובות! 🌟',
    ],
  },

  // =========================================================================
  // HODAYA'S EXCLUSIVE OLDER-GIRL HEROES (6 placeable heroes)
  // =========================================================================
  {
    id: 'world-hero-chessed',
    name: 'שומרת החסד',
    category: 'heroes',
    price: 150,
    emoji: '💛',
    imageSrc: './assets/hero-chessed.jpg',
    defaultX: 52,
    defaultY: 64,
    allowedChildren: ['hodaya'],
    speechLines: [
      'סל של לבבות טובים! כל עזרה קטנה בבית היא מצווה ענקית! 💛',
      'איזה כיף שהזמנת אותי לשמורה שלך, הודיה! 🌸',
    ],
  },
  {
    id: 'world-hero-inventor',
    name: 'ממציאת החכמה',
    category: 'heroes',
    price: 200,
    emoji: '⚙️',
    imageSrc: './assets/hero-inventor.jpg',
    defaultX: 68,
    defaultY: 58,
    allowedChildren: ['hodaya'],
    speechLines: [
      'בניתי מצפן גאומטרי חדש לשמורה! בואי ננסה אותו ביחד! ⚙️',
      'איזו יצירתיות וחשיבה חדה יש לך, אלופה! 💡',
    ],
  },
  {
    id: 'world-hero-hodaya-detective',
    name: 'בלשית הפרשה',
    category: 'heroes',
    price: 250,
    emoji: '🔍',
    imageSrc: './assets/hero-hodaya-detective.jpg',
    defaultX: 28,
    defaultY: 58,
    allowedChildren: ['hodaya'],
    speechLines: [
      'גיליתי תעלומה מרתקת במגילה! פתרת כבר את חידת היום? 🔍',
      'הספרייה שלנו מתמלאת בהישגים מדהימים שלך! 📜',
    ],
  },
  {
    id: 'world-hero-hodaya-navigator',
    name: 'סיירת ארץ ישראל',
    category: 'heroes',
    price: 320,
    emoji: '🧭',
    imageSrc: './assets/hero-hodaya-navigator.jpg',
    defaultX: 38,
    defaultY: 66,
    allowedChildren: ['hodaya'],
    speechLines: [
      'שביל הגליל מלא בכלניות ורקפות — בואי נצא להרפתקה! 🌺',
      'המצפן שלי תמיד מוביל אותך קדימה בביטחון! 🧭',
    ],
  },
  {
    id: 'world-hero-hodaya-artist',
    name: 'אמנית האור',
    category: 'heroes',
    price: 400,
    emoji: '🎨',
    imageSrc: './assets/hero-hodaya-artist.jpg',
    defaultX: 74,
    defaultY: 48,
    allowedChildren: ['hodaya'],
    speechLines: [
      'כל תרגיל שאת פותרת מוסיף עוד צבע קסום לציור שלנו! 🎨',
      'המכחול הזוהר שלי מצייר לך כוכבי זהב בשמי ירושלים! ✨',
    ],
  },
  {
    id: 'world-hero-hodaya-captain',
    name: 'מפקדת אור תרי״ג!',
    category: 'heroes',
    price: 480,
    emoji: '👑',
    imageSrc: './assets/hero-hodaya-captain.jpg',
    defaultX: 50,
    defaultY: 46,
    allowedChildren: ['hodaya'],
    speechLines: [
      'ברכות לאלופת אור לדעת! את מאירה את כל השמורה בחכמה ובחסד! 👑',
      'ביחד נמשיך לפרוח, ללמוד ולהצליח בכל אתגר! 🌟',
    ],
  },

  // =========================================================================
  // TEHILA'S EXCLUSIVE KINDERGARTEN-GIRL HEROES (5 placeable little-girl heroes)
  // =========================================================================
  {
    id: 'world-hero-tehila-butterfly',
    name: 'חֲבֵרַת הַפַּרְפָּרִים',
    category: 'heroes',
    price: 85,
    emoji: '🦋',
    imageSrc: './assets/hero-tehila-butterfly.jpg',
    defaultX: 34,
    defaultY: 62,
    allowedChildren: ['tehila'],
    speechLines: [
      'שָׁלוֹם תְּהִילָּה! הַפַּרְפָּרִים הַצִּבְעוֹנִיִּים שְׂמֵחִים שֶׁבָּאתְ לַגָּן! 🦋',
      'בּוֹאִי נִסְפֹּר פַּרְפָּרִים וּנְפַצֵּץ בּוּעוֹת! 🌈',
    ],
  },
  {
    id: 'world-hero-tehila-letters',
    name: 'פֵיַת הָאוֹתִיּוֹת',
    category: 'heroes',
    price: 120,
    emoji: '🪄',
    imageSrc: './assets/hero-tehila-letters.svg',
    defaultX: 62,
    defaultY: 56,
    allowedChildren: ['tehila'],
    speechLines: [
      'אָלֶף, בֵּת, גִּימֶל! תְּהִילָּה, אַתְּ לוֹמֶדֶת לִקְרֹא כָּל כָּךְ יָפֶה! ✨',
      'הַשַּׁרְבִיט שֶׁלִּי מְפַזֵּר כּוֹכָבִים שֶׁל אוֹתִיּוֹת! ⭐',
    ],
  },
  {
    id: 'world-hero-tehila-painter',
    name: 'הַצַּיֶּרֶת הַקְּטַנָּה',
    category: 'heroes',
    price: 155,
    emoji: '🎨',
    imageSrc: './assets/hero-tehila-painter.svg',
    defaultX: 28,
    defaultY: 54,
    allowedChildren: ['tehila'],
    speechLines: [
      'בּוֹאִי נְצַיֵּר קֶשֶׁת בְּשִׁבְעָה צְבָעִים! 🎨',
      'אַתְּ מְצַיֶּרֶת אוֹתִיּוֹת מַמָּשׁ כְּמוֹ אַלּוּפָה! 🌈',
    ],
  },
  {
    id: 'world-hero-tehila-shabbat',
    name: 'מַלְכַּת הַחַלָּה וְהַשַּׁבָּת',
    category: 'heroes',
    price: 200,
    emoji: '🥖',
    imageSrc: './assets/hero-tehila-shabbat.svg',
    defaultX: 70,
    defaultY: 64,
    allowedChildren: ['tehila'],
    speechLines: [
      'שַׁבָּת שָׁלוֹם תְּהִילָּה! אָפִינוּ חַלָּה מְתוּקָה וּזְהוּבָה! ✨',
      'אֵיזֶה רֵיחַ נִפְלָא שֶׁל שַׁבָּת בַּגָּן שֶׁלָּךְ! 🕯️',
    ],
  },
  {
    id: 'world-hero-tehila-rainbow',
    name: 'נְסִיכַת הַקֶּשֶׁת!',
    category: 'heroes',
    price: 290,
    emoji: '👑',
    imageSrc: './assets/hero-tehila-rainbow.svg',
    defaultX: 50,
    defaultY: 46,
    allowedChildren: ['tehila'],
    speechLines: [
      'וואו תְּהִילָּה! אַתְּ נְסִיכַת הַקֶּשֶׁת וְהָאוֹתִיּוֹת שֶׁל הַגָּן! 👑',
      'כָּל הַבּוּעוֹת וְהַפְּרָחִים מְרִיעִים לָךְ! 🌈✨',
    ],
  },

  // =========================================================================
  // INTERACTIVE WORLD OBJECTS (tailored cleanly by child!)
  // =========================================================================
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
    allowedChildren: ['eliav', 'hodaya'],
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
    allowedChildren: ['hodaya', 'tehila'],
    speechLines: [
      'הכלנית היא הפרח הלאומי של ארץ ישראל! 🌺',
      'איזה ריח נהדר של אביב בגן שלך!',
    ],
  },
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
    allowedChildren: ['eliav'],
    speechLines: ['3... 2... 1... המראה לחלל! 🚀', 'החללית ״בראשית״ הביאה את דגל ישראל עד הירח! 🇮🇱'],
  },
  {
    id: 'world-robot',
    name: 'רובוט גשושית חכם',
    category: 'space',
    price: 110,
    emoji: '🤖',
    defaultX: 34,
    defaultY: 72,
    allowedChildren: ['eliav'],
    speechLines: ['ביפ-בופ! מערכת ההגנה של אליאב עובדת ב-100%! 🤖', 'מוכן לפתור יחד את האתגר הבא בחשבון ובאנגלית! ⚡'],
  },
  {
    id: 'world-deer',
    name: 'צבי מטייל',
    category: 'nature',
    price: 60,
    emoji: '🦌',
    defaultX: 34,
    defaultY: 72,
    allowedChildren: ['eliav', 'hodaya'],
    speechLines: ['קפצתי לומר שלום מהרי יהודה! 🦌', 'הצבי הארץ-ישראלי רץ עד 80 קמ״ש!'],
  },
  {
    id: 'world-bunny',
    name: 'אַרְנָבוֹן קוֹפְצָנִי',
    category: 'nature',
    price: 45,
    emoji: '🐰',
    defaultX: 32,
    defaultY: 72,
    allowedChildren: ['tehila', 'hodaya'],
    speechLines: ['קְפִיצָה שְׂמֵחָה! אֵיזֶה גָּן מָתוֹק יֵשׁ לָךְ! 🐰', 'בּוֹאִי נְשַׂחֵק בַּדֶּשֶׁא בְּיַחַד! 🌸'],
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
    allowedChildren: ['hodaya', 'tehila'],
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
    allowedChildren: ['eliav', 'hodaya'],
    speechLines: ['לינת שטח תחת הכוכבים! ⛺', 'האוהל של אברהם אבינו היה פתוח לכל האורחים!'],
  },
  {
    id: 'world-rainbow',
    name: 'קשת בענן',
    category: 'nature',
    price: 80,
    emoji: '🌈',
    defaultX: 52,
    defaultY: 22,
    allowedChildren: ['hodaya', 'tehila'],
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
    allowedChildren: ['eliav', 'hodaya'],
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
    speechLines: ['פתחת את תיבת האוצר! האוצר האמיתי הוא הידע שצברת! 💎', 'איזו השקעה מרשימה — מגיע לך כפיים! 👏'],
  },
  {
    id: 'world-castle',
    name: 'ארמון החכמה (אגדי!)',
    category: 'israel',
    price: 340,
    emoji: '🏰',
    defaultX: 48,
    defaultY: 42,
    speechLines: ['ברוך הבא לארמון החכמה של אור לדעת! 🏰', 'רק המתמידים הגדולים ביותר זוכים לבנות ארמון כזה! 👑'],
  },
];

function makeBadge(
  id: string,
  icon: string,
  nameMasc: string,
  nameFem: string,
  descMasc: string,
  descFem: string,
  extra?: {
    allowedChildren?: ChildId[];
    actionRoute?: BadgeActionRoute;
    actionLabelMasc?: string;
    actionLabelFem?: string;
  }
): BadgeDef {
  return {
    id,
    icon,
    nameMasc,
    nameFem,
    descMasc,
    descFem,
    name: nameMasc,
    desc: descMasc,
    ...extra,
  };
}

export const BADGE_DEFS: BadgeDef[] = [
  makeBadge('badge-welcome', '🌱', 'תחילת המסע', 'תחילת המסע', 'הצטרפת לאור לדעת — בהצלחה!', 'הצטרפת לאור לדעת — בהצלחה!'),
  makeBadge('badge-diag-math', '🧭', 'מצפן החשבון', 'מצפן החשבון', 'השלמת מבחן מיפוי בחשבון', 'השלמת מבחן מיפוי בחשבון', {
    actionRoute: 'hub',
    actionLabelMasc: 'לך לחשבון',
    actionLabelFem: 'לכי לחשבון',
  }),
  makeBadge('badge-diag-geo', '📐', 'מצפן הגאומטריה', 'מצפן הגאומטריה', 'השלמת מבחן מיפוי בגאומטריה', 'השלמת מבחן מיפוי בגאומטריה', {
    allowedChildren: ['eliav', 'hodaya'],
    actionRoute: 'hub',
    actionLabelMasc: 'לך לגאומטריה',
    actionLabelFem: 'לכי לגאומטריה',
  }),
  makeBadge('badge-diag-eng', '🌍', 'מצפן האנגלית', 'מצפן האנגלית', 'השלמת מבחן מיפוי באנגלית', 'השלמת מבחן מיפוי באנגלית', {
    allowedChildren: ['eliav', 'hodaya'],
    actionRoute: 'hub',
    actionLabelMasc: 'לך לאנגלית',
    actionLabelFem: 'לכי לאנגלית',
  }),
  // Tehila (Kindergarten) ONLY — with direct 1-tap jump button straight to the Hebrew Letter Writing Board!
  makeBadge(
    'badge-diag-heb',
    '🅰️',
    'מצפן האותיות',
    'מַצְפֵּן הָאוֹתִיּוֹת',
    'השלמת משחק ההיכרות בקריאה וכתיבה',
    'הַשְׁלָמַת מִשְׂחַק הַהֶכֵּרוּת בְּאוֹתִיּוֹת!',
    {
      allowedChildren: ['tehila'],
      actionRoute: 'hub',
      actionLabelFem: 'לְמִשְׂחַק הָאוֹתִיּוֹת ←',
    }
  ),
  makeBadge(
    'badge-heb-writer',
    '✏️',
    'סופר צעיר',
    'סוֹפֶרֶת צְעִירָה',
    'כתבת 5 אותיות או מילים בלוח הכתיבה!',
    'כָּתַבְתְּ 5 אוֹתִיּוֹת אוֹ מִלִּים בְּלוּחַ הַכְּתִיבָה שֶׁל תְּהִילָּה!',
    {
      allowedChildren: ['tehila'],
      actionRoute: 'writing',
      actionLabelFem: '✏️ פִּתְחִי לוּחַ כְּתִיבָה!',
    }
  ),
  makeBadge(
    'badge-heb-reader',
    '📖',
    'כוכב הקריאה',
    'כּוֹכֶבֶת הַקְּרִיאָה',
    '3 כוכבים בנושא קריאה וכתיבה',
    '3 כּוֹכָבִים בִּקְרִיאָה וְאוֹתִיּוֹת!',
    {
      allowedChildren: ['tehila'],
      actionRoute: 'hub',
      actionLabelFem: '📖 בּוֹאִי נִקְרָא!',
    }
  ),
  makeBadge('badge-brave-ask', '💡', 'לא הביישן למד', 'לא הביישן למד', 'אמרת "לא יודע" ולמדת מההסבר!', 'אמרת "לא יודעת" ולמדת מההסבר!'),
  makeBadge('badge-streak-3', '🔥', 'מתמיד 3 ימים', 'מתמידה 3 ימים', 'תרגול 3 ימים ברצף!', 'תרגול 3 ימים ברצף!'),
  makeBadge('badge-streak-7', '🏆', 'שבוע של אור', 'שבוע של אור', 'תרגול 7 ימים ברצף!', 'תרגול 7 ימים ברצף!'),
  makeBadge('badge-exam-ready', '🎯', 'מוכן למבחן', 'מוכנה למבחן', 'השלמת מבחן בהכנה למבחנים', 'השלמת מבחן בהכנה למבחנים', {
    allowedChildren: ['eliav', 'hodaya'],
  }),
  makeBadge('badge-math-star', '⭐', 'כוכב החשבון', 'כוכבת החשבון', '3 כוכבים בנושא בחשבון', '3 כוכבים בנושא בחשבון'),
  makeBadge('badge-geo-star', '🔷', 'כוכב הגאומטריה', 'כוכבת הגאומטריה', '3 כוכבים בנושא בגאומטריה', '3 כוכבים בנושא בגאומטריה', {
    allowedChildren: ['eliav', 'hodaya'],
  }),
  makeBadge('badge-eng-star', '🌟', 'כוכב האנגלית', 'כוכבת האנגלית', '3 כוכבים בנושא באנגלית', '3 כוכבים בנושא באנגלית', {
    allowedChildren: ['eliav', 'hodaya'],
  }),
  makeBadge('badge-mul-master', '⚡', 'אלוף לוח הכפל', 'אלופת לוח הכפל', 'פתרון 20 תרגילי כפל בהצלחה', 'פתרון 20 תרגילי כפל בהצלחה', {
    allowedChildren: ['eliav', 'hodaya'],
    actionRoute: 'games',
    actionLabelMasc: '⚡ פתח לוח כפל',
    actionLabelFem: '⚡ פתחי לוח כפל',
  }),
  makeBadge('badge-speaker', '🎙️', 'דובר בביטחון', 'דוברת בביטחון', 'תרגול דיבור והגייה באנגלית', 'תרגול דיבור והגייה באנגלית', {
    allowedChildren: ['eliav', 'hodaya'],
    actionRoute: 'games',
    actionLabelMasc: '🎙️ לסטודיו הדיבור',
    actionLabelFem: '🎙️ לסטודיו הדיבור',
  }),
  makeBadge(
    'badge-smiley-collector',
    '😍',
    'אספן סמיילים',
    'אספנית הסמיילים',
    'איסוף 4 סמיילים ומדבקות בחנות הפרסים',
    'איסוף 4 סמיילים מעוצבים בחנות הסמיילים והמדבקות!',
    {
      allowedChildren: ['hodaya', 'tehila'],
      actionRoute: 'smileys',
      actionLabelFem: '😊 פתחי חנות סמיילים!',
    }
  ),
  makeBadge('badge-collector', '🎨', 'בונה עולמות', 'בונת עולמות', 'רכישת 3 פריטים בחנות הפרסים', 'רכישת 3 פריטים בחנות הפרסים', {
    actionRoute: 'world',
    actionLabelMasc: '🌍 לעולם והחנות',
    actionLabelFem: '🌍 לעולם והחנות',
  }),
  makeBadge('badge-taryag-hero', '🛡️', 'שליח המצוות', 'שליחת האור', 'פתיחת גיבור מאויר בנבחרת שליחי המצוות!', 'פתיחת גיבורה מאוירת בנבחרת שליחות האור!'),
  makeBadge('badge-pet-evolve', '🦁', 'חבר נאמן', 'חברה נאמנה', 'פיתוח החבר המלווה לשלב הבא בעולם האישי!', 'פיתוח החבר המלווה לשלב הבא בעולם האישי!'),
  makeBadge('badge-canvas-champ', '🚀', 'אלוף משחק הבונוס', 'אלופת משחק הבונוס', 'צבירת 200+ נקודות במשחק ה-60 שניות!', 'צבירת 200+ נקודות במשחק ה-60 שניות!', {
    actionRoute: 'world',
    actionLabelMasc: '🚀 למשחק ה-60 שנ׳',
    actionLabelFem: '🦋 למשחק ה-60 שנ׳',
  }),
  makeBadge('badge-daily-riddle', '📜', 'חכם חידת היום', 'חכמת חידת היום', 'פיצוח חידת הידע הכללי היומית!', 'פיצוח חידת הידע הכללי היומית!'),
];

export function getBadgesCatalogForChild(childId: ChildId): BadgeDef[] {
  return BADGE_DEFS.filter((b) => !b.allowedChildren || b.allowedChildren.includes(childId));
}

export function getBadgeForChild(
  badge: BadgeDef,
  child: ChildProfile
): { name: string; desc: string; actionLabel?: string } {
  const isMale = child.gender === 'male';
  return {
    name: isMale ? badge.nameMasc : badge.nameFem,
    desc: isMale ? badge.descMasc : badge.descFem,
    actionLabel: isMale ? badge.actionLabelMasc : badge.actionLabelFem,
  };
}

/**
 * 16 Girls' Collectible Shaped Smileys & Stickers (Paid with Coins!)
 * Meaningfully integrated into:
 *  - Dedicated "😊 סמיילים ומדבקות" shop tab + visual Sticker Album (X/16) with milestone coin bonuses!
 *  - Active Profile Smiley badge beside Hodaya/Tehila's avatar on Welcome, Hub & World!
 *  - Pinnable & draggable stickers right on their Personal World stage (tap to bounce + cheer!)
 *  - Glowing Smiley charm flying with them in the 60-second 3D bonus game!
 */
export const SHOP_SMILEYS: ShopSmiley[] = [
  {
    id: 'smiley-heart-smile',
    name: 'לב מחייך מתוק',
    shape: 'heart',
    shapeLabelHe: 'צורת לב',
    faceEmoji: '😊',
    bgFrom: '#FDA4AF',
    bgTo: '#F43F5E',
    borderColor: '#FFF1F2',
    price: 30,
    cheerLine: 'איזה חיוך ממיס לבבות! 💖',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-star-wink',
    name: 'כוכב קורץ זוהר',
    shape: 'star',
    shapeLabelHe: 'צורת כוכב',
    faceEmoji: '😉',
    bgFrom: '#FDE047',
    bgTo: '#F59E0B',
    borderColor: '#FEF9C3',
    price: 35,
    cheerLine: 'את כוכבת אמיתית! ⭐',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-flower-happy',
    name: 'פרח שמח ופורח',
    shape: 'flower',
    shapeLabelHe: 'צורת פרח',
    faceEmoji: '🥰',
    bgFrom: '#F9A8D4',
    bgTo: '#DB2777',
    borderColor: '#FCE7F3',
    price: 40,
    cheerLine: 'פורחת ומאירה כמו אביב! 🌸',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-cloud-dream',
    name: 'ענן חולמני רך',
    shape: 'cloud',
    shapeLabelHe: 'צורת ענן',
    faceEmoji: '😌',
    bgFrom: '#7DD3FC',
    bgTo: '#38BDF8',
    borderColor: '#E0F2FE',
    price: 45,
    cheerLine: 'רגועה, חכמה ומתמידה! ☁️',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-sun-joy',
    name: 'שמש צוחקת',
    shape: 'sun',
    shapeLabelHe: 'צורת שמש',
    faceEmoji: '😄',
    bgFrom: '#FCD34D',
    bgTo: '#EA580C',
    borderColor: '#FFFBEB',
    price: 55,
    cheerLine: 'האור שלך מאיר את כל היום! ☀️',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-butterfly-giggle',
    name: 'פרפר חייכן',
    shape: 'butterfly',
    shapeLabelHe: 'צורת פרפר',
    faceEmoji: '🤗',
    bgFrom: '#C084FC',
    bgTo: '#EC4899',
    borderColor: '#FAF5FF',
    price: 65,
    cheerLine: 'עפה גבוה עם חיוך ענק! 🦋',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-heart-star-eyes',
    name: 'לב כוכבים בעיניים',
    shape: 'heart',
    shapeLabelHe: 'צורת לב',
    faceEmoji: '🤩',
    bgFrom: '#F472B6',
    bgTo: '#9333EA',
    borderColor: '#FDF2F8',
    price: 75,
    cheerLine: 'וואו! איזו הצלחה מדהימה! 🤩',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-ribbon-clever',
    name: 'מדליית חכמה',
    shape: 'ribbon',
    shapeLabelHe: 'צורת עיטור',
    faceEmoji: '🤓',
    bgFrom: '#34D399',
    bgTo: '#0D9488',
    borderColor: '#ECFDF5',
    price: 85,
    cheerLine: 'מוח מבריק ולב זהב! 🏅',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-flower-kiss',
    name: 'פרח תות מתוק',
    shape: 'flower',
    shapeLabelHe: 'צורת פרח',
    faceEmoji: '😘',
    bgFrom: '#FB7185',
    bgTo: '#E11D48',
    borderColor: '#FFF1F2',
    price: 95,
    cheerLine: 'כל הכבוד על ההשקעה! 🌺',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-sparkle-angel',
    name: 'ניצוץ מלאכי',
    shape: 'sparkle',
    shapeLabelHe: 'צורת ניצוץ',
    faceEmoji: '😇',
    bgFrom: '#A5B4FC',
    bgTo: '#6366F1',
    borderColor: '#EEF2FF',
    price: 110,
    cheerLine: 'מידות טובות וחיוך מבורך! ✨',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-diamond-cool',
    name: 'יהלום בטוחה בעצמה',
    shape: 'diamond',
    shapeLabelHe: 'צורת יהלום',
    faceEmoji: '😎',
    bgFrom: '#22D3EE',
    bgTo: '#2563EB',
    borderColor: '#ECFEFF',
    price: 130,
    cheerLine: 'שום תרגיל לא עוצר אותך! 💎',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-star-party',
    name: 'כוכב חגיגה',
    shape: 'star',
    shapeLabelHe: 'צורת כוכב',
    faceEmoji: '🥳',
    bgFrom: '#FBBF24',
    bgTo: '#DB2777',
    borderColor: '#FEF3C7',
    price: 145,
    cheerLine: 'חוגגים עוד יום של הצלחות! 🥳',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-cloud-rainbow',
    name: 'ענן לבבות קסום',
    shape: 'cloud',
    shapeLabelHe: 'צורת ענן',
    faceEmoji: '😍',
    bgFrom: '#F0ABFC',
    bgTo: '#8B5CF6',
    borderColor: '#FDF4FF',
    price: 165,
    cheerLine: 'איזה כיף לאסוף סמיילים! 🌈',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-butterfly-royal',
    name: 'פרפר זהב אגדי',
    shape: 'butterfly',
    shapeLabelHe: 'צורת פרפר',
    faceEmoji: '🌟',
    bgFrom: '#FDE047',
    bgTo: '#D97706',
    borderColor: '#FEFCE8',
    price: 190,
    cheerLine: 'פרפר נדיר במיוחד לשמורה שלך! 🦋✨',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-diamond-aurora',
    name: 'יהלום הזוהר הצפוני',
    shape: 'diamond',
    shapeLabelHe: 'צורת יהלום',
    faceEmoji: '💖',
    bgFrom: '#6EE7B7',
    bgTo: '#7C3AED',
    borderColor: '#F0FDFA',
    price: 215,
    cheerLine: 'אבן חן נדירה של מתמידה אמיתית! 💠',
    allowedChildren: ['hodaya', 'tehila'],
  },
  {
    id: 'smiley-crown-queen',
    name: 'כתר מלכת החיוכים (אגדי!)',
    shape: 'crown',
    shapeLabelHe: 'צורת כתר',
    faceEmoji: '👑',
    bgFrom: '#FDE047',
    bgTo: '#EA580C',
    borderColor: '#FFFBEB',
    price: 240,
    cheerLine: 'מלכת הסמיילים וההתמדה של אור לדעת! 👑✨',
    allowedChildren: ['hodaya', 'tehila'],
  },
];

export const SMILEY_ALBUM_MILESTONES = [
  { count: 4, bonusCoins: 25, label: 'אספנית מתחילה (+25 🪙 + מדליה!)' },
  { count: 8, bonusCoins: 45, label: 'אספנית חצי אלבום (+45 🪙!)' },
  { count: 12, bonusCoins: 75, label: 'כוכבת הסמיילים (+75 🪙!)' },
  { count: 16, bonusCoins: 120, label: '👑 אלבום מלא! (+120 🪙!)' },
] as const;

export function getSmileysForChild(childId: ChildId): ShopSmiley[] {
  return SHOP_SMILEYS.filter((s) => s.allowedChildren.includes(childId));
}

export function getSmileyById(id?: string): ShopSmiley | null {
  if (!id) return null;
  return SHOP_SMILEYS.find((s) => s.id === id) || null;
}

export function getItemSpeechForChild(item: WorldItem, child: ChildProfile): string {
  const line = item.speechLines[Math.floor(Math.random() * item.speechLines.length)] || item.name;
  return resolveGenderedHebrew(
    child.gender === 'female' ? line.replace('ברוך הבא', 'ברוכה הבאה') : line,
    child.gender
  );
}

export type GameUpgradeKey = 'magnet' | 'shield' | 'speed' | 'multiplier';

export interface GameUpgradeDef {
  key: GameUpgradeKey;
  icon: string;
  name: string;
  desc: string;
  levelLabels: [string, string, string];
  costs: [number, number, number];
}

export const GAME_UPGRADES_CATALOG: GameUpgradeDef[] = [
  {
    key: 'magnet',
    icon: '🧲',
    name: 'מגנט כוכבים',
    desc: 'מושך אליך אוטומטית כוכבים, פרחים ובועות סמוכות במהלך משחק ה-60 שניות!',
    levelLabels: ['טווח קרוב (95px)', 'טווח בינוני (150px)', 'מגנט-על (210px)!'],
    costs: [55, 130, 240],
  },
  {
    key: 'shield',
    icon: '🛡️',
    name: 'מגן אור',
    desc: 'חוסם אסטרואידים או ענני סערה בלי לאבד ניקוד או רצף! (לתהילה: מוסיף בועות זהב נדירות!)',
    levelLabels: ['+1 מגן אור', '+2 מגני אור', '+3 מגני אור (בלתי מנוצח!)'],
    costs: [60, 140, 250],
  },
  {
    key: 'speed',
    icon: '⚡',
    name: 'מהירות טורבו',
    desc: 'מאיץ את התנועה במשחק התלת-ממדי ומאפשר לתפוס כוכבים נדירים בזמן!',
    levelLabels: ['+18% זריזות', '+35% זריזות', '+52% זריזות טורבו!'],
    costs: [50, 120, 220],
  },
  {
    key: 'multiplier',
    icon: '✨',
    name: 'מכפיל ניקוד',
    desc: 'מגדיל את מספר הנקודות שמקבלים על כל כוכב, טבעת אור ובועה במשחק!',
    levelLabels: ['×1.25 ניקוד', '×1.50 ניקוד', '×1.85 ניקוד אגדי!'],
    costs: [75, 165, 300],
  },
];

export interface HeroGamePerk {
  label: string;
  bonusShield?: number;
  bonusMagnet?: number;
  bonusMult?: number;
  bonusSpeed?: number;
  bonusLaserRate?: number;
}

export const HERO_GAME_PERKS: Record<string, HeroGamePerk> = {
  // Eliav heroes (strictly 60s game — heroes power shields, magnet, laser fire-rate & multiplier!)
  'hero-shabbat': { label: '🛡️ +1 מגן אור תלת-ממדי', bonusShield: 1 },
  'hero-detective': { label: '🧲 מגנט כוכבים מובנה (+55px)', bonusMagnet: 55 },
  'hero-eliav-inventor': { label: '⚡ +22% זריזות טורבו לחללית', bonusSpeed: 0.22 },
  'hero-navigator': { label: '🔫 תותח לייזר מהיר (+35% קצב ירי)', bonusLaserRate: 0.35 },
  'hero-eliav-astro': { label: '✨ ×1.30 מכפיל ניקוד שביטים', bonusMult: 0.3 },
  'hero-captain': { label: '👑 כוח-על: +1 מגן, לייזר טורבו ו-×1.35 ניקוד!', bonusShield: 1, bonusLaserRate: 0.4, bonusMult: 0.35 },
  // Hodaya heroes
  'hero-chessed': { label: '🛡️ +1 הילת הגנה מענני סערה', bonusShield: 1 },
  'hero-inventor': { label: '🧲 מגנט פרפרים וטבעות אור (+55px)', bonusMagnet: 55 },
  'hero-hodaya-detective': { label: '⚡ +22% זריזות מעוף בעמק', bonusSpeed: 0.22 },
  'hero-hodaya-navigator': { label: '🌈 +25% סיכוי לטבעות קשת נדירות', bonusMult: 0.25 },
  'hero-hodaya-artist': { label: '✨ ×1.30 מכפיל ניקוד פרחים זוהרים', bonusMult: 0.3 },
  'hero-hodaya-captain': { label: '👑 כוח-על: +1 הגנה, מגנט ו-×1.35 ניקוד!', bonusShield: 1, bonusMagnet: 45, bonusMult: 0.35 },
  // Tehila heroes
  'hero-tehila-butterfly': { label: '🧲 מושכת בועות קסם קרובות!', bonusMagnet: 65 },
  'hero-tehila-letters': { label: '✨ עוד נקודות על כל כוכב!', bonusMult: 0.25 },
  'hero-tehila-painter': { label: '🌈 בועות קשת מיוחדות +×1.25 ניקוד!', bonusMult: 0.25 },
  'hero-tehila-shabbat': { label: '⚡ תפיסה סופר מהירה!', bonusSpeed: 0.25 },
  'hero-tehila-rainbow': { label: '👑 נסיכת הגן: מגנט קשת ו-×1.35 ניקוד!', bonusMagnet: 75, bonusMult: 0.35 },
};

export function getHeroGamePerk(avatarId: string): HeroGamePerk | null {
  return HERO_GAME_PERKS[avatarId] || null;
}

