import React, { useEffect, useMemo, useState } from 'react';
import { formatHebrewDate } from '../utils/hebrew';
import {
  formatHebrewCalendarDate,
  getDefaultSchoolYearStartYear,
  getExamCalendarMonths,
  getNextValidExamDateIso,
  getSchoolYearInfo,
  isDateInSchoolYearRange,
} from '../utils/hebrewCalendar';

interface HebrewDateInputProps {
  valueIso: string;
  onChangeIso: (iso: string) => void;
  schoolYearStartYear?: number;
  allowSummer?: boolean;
  label?: string;
}

const WEEKDAY_HEADERS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

export const HebrewDateInput: React.FC<HebrewDateInputProps> = ({
  valueIso,
  onChangeIso,
  schoolYearStartYear = getDefaultSchoolYearStartYear(),
  allowSummer = false,
  label = 'תאריך המבחן',
}) => {
  const [calendarMode, setCalendarMode] = useState<'hebrew' | 'gregorian'>('hebrew');

  const schoolInfo = useMemo(() => getSchoolYearInfo(schoolYearStartYear), [schoolYearStartYear]);
  const months = useMemo(
    () => getExamCalendarMonths(schoolYearStartYear, calendarMode, allowSummer),
    [schoolYearStartYear, calendarMode, allowSummer]
  );

  // Auto-snap to a valid school/exam day if the active school year or summer toggle changed!
  useEffect(() => {
    if (!isDateInSchoolYearRange(valueIso, schoolYearStartYear, allowSummer)) {
      const nextValid = getNextValidExamDateIso(schoolYearStartYear, allowSummer, 4);
      if (nextValid !== valueIso) {
        onChangeIso(nextValid);
      }
    }
  }, [valueIso, schoolYearStartYear, allowSummer, onChangeIso]);

  const activeMonth = useMemo(() => {
    return months.find((m) => m.days.some((d) => d.iso === valueIso)) || months[0];
  }, [months, valueIso]);

  const [prevActiveKey, setPrevActiveKey] = useState<string>(activeMonth?.key || '');
  const [viewingMonthKey, setViewingMonthKey] = useState<string>(activeMonth?.key || '');

  if (activeMonth?.key && activeMonth.key !== prevActiveKey) {
    setPrevActiveKey(activeMonth.key);
    setViewingMonthKey(activeMonth.key);
  }

  const displayedMonth = months.find((m) => m.key === viewingMonthKey) || activeMonth || months[0];
  const leadingBlanks = displayedMonth?.days[0]?.weekday ?? 0;

  return (
    <div className="hebrew-date-picker school-calendar-picker">
      <div className="hebrew-date-header">
        <span className="field-title">{label}</span>
        <div className="mini-toggle-group">
          <button
            type="button"
            className={`mini-toggle-btn ${calendarMode === 'hebrew' ? 'active' : ''}`}
            onClick={() => {
              setCalendarMode('hebrew');
              setViewingMonthKey('');
            }}
          >
            ✡️ עברי
          </button>
          <button
            type="button"
            className={`mini-toggle-btn ${calendarMode === 'gregorian' ? 'active' : ''}`}
            onClick={() => {
              setCalendarMode('gregorian');
              setViewingMonthKey('');
            }}
          >
            📆 לועזי
          </button>
        </div>
      </div>

      <div className="school-cal-meta-strip">
        <span className="school-year-badge">
          {allowSummer
            ? `☀️ כולל חופשת קיץ (${schoolInfo.hebrewYearHeb})`
            : `🏫 ${schoolInfo.label} (1.9 – 30.6)`}
        </span>
        <span className="school-holiday-note">ללא שבתות וחגי בית ספר</span>
      </div>

      {displayedMonth && (
        <div className="school-cal-nav">
          <select
            className="text-input school-cal-month-select"
            aria-label="בחירת חודש"
            value={displayedMonth.key}
            onChange={(e) => setViewingMonthKey(e.target.value)}
          >
            {months.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label} ({m.subLabel})
              </option>
            ))}
          </select>
        </div>
      )}

      {displayedMonth && (
        <div className="school-cal-grid-wrap">
          <div className="school-cal-weekdays">
            {WEEKDAY_HEADERS.map((wd, idx) => (
              <span key={wd} className={idx === 6 ? 'shabbat-col' : ''}>
                {wd}
              </span>
            ))}
          </div>
          <div className="school-cal-days">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <span key={`blank-${i}`} className="cal-day-blank" aria-hidden="true" />
            ))}
            {displayedMonth.days.map((d) => {
              const selected = d.iso === valueIso;
              const mainText = calendarMode === 'hebrew' ? d.hebrewDayHeb : String(d.gregDay);
              const subText = calendarMode === 'hebrew' ? `${d.gregDay}/${d.gregMonth}` : d.hebrewDayHeb;
              return (
                <button
                  key={d.iso}
                  type="button"
                  disabled={d.disabled}
                  className={`cal-day-cell ${selected ? 'selected' : ''} ${d.weekday === 6 ? 'is-shabbat' : ''} ${
                    d.disabled && d.weekday !== 6 ? 'is-holiday' : ''
                  }`}
                  title={
                    d.disabled
                      ? `${formatHebrewCalendarDate(d.iso)} (${formatHebrewDate(d.iso)}) — ${d.blockReason} (אין מבחנים)`
                      : `${formatHebrewCalendarDate(d.iso)} · ${formatHebrewDate(d.iso)}`
                  }
                  onClick={() => onChangeIso(d.iso)}
                >
                  <strong className="cal-day-main">{mainText}</strong>
                  <small className="cal-day-sub">{d.blockReason ? d.blockReason : subText}</small>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="hebrew-date-preview">
        📅 <strong>{formatHebrewCalendarDate(valueIso)}</strong> · ({formatHebrewDate(valueIso)})
      </div>
    </div>
  );
};
