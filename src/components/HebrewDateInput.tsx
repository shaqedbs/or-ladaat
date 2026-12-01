import React, { useMemo, useState } from 'react';
import { formatHebrewDate } from '../utils/hebrew';
import { formatHebrewCalendarDate, getHebrewDateParts, getUpcomingHebrewMonths } from '../utils/hebrewCalendar';

interface HebrewDateInputProps {
  valueIso: string;
  onChangeIso: (iso: string) => void;
  label?: string;
}

export const HebrewDateInput: React.FC<HebrewDateInputProps> = ({
  valueIso,
  onChangeIso,
  label = 'תאריך המבחן',
}) => {
  const [calendarMode, setCalendarMode] = useState<'hebrew' | 'gregorian'>('hebrew');
  const months = useMemo(() => getUpcomingHebrewMonths(380), []);

  const currentHeb = useMemo(() => getHebrewDateParts(valueIso), [valueIso]);
  const selectedMonth =
    months.find((m) => m.year === currentHeb.year && m.monthName === currentHeb.monthName) || months[0];

  const handleMonthChange = (monthKey: string) => {
    const grp = months.find((m) => m.key === monthKey);
    if (!grp || grp.days.length === 0) return;
    const sameDay = grp.days.find((d) => d.day === currentHeb.day) || grp.days[0];
    onChangeIso(sameDay.iso);
  };

  return (
    <div className="hebrew-date-picker">
      <div className="hebrew-date-header">
        <span className="field-title">{label}</span>
        <div className="mini-toggle-group">
          <button
            type="button"
            className={`mini-toggle-btn ${calendarMode === 'hebrew' ? 'active' : ''}`}
            onClick={() => setCalendarMode('hebrew')}
          >
            ✡️ עברי
          </button>
          <button
            type="button"
            className={`mini-toggle-btn ${calendarMode === 'gregorian' ? 'active' : ''}`}
            onClick={() => setCalendarMode('gregorian')}
          >
            📆 לועזי
          </button>
        </div>
      </div>

      {calendarMode === 'hebrew' ? (
        <div className="hebrew-date-selects">
          <select
            className="text-input"
            aria-label="יום בחודש עברי"
            value={selectedMonth.days.find((d) => d.iso === valueIso)?.iso || selectedMonth.days[0]?.iso || valueIso}
            onChange={(e) => onChangeIso(e.target.value)}
          >
            {selectedMonth.days.map((d) => (
              <option key={d.iso} value={d.iso}>
                יום {d.dayHeb}
              </option>
            ))}
          </select>
          <select
            className="text-input"
            aria-label="חודש עברי"
            value={selectedMonth.key}
            onChange={(e) => handleMonthChange(e.target.value)}
          >
            {months.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <input
          type="date"
          className="text-input"
          value={valueIso}
          onChange={(e) => onChangeIso(e.target.value)}
          required
        />
      )}

      <div className="hebrew-date-preview">
        📅 {formatHebrewCalendarDate(valueIso)} · ({formatHebrewDate(valueIso)})
      </div>
    </div>
  );
};
