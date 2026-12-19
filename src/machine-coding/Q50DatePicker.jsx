// Q50. Reusable date picker
//
// Input:  <DatePicker value="2026-02-10" min="2026-02-05" onChange={setDate} />
//         open it and click 20
// Output: onChange('2026-02-20'), and the calendar closes
//         days before min are disabled
//
// Key points:
// - new Date(year, month + 1, 0).getDate() = number of days in the month
// - new Date(year, month, 1).getDay() = empty cells before day 1
// - Use 'YYYY-MM-DD' strings: no timezone bugs, and they compare with < and >
//   (date.toISOString() converts to UTC and can give the day before)
// Follow-up: arrow keys between days, as in the ARIA date picker pattern.
import { useRef, useState } from 'react';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const toISO = (y, m, d) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// The month to show first: the selected date's, or this month
function getInitialView(value) {
  if (value) {
    const [year, month] = value.split('-').map(Number);
    return { year, month: month - 1 }; // JS months start at 0
  }
  const today = new Date();
  return { year: today.getFullYear(), month: today.getMonth() };
}

function DatePicker({ value, onChange, min, max }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => getInitialView(value));
  const buttonRef = useRef(null);

  const openCalendar = () => {
    setView(getInitialView(value));
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    buttonRef.current.focus();
  };

  // Date handles overflow: month 12 becomes January of the next year
  const changeMonth = (delta) => {
    const d = new Date(view.year, view.month + delta, 1);
    setView({ year: d.getFullYear(), month: d.getMonth() });
  };

  const firstDay = new Date(view.year, view.month, 1);
  const blanks = firstDay.getDay();
  const dayCount = new Date(view.year, view.month + 1, 0).getDate();
  const title = firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div
      className="mc-popup-box"
      onKeyDown={(e) => e.key === 'Escape' && open && close()}
      // Close when focus leaves the whole component
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        ref={buttonRef}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openCalendar())}
      >
        📅 {value ?? 'Pick a date'}
      </button>
      {open && (
        <div className="mc-popup" role="dialog" aria-label="Choose date" tabIndex={-1}>
          <div className="mc-row" style={{ justifyContent: 'space-between' }}>
            <button aria-label="Previous month" onClick={() => changeMonth(-1)}>‹</button>
            <strong aria-live="polite">{title}</strong>
            <button aria-label="Next month" onClick={() => changeMonth(1)}>›</button>
          </div>
          <div className="mc-days">
            {WEEKDAYS.map((d) => (
              <small key={d}>{d}</small>
            ))}
            {Array.from({ length: blanks }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: dayCount }, (_, i) => {
              const iso = toISO(view.year, view.month, i + 1);
              return (
                <button
                  key={iso}
                  aria-label={iso}
                  aria-pressed={iso === value}
                  disabled={(min && iso < min) || (max && iso > max)}
                  onClick={() => {
                    onChange(iso);
                    close();
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Q50DatePicker() {
  const [date, setDate] = useState('2026-02-10');
  return (
    <main className="app mc">
      <h1>Date picker</h1>
      <DatePicker value={date} min="2026-02-05" onChange={setDate} />
      <p>Value: {date}</p>
    </main>
  );
}
