/**
 * Exact, 100% offline Hebrew Calendar utilities powered by built-in ICU Intl ('he-IL-u-ca-hebrew').
 * Works cleanly in Chrome, Electron, and Android WebView without external packages.
 */

export interface HebrewDateParts {
  day: number;
  dayHeb: string;
  monthName: string;
  year: number;
  yearHeb: string;
  formatted: string;
}

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];

export function toHebrewLetters(num: number): string {
  const n = Math.max(1, Math.floor(num)) % 1000;
  const h = Math.floor(n / 100);
  const rem = n % 100;
  let res = HUNDREDS[h] || '';
  if (rem === 15) {
    res += 'טו';
  } else if (rem === 16) {
    res += 'טז';
  } else {
    res += (TENS[Math.floor(rem / 10)] || '') + (ONES[rem % 10] || '');
  }
  if (res.length === 1) return `${res}׳`;
  return `${res.slice(0, -1)}״${res.slice(-1)}`;
}

const HEB_PARTS_FMT = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

function dateToIsoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getHebrewDateParts(iso: string): HebrewDateParts {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return {
      day: 1,
      dayHeb: 'א׳',
      monthName: 'תשרי',
      year: 5787,
      yearHeb: 'תשפ״ז',
      formatted: '',
    };
  }
  const d = parseIsoLocal(iso);
  const parts = HEB_PARTS_FMT.formatToParts(d);
  let day = 1;
  let monthName = 'תשרי';
  let year = 5787;
  for (const p of parts) {
    if (p.type === 'day') day = parseInt(p.value, 10) || 1;
    else if (p.type === 'month') monthName = p.value.replace(/^ב/, '').trim();
    else if (p.type === 'year') year = parseInt(p.value, 10) || 5787;
  }
  const dayHeb = toHebrewLetters(day);
  const yearHeb = toHebrewLetters(year);
  return {
    day,
    dayHeb,
    monthName,
    year,
    yearHeb,
    formatted: `${dayHeb} ב${monthName} ${yearHeb}`,
  };
}

export function formatHebrewCalendarDate(iso: string): string {
  return getHebrewDateParts(iso).formatted;
}

export interface HebrewMonthGroup {
  key: string;
  monthName: string;
  year: number;
  yearHeb: string;
  label: string;
  days: { day: number; dayHeb: string; iso: string }[];
}

/**
 * Generates exact Hebrew months & days for the next ~13 months starting from today
 * so parents and children can pick any upcoming exam date natively in the Hebrew calendar!
 */
export function getUpcomingHebrewMonths(daysAhead = 385): HebrewMonthGroup[] {
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const groups = new Map<string, HebrewMonthGroup>();

  for (let i = 0; i <= daysAhead; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const iso = dateToIsoLocal(d);
    const h = getHebrewDateParts(iso);
    const key = `${h.year}-${h.monthName}`;
    let grp = groups.get(key);
    if (!grp) {
      grp = {
        key,
        monthName: h.monthName,
        year: h.year,
        yearHeb: h.yearHeb,
        label: `${h.monthName} ${h.yearHeb}`,
        days: [],
      };
      groups.set(key, grp);
    }
    grp.days.push({ day: h.day, dayHeb: h.dayHeb, iso });
  }

  return Array.from(groups.values());
}
