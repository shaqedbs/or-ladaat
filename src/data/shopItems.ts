import type { ThemeId } from '../types';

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
  category: 'portrait' | 'animal' | 'nature' | 'space';
  price: number;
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
  category: 'nature' | 'space' | 'israel';
  price: number;
  emoji: string;
  defaultX: number;
  defaultY: number;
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
    price: 60,
    previewColors: ['#1F558A', '#C7891C', '#F6EFE0'],
  },
  {
    id: 'ocean-breeze',
    name: 'בריזת הים התיכון',
    desc: 'טורקיז צלול, תכלת רגוע וחול זהוב',
    price: 75,
    previewColors: ['#0E7A8E', '#E28730', '#E8F5F7'],
  },
  {
    id: 'desert-sunset',
    name: 'שקיעה בנגב ובעין גדי',
    desc: 'חמרה חמימה, זית רענן וכתום מדברי',
    price: 90,
    previewColors: ['#B8522E', '#4E7A4B', '#D68E23'],
  },
  {
    id: 'starry-calm',
    name: 'לילה כוכבי רגוע',
    desc: 'כחול לילה עמוק ונעים לעיניים עם כוכבי זהב',
    price: 110,
    previewColors: ['#132234', '#3FA6BE', '#F0B642'],
  },
];

export const SHOP_AVATARS: ShopAvatar[] = [
  { id: 'portrait-eliav', name: 'חוקר הכוכבים (אליאב)', category: 'portrait', price: 0 },
  { id: 'portrait-hodaya', name: 'חוקרת הטבע (הודיה)', category: 'portrait', price: 0 },
  { id: 'portrait-tehila', name: 'חוקרת האותיות (תהילה)', category: 'portrait', price: 0 },
  { id: 'owl', name: 'ינשוף חכם', category: 'animal', price: 0 },
  { id: 'lion', name: 'גור אריות אמיץ', category: 'animal', price: 0 },
  { id: 'deer', name: 'צבי ארץ-ישראלי', category: 'animal', price: 0 },
  { id: 'rocket', name: 'חללית גילוי', category: 'space', price: 0 },
  { id: 'butterfly', name: 'פרפר אביבי', category: 'nature', price: 0 },
  { id: 'dolphin', name: 'דולפין סקרן', category: 'animal', price: 45 },
  { id: 'eagle', name: 'נשר הגולן', category: 'animal', price: 55 },
  { id: 'compass', name: 'מצפן הזהב', category: 'space', price: 50 },
  { id: 'olive-dove', name: 'יונת השלום ועלה זית', category: 'nature', price: 65 },
  { id: 'planet', name: 'כוכב שבתאי', category: 'space', price: 70 },
  { id: 'fox', name: 'שועל המדבר', category: 'animal', price: 60 },
  { id: 'lantern', name: 'פנס אור לדעת', category: 'nature', price: 80 },
];

export const SHOP_FRAMES: ShopFrame[] = [
  { id: 'frame-classic', name: 'מסגרת קלאסית', price: 0, borderStyle: '3px solid var(--primary)' },
  { id: 'frame-gold', name: 'עיטור זהב ירושלמי', price: 50, borderStyle: '4px solid #E0A31C' },
  { id: 'frame-emerald', name: 'עלי זית רעננים', price: 65, borderStyle: '4px solid #2E9E6E' },
  { id: 'frame-starlight', name: 'הילת כוכבים', price: 95, borderStyle: '4px double #3FA6BE' },
];

export const WORLD_ITEMS: WorldItem[] = [
  { id: 'world-olive', name: 'עץ זית עתיק', category: 'israel', price: 0, emoji: '🫒', defaultX: 18, defaultY: 66 },
  { id: 'world-telescope', name: 'טלסקופ כוכבים', category: 'space', price: 0, emoji: '🔭', defaultX: 74, defaultY: 64 },
  { id: 'world-flowers', name: 'ערוגת כלניות ופרחים', category: 'nature', price: 0, emoji: '🌺', defaultX: 66, defaultY: 74 },
  { id: 'world-arch', name: 'קשת אבן ירושלמית', category: 'israel', price: 45, emoji: '🏛️', defaultX: 48, defaultY: 58 },
  { id: 'world-rocket', name: 'חללית מחקר', category: 'space', price: 55, emoji: '🚀', defaultX: 82, defaultY: 28 },
  { id: 'world-deer', name: 'צבי מטייל', category: 'nature', price: 50, emoji: '🦌', defaultX: 34, defaultY: 72 },
  { id: 'world-books', name: 'ספריית גן פתוחה', category: 'israel', price: 60, emoji: '📚', defaultX: 56, defaultY: 72 },
  { id: 'world-palm', name: 'עץ תמר מהנגב', category: 'israel', price: 40, emoji: '🌴', defaultX: 84, defaultY: 66 },
  { id: 'world-butterfly', name: 'להקת פרפרים', category: 'nature', price: 35, emoji: '🦋', defaultX: 30, defaultY: 36 },
  { id: 'world-moon', name: 'ירח וכוכבים מאירים', category: 'space', price: 70, emoji: '🌙', defaultX: 20, defaultY: 20 },
  { id: 'world-tent', name: 'אוהל טיול וגילוי', category: 'nature', price: 65, emoji: '⛺', defaultX: 42, defaultY: 68 },
  { id: 'world-rainbow', name: 'קשת בענן', category: 'nature', price: 85, emoji: '🌈', defaultX: 52, defaultY: 22 },
  { id: 'world-lighthouse', name: 'מגדלור הדעת', category: 'israel', price: 95, emoji: '🗼', defaultX: 14, defaultY: 50 },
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
];
