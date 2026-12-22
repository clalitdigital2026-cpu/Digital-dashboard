import { useEffect, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { LineIcon } from '../../icons/line';
import type { ScreenProps } from './index';
import { Done, Screen } from './parts';

type Item = { name: string; note: string; value?: number; done?: boolean; icon?: string };

export function Results({ config }: ScreenProps<{ title: string; items: Item[] }>) {
  const [open, setOpen] = useState(0);
  return (
    <Screen title={config.title} icon={<LineIcon name="flask" size={36} />}>
      <ul className="rows">
        {config.items.map((it, i) => (
          <li key={it.name} className={`row row--result${i === open ? ' is-open' : ''}`}>
            <button onClick={() => setOpen(i === open ? -1 : i)}>
              <b>{it.name}</b>
              <small className={it.note === 'בטווח' ? 'ok' : 'edge'}>{it.note}</small>
              <ChevronDown size={22} />
            </button>
            <span className="scale">
              <i style={{ right: `${(it.value ?? 0.5) * 100}%` }} />
            </span>
            {i === open && <p>הפס הירוק מסמן את הטווח המקובל. הנקודה מסמנת את התוצאה לדוגמה.</p>}
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export function Select({
  config,
}: ScreenProps<{ title: string; items: Item[]; cta: string; done: string; doneText: string }>) {
  const [on, setOn] = useState<string[]>([config.items[0]?.name]);
  const [sent, setSent] = useState(false);
  const flip = (n: string) => setOn((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n]));
  return (
    <Screen title={config.title} icon={<LineIcon name="list" size={36} />}>
      {sent ? (
        <Done title={config.done} text={config.doneText} onAgain={() => setSent(false)} />
      ) : (
        <>
          <ul className="rows">
            {config.items.map((it) => (
              <li key={it.name} className={`row row--pick${on.includes(it.name) ? ' is-on' : ''}`}>
                <button onClick={() => flip(it.name)} aria-pressed={on.includes(it.name)}>
                  <span className="tick">
                    <Check size={22} strokeWidth={3} />
                  </span>
                  <b>{it.name}</b>
                  <small>{it.note}</small>
                </button>
              </li>
            ))}
          </ul>
          <button className="app-cta" disabled={on.length === 0} onClick={() => setSent(true)}>
            {config.cta}
          </button>
        </>
      )}
    </Screen>
  );
}

export function Document({ config }: ScreenProps<{ title: string; lines: { h: string; t: string }[] }>) {
  const [open, setOpen] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setOpen((o) => (o + 1) % config.lines.length), 3200);
    return () => window.clearInterval(t);
  }, [config.lines.length, open]);
  return (
    <Screen title={config.title} icon={<LineIcon name="file" size={36} />}>
      <div className="paper">
        {config.lines.map((l, i) => (
          <button key={l.h} className={i === open ? 'is-on' : ''} onClick={() => setOpen(i)}>
            <small>{l.h}</small>
            <b>{l.t}</b>
          </button>
        ))}
      </div>
    </Screen>
  );
}

export function Timeline({ config }: ScreenProps<{ title: string; items: Item[] }>) {
  const [done, setDone] = useState(() => config.items.map((i) => !!i.done));
  const share = done.filter(Boolean).length / done.length;
  return (
    <Screen title={config.title} icon={<LineIcon name="heart" size={36} />}>
      <div className="progress">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="42" />
          <circle cx="50" cy="50" r="42" pathLength={1} strokeDasharray={`${share} 1`} />
        </svg>
        <p>
          <b>
            {done.filter(Boolean).length} מתוך {done.length}
          </b>
          הושלמו
        </p>
      </div>
      <ul className="line">
        {config.items.map((it, i) => (
          <li key={it.name} className={done[i] ? 'is-done' : ''}>
            <button onClick={() => setDone((d) => d.map((x, k) => (k === i ? !x : x)))} aria-pressed={done[i]}>
              <span className="tick">
                <Check size={20} strokeWidth={3} />
              </span>
              <b>{it.name}</b>
              <small>{it.note}</small>
            </button>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export function Family({ config }: ScreenProps<{ members: { name: string; icon: string; items: Item[] }[] }>) {
  const [who, setWho] = useState(0);
  const member = config.members[who];
  return (
    <Screen title="המשפחה שלי" icon={<LineIcon name="family" size={36} />}>
      <div className="members">
        {config.members.map((m, i) => (
          <button key={m.name} className={i === who ? 'is-on' : ''} onClick={() => setWho(i)}>
            <span>
              <LineIcon name={m.icon} size={40} />
            </span>
            {m.name}
          </button>
        ))}
      </div>
      <p className="app-label">מה מחכה השבוע</p>
      <ul className="rows" key={member.name}>
        {member.items.map((it, i) => (
          <li key={it.name} className="row row--event" style={{ animationDelay: `${i * 90}ms` }}>
            <LineIcon name={it.icon ?? 'calendar'} size={34} />
            <div>
              <b>{it.name}</b>
              <small>{it.note}</small>
            </div>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export function Quiz({
  config,
}: ScreenProps<{ title: string; questions: { q: string; options: string[] }[]; results: string[] }>) {
  const [at, setAt] = useState(0);
  const q = config.questions[at];
  return (
    <Screen title={config.title} icon={<LineIcon name="shield" size={36} />}>
      <div className="steps">
        {config.questions.map((_, i) => (
          <i key={i} className={i < at ? 'is-done' : i === at ? 'is-on' : ''} />
        ))}
      </div>
      {q ? (
        <div className="quiz" key={at}>
          <h4>{q.q}</h4>
          {q.options.map((o) => (
            <button key={o} onClick={() => setAt(at + 1)}>
              {o}
            </button>
          ))}
        </div>
      ) : (
        <div className="quiz">
          <h4>מצאנו {config.results.length} התאמות לדוגמה</h4>
          {config.results.map((r, i) => (
            <p key={r} style={{ animationDelay: `${i * 160}ms` }}>
              <Check size={24} strokeWidth={3} /> {r}
            </p>
          ))}
          <button className="app-link" onClick={() => setAt(0)}>
            לענות מחדש
          </button>
        </div>
      )}
    </Screen>
  );
}

type Alert = { icon: string; title: string; text: string; time: string };

export function Alerts({ config }: ScreenProps<{ title: string; items: Alert[] }>) {
  const [gone, setGone] = useState<string[]>([]);
  const left = config.items.filter((i) => !gone.includes(i.title));
  return (
    <Screen title={config.title} icon={<LineIcon name="bell" size={36} />}>
      <ul className="rows">
        {left.map((it, i) => (
          <li key={it.title} className="row row--alert" style={{ animationDelay: `${250 + i * 260}ms` }}>
            <span className="round">
              <LineIcon name={it.icon} size={30} />
            </span>
            <div>
              <b>{it.title}</b>
              <p>{it.text}</p>
              <small>{it.time}</small>
            </div>
            <button onClick={() => setGone((g) => [...g, it.title])} aria-label="סימון כטופל">
              <X size={22} />
            </button>
          </li>
        ))}
      </ul>
      {left.length === 0 && <Done title="הכול טופל" text="אין הודעות חדשות" onAgain={() => setGone([])} />}
    </Screen>
  );
}
