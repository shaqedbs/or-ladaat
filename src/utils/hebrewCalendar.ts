/**
 * Exact, 100% offline Israeli School-Year & Hebrew Calendar engine powered by built-in ICU Intl ('he-IL-u-ca-hebrew').
 * Handles Sep 1 – Jun 30 school year windows, exact Shabbat & Israeli Mamad school holidays for ANY year,
 * plus optional independent/summer exam mode!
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

const GREG_MONTH_FMT = new Intl.DateTimeFormat('he-IL', {
  month: 'long',
  year: 'numeric',
});

export function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function dateToIsoLocal(d: Date): string {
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

/** Normalize ICU Hebrew month spelling variants across Chrome/Electron/Android */
function normHebMonth(m: string): string {
  const clean = m.replace(/["״׳']/g, '').trim();
  if (clean.includes('תשרי')) return 'tishrei';
  if (clean.includes('חשון') || clean.includes('חשוון')) return 'cheshvan';
  if (clean.includes('כסלו') || clean.includes('כסליו')) return 'kislev';
  if (clean.includes('טבת')) return 'tevet';
  if (clean.includes('שבט')) return 'shevat';
  if (clean.includes('אדר') && (clean.includes('ב') || clean.includes('2') || clean.includes('שני'))) return 'adar2';
  if (clean.includes('אדר') && (clean.includes('א') || clean.includes('1') || clean.includes('ראשון'))) return 'adar1';
  if (clean.includes('אדר')) return 'adar';
  if (clean.includes('ניסן')) return 'nisan';
  if (clean.includes('אייר') || clean.includes('איר')) return 'iyar';
  if (clean.includes('סיון') || clean.includes('סיוון')) return 'sivan';
  if (clean.includes('תמוז')) return 'tammuz';
  if (clean.includes('אב')) return 'av';
  if (clean.includes('אלול')) return 'elul';
  return clean;
}

/** Check if a given Hebrew year has 29-day Kislev (making 8th day of Hanukkah fall on 3 Tevet) */
function isKislevShortForDate(d: Date): boolean {
  // Walk back up to 10 days from Tevet 3 to check if Kislev 30 existed
  for (let back = 1; back <= 4; back++) {
    const prev = new Date(d.getTime() - back * 86400000);
    const hp = getHebrewDateParts(dateToIsoLocal(prev));
    if (normHebMonth(hp.monthName) === 'kislev' && hp.day === 30) {
      return false;
    }
  }
  return true;
}

/** Exact Israeli Independence Day (Yom HaAtzmaut) day-of-Iyar with official Shabbat shift rules */
function isIsraeliIndependenceDay(d: Date, hDay: number, mKey: string): boolean {
  if (mKey !== 'iyar' || hDay < 3 || hDay > 6) return false;
  // Find weekday of 5 Iyar in this same month
  const diffTo5 = 5 - hDay;
  const fifth = new Date(d.getTime() + diffTo5 * 86400000);
  const w5 = fifth.getDay(); // 0=Sun..6=Sat
  let actualDay = 5;
  if (w5 === 6) actualDay = 3; // Shabbat -> Thursday 3 Iyar
  else if (w5 === 5) actualDay = 4; // Friday -> Thursday 4 Iyar
  else if (w5 === 1) actualDay = 6; // Monday -> Tuesday 6 Iyar (modern Israeli law)
  return hDay === actualDay;
}

/**
 * Returns the reason a date cannot be selected as a school exam day, or null if it's a valid study/exam day!
 * Blocks:
 * - Shabbat (ALWAYS blocked!)
 * - All Israeli Ministry of Education (Mamad) holidays & breaks (Rosh Hashanah, Yom Kippur + Sukkot break,
 *   Hanukkah, Purim, Pesach break, Yom HaAtzmaut, Lag BaOmer, Shavuot)
 * - Summer vacation (July 1 – August 31) unless allowSummer === true!
 */
export function getExamDateBlockReason(iso: string, allowSummer = false): string | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'תאריך לא תקין';
  const d = parseIsoLocal(iso);
  const weekday = d.getDay();
  if (weekday === 6) return 'שבת';

  const gregMonth = d.getMonth() + 1; // 1..12
  if (!allowSummer && (gregMonth === 7 || gregMonth === 8)) {
    return 'חופשת קיץ';
  }

  const h = getHebrewDateParts(iso);
  const mKey = normHebMonth(h.monthName);

  // Rosh Hashanah eve & Rosh Hashanah
  if (mKey === 'elul' && h.day === 29) return 'ערב ר״ה';
  if (mKey === 'tishrei' && (h.day === 1 || h.day === 2)) return 'ראש השנה';

  // Yom Kippur through Isru Chag Sukkot (Israeli school vacation!)
  if (mKey === 'tishrei' && h.day === 9) return 'ערב יוה״כ';
  if (mKey === 'tishrei' && h.day === 10) return 'יום כיפור';
  if (mKey === 'tishrei' && h.day >= 11 && h.day <= 14) return 'חופשת סוכות';
  if (mKey === 'tishrei' && h.day >= 15 && h.day <= 21) return 'סוכות';
  if (mKey === 'tishrei' && h.day === 22) return 'שמחת תורה';
  if (mKey === 'tishrei' && h.day === 23) return 'אסרו חג';

  // Hanukkah (Israeli school break: 25 Kislev through 2/3 Tevet)
  if (mKey === 'kislev' && h.day >= 25) return 'חנוכה';
  if (mKey === 'tevet' && h.day <= 2) return 'חנוכה';
  if (mKey === 'tevet' && h.day === 3 && isKislevShortForDate(d)) return 'חנוכה';

  // Purim (Adar in regular years, Adar II in leap years)
  if ((mKey === 'adar' || mKey === 'adar2') && (h.day === 14 || h.day === 15)) return 'פורים';
  if ((mKey === 'adar' || mKey === 'adar2') && h.day === 16 && weekday === 0) return 'שושן פורים';

  // Pesach school vacation (7–22 Nisan)
  if (mKey === 'nisan' && h.day >= 7 && h.day <= 14) return 'חופשת פסח';
  if (mKey === 'nisan' && h.day >= 15 && h.day <= 21) return 'פסח';
  if (mKey === 'nisan' && h.day === 22) return 'אסרו חג';

  // Yom HaAtzmaut & Lag BaOmer
  if (isIsraeliIndependenceDay(d, h.day, mKey)) return 'יום העצמאות';
  if (mKey === 'iyar' && h.day === 18) return 'ל״ג בעומר';

  // Shavuot (5–7 Sivan)
  if (mKey === 'sivan' && h.day === 5) return 'ערב שבועות';
  if (mKey === 'sivan' && h.day === 6) return 'שבועות';
  if (mKey === 'sivan' && h.day === 7) return 'אסרו חג';

  // Tisha B'Av (important even during summer independent mode!)
  if (mKey === 'av' && (h.day === 9 || (h.day === 10 && weekday === 0))) return 'תשעה באב';

  return null;
}

export interface SchoolYearInfo {
  startYear: number;
  endYear: number;
  startIso: string;
  endIso: string;
  hebrewYearHeb: string;
  label: string;
}

export function getSchoolYearInfo(startYear: number): SchoolYearInfo {
  const endYear = startYear + 1;
  const startIso = `${startYear}-09-01`;
  const endIso = `${endYear}-06-30`;
  // October 15 is always safely inside the new Hebrew year for this school year!
  const heb = getHebrewDateParts(`${startYear}-10-15`);
  return {
    startYear,
    endYear,
    startIso,
    endIso,
    hebrewYearHeb: heb.yearHeb,
    label: `שנת הלימודים ${heb.yearHeb} (${startYear}–${endYear})`,
  };
}

export function getDefaultSchoolYearStartYear(): number {
  const now = new Date();
  return now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
}

export interface ExamCalendarDay {
  iso: string;
  gregDay: number;
  gregMonth: number;
  hebrewDay: number;
  hebrewDayHeb: string;
  hebrewMonth: string;
  weekday: number; // 0 = Sun ... 6 = Sat
  disabled: boolean;
  blockReason: string | null;
}

export interface ExamCalendarMonth {
  key: string;
  label: string;
  subLabel: string;
  days: ExamCalendarDay[];
}

function getExamRangeStartDate(schoolYearStartYear: number, allowSummer: boolean): Date {
  if (allowSummer) {
    const now = new Date();
    // During July-August of the upcoming schoolYearStartYear, include the current summer vacation (Jul 1)!
    if (now.getFullYear() === schoolYearStartYear && (now.getMonth() === 6 || now.getMonth() === 7)) {
      return new Date(schoolYearStartYear, 6, 1, 12, 0, 0);
    }
  }
  return new Date(schoolYearStartYear, 8, 1, 12, 0, 0); // Sep 1
}

/**
 * Generates exact calendar months for the Exam Picker:
 * - School mode: strictly Sep 1 {startYear} – Jun 30 {startYear+1} (NO summer vacation!)
 * - Independent/Summer mode: includes current Jul–Aug if currently in summer + Sep 1 {startYear} – Aug 31 {startYear+1}
 * Supports BOTH Hebrew-month view and Gregorian-month view with parallel dates on every cell!
 */
export function getExamCalendarMonths(
  schoolYearStartYear: number,
  mode: 'hebrew' | 'gregorian',
  allowSummer: boolean
): ExamCalendarMonth[] {
  const startDate = getExamRangeStartDate(schoolYearStartYear, allowSummer);
  const endDate = allowSummer
    ? new Date(schoolYearStartYear + 1, 7, 31, 12, 0, 0) // Aug 31
    : new Date(schoolYearStartYear + 1, 5, 30, 12, 0, 0); // Jun 30

  const groups = new Map<string, ExamCalendarMonth>();

  for (let d = new Date(startDate.getTime()); d <= endDate; d = new Date(d.getTime() + 86400000)) {
    const iso = dateToIsoLocal(d);
    const h = getHebrewDateParts(iso);
    const blockReason = getExamDateBlockReason(iso, allowSummer);
    const dayObj: ExamCalendarDay = {
      iso,
      gregDay: d.getDate(),
      gregMonth: d.getMonth() + 1,
      hebrewDay: h.day,
      hebrewDayHeb: h.dayHeb,
      hebrewMonth: h.monthName,
      weekday: d.getDay(),
      disabled: Boolean(blockReason),
      blockReason,
    };

    const key =
      mode === 'hebrew'
        ? `${h.year}-${h.monthName}`
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    let grp = groups.get(key);
    if (!grp) {
      const label = mode === 'hebrew' ? `${h.monthName} ${h.yearHeb}` : GREG_MONTH_FMT.format(d);
      grp = { key, label, subLabel: '', days: [] };
      groups.set(key, grp);
    }
    grp.days.push(dayObj);
  }

  // Compute helpful parallel sub-label for each month (e.g. "ספטמבר–אוקטובר 2026" or "תשרי–חשוון תשפ״ז")
  for (const grp of groups.values()) {
    if (grp.days.length === 0) continue;
    const first = grp.days[0];
    const last = grp.days[grp.days.length - 1];
    if (mode === 'hebrew') {
      const m1 = GREG_MONTH_FMT.format(parseIsoLocal(first.iso));
      const m2 = GREG_MONTH_FMT.format(parseIsoLocal(last.iso));
      grp.subLabel = m1 === m2 ? m1 : `${m1} – ${m2}`;
    } else {
      grp.subLabel =
        first.hebrewMonth === last.hebrewMonth
          ? first.hebrewMonth
          : `${first.hebrewMonth} – ${last.hebrewMonth}`;
    }
  }

  return Array.from(groups.values());
}

/** Finds the nearest valid exam date inside the active school year (never Shabbat, holiday, or summer in school mode!) */
export function getNextValidExamDateIso(
  schoolYearStartYear: number,
  allowSummer = false,
  minDaysAhead = 4
): string {
  const startDate = getExamRangeStartDate(schoolYearStartYear, allowSummer);
  const startIso = dateToIsoLocal(startDate);
  const endIso = allowSummer ? `${schoolYearStartYear + 1}-08-31` : `${schoolYearStartYear + 1}-06-30`;
  const endDate = parseIsoLocal(endIso);

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const candidate = new Date(today.getTime() + minDaysAhead * 86400000);

  if (candidate > endDate && today <= endDate) {
    // Late June: search forward from today up to endDate, or walk backwards from endDate (never jump 10 months into the past!)
    for (let d = new Date(today.getTime()); d <= endDate; d = new Date(d.getTime() + 86400000)) {
      const iso = dateToIsoLocal(d);
      if (!getExamDateBlockReason(iso, allowSummer)) return iso;
    }
    for (let d = new Date(endDate.getTime()); d >= startDate; d = new Date(d.getTime() - 86400000)) {
      const iso = dateToIsoLocal(d);
      if (!getExamDateBlockReason(iso, allowSummer)) return iso;
    }
  }

  let probe =
    candidate < startDate
      ? new Date(startDate.getTime())
      : candidate > endDate
        ? new Date(startDate.getTime())
        : candidate;

  for (let i = 0; i < 60 && probe <= endDate; i++) {
    const iso = dateToIsoLocal(probe);
    if (!getExamDateBlockReason(iso, allowSummer)) return iso;
    probe = new Date(probe.getTime() + 86400000);
  }

  // Fallback walk from start of school year
  for (let d = new Date(startDate.getTime()); d <= endDate; d = new Date(d.getTime() + 86400000)) {
    const iso = dateToIsoLocal(d);
    if (!getExamDateBlockReason(iso, allowSummer)) return iso;
  }
  return startIso;
}

export function isDateInSchoolYearRange(iso: string, schoolYearStartYear: number, allowSummer: boolean): boolean {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const startIso = dateToIsoLocal(getExamRangeStartDate(schoolYearStartYear, allowSummer));
  const endIso = allowSummer ? `${schoolYearStartYear + 1}-08-31` : `${schoolYearStartYear + 1}-06-30`;
  return iso >= startIso && iso <= endIso && !getExamDateBlockReason(iso, allowSummer);
}

/** Legacy helper kept for compatibility */
export interface HebrewMonthGroup {
  key: string;
  monthName: string;
  year: number;
  yearHeb: string;
  label: string;
  days: { day: number; dayHeb: string; iso: string }[];
}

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
