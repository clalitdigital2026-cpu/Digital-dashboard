import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ScreenProps } from './index';
import { Done, Screen } from './parts';

const DAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

/** A calendar for the coming months. Dates are real, free slots are sample data. */
export function Booking({ config }: ScreenProps<{ times?: string[] }>) {
  const times = config.times ?? ['08:30', '10:00', '11:30'];
  const today = useMemo(() => new Date(), []);
  const [shift, setShift] = useState(1);
  const month = new Date(today.getFullYear(), today.getMonth() + shift, 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = month.getDay();
  const open = (d: number) => {
    const weekday = (lead + d - 1) % 7;
    return weekday < 5 && (shift > 0 || d > today.getDate());
  };
  const firstOpen = (from: number) => {
    for (let d = from; d <= count; d++) if (open(d)) return d;
    return count;
  };
  const [picked, setPicked] = useState<number | null>(null);
  const [time, setTime] = useState(times[1] ?? times[0]);
  const [done, setDone] = useState(false);
  const day = picked ?? firstOpen(13);
  const name = month.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });

  if (done) {
    return (
      <Screen title="זימון תורים" icon={<CalendarDays size={36} />}>
        <Done
          title="התור נקבע"
          text={`${day} ב${name}, בשעה ${time}`}
          onAgain={() => {
            setDone(false);
            setPicked(null);
          }}
        />
      </Screen>
    );
  }
  const turn = (by: number) => {
    setShift((s) => Math.max(0, Math.min(3, s + by)));
    setPicked(null);
  };
  return (
    <Screen title="זימון תורים" icon={<CalendarDays size={36} />}>
      <div className="cal">
        <div className="cal-head">
          <button onClick={() => turn(-1)} aria-label="החודש הקודם" disabled={shift === 0}>
            <ChevronRight size={26} />
          </button>
          {name}
          <button onClick={() => turn(1)} aria-label="החודש הבא" disabled={shift === 3}>
            <ChevronLeft size={26} />
          </button>
        </div>
        <div className="cal-grid">
          {DAYS.map((d) => (
            <i key={d}>{d}</i>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`x${i}`} />
          ))}
          {Array.from({ length: count }, (_, i) => i + 1).map((d) => (
            <button key={d} className={d === day ? 'is-on' : ''} disabled={!open(d)} onClick={() => setPicked(d)}>
              {d}
            </button>
          ))}
        </div>
      </div>
      <p className="app-label">בחירת שעה</p>
      <div className="slots">
        {times.map((t) => (
          <button key={t} className={t === time ? 'is-on' : ''} onClick={() => setTime(t)}>
            {t}
          </button>
        ))}
      </div>
      <button className="app-cta" onClick={() => setDone(true)}>
        אישור התור
      </button>
    </Screen>
  );
}
