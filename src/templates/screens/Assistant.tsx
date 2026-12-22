import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpLeft, Check, ChevronRight, FileText, Mic, Search, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { prefersReducedMotion } from '../../hooks/useMotion';

/** Everything here is invented for the demonstration: people, dates and results. */
const PEOPLE = [
  { id: 'dana', name: 'דנה', shirt: '#6bb8e8', hair: '#7d4a2d', long: true, tests: 2 },
  { id: 'uri', name: 'אורי', shirt: '#f0c95c', hair: '#2e3d5c', long: false, tests: 1 },
  { id: 'noam', name: 'נועם', shirt: '#62cfa8', hair: '#a8652f', long: false, tests: 1, child: true },
  { id: 'maya', name: 'מאיה', shirt: '#f291cf', hair: '#4b2f25', long: true, tests: 3, child: true },
];
type Person = (typeof PEOPLE)[number];

const TASKS = [
  { id: 'tests', label: 'בדיקות', ask: () => 'איפה רואים את בדיקות המעבדה?' },
  { id: 'sick', label: 'אישור מחלה', ask: (p: Person) => (p.child ? `צריך אישור מחלת ילד עבור ${p.name}` : 'צריך אישור מחלה') },
  { id: 'summary', label: 'סיכום רפואי', ask: () => 'אפשר לקבל סיכום מידע רפואי?' },
  { id: 'book', label: 'זימון תור', ask: (p: Person) => `לקבוע תור ל${p.child ? 'רופא ילדים' : 'רופא משפחה'}` },
] as const;
type TaskId = (typeof TASKS)[number]['id'];

type Item = { id: number; by: 'user' | 'bot'; text: string } | { id: number; by: 'card'; task: TaskId; person: Person };

const Face = ({ person }: { person: Person }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="32" fill="#dcecef" />
    {person.long && <path d="M18 28C16 8 48 8 46 28L48 46H16Z" fill={person.hair} />}
    <path d="M12 64C12 45 52 45 52 64Z" fill={person.shirt} />
    <rect x="27" y="36" width="10" height="12" rx="5" fill="#f2b894" />
    <circle cx="32" cy="28" r="12" fill="#fbd2b6" />
    <path d="M19 28C17 9 47 9 45 28 41 20 36 19 31 20 26 20 21 22 19 28Z" fill={person.hair} />
    <path d="M27 32q5 5 10 0" fill="none" stroke="#a3573b" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const Logo = () => (
  <svg viewBox="0 0 64 64" className="bot-logo" aria-hidden="true">
    <circle cx="32" cy="32" r="32" fill="#8cd600" />
    <circle cx="31" cy="31" r="18" fill="#fff" />
    <path d="M43 43l8 8" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
    <text x="30" y="37" textAnchor="middle" fill="#007c91" fontWeight="800" fontSize="17">
      AI
    </text>
    <path d="M44 9l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#007c91" stroke="#8cd600" strokeWidth="1.5" />
  </svg>
);

const Sent = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="bot-sent">
    <i>
      <Check size={30} strokeWidth={3.2} />
    </i>
    <b>{title}</b>
    <div>{children}</div>
  </div>
);

const Chips = ({ options, value, onPick }: { options: string[]; value: string; onPick: (v: string) => void }) => (
  <div className={`bot-chips${options.length === 4 ? ' is-four' : ''}`}>
    {options.map((o) => (
      <button key={o} className={o === value ? 'is-on' : ''} aria-pressed={o === value} onClick={() => onPick(o)}>
        {o}
      </button>
    ))}
  </div>
);

interface CardProps {
  person: Person;
  /** The card grew or reached its end, so the conversation scrolls and may offer the next thing. */
  onStep: (finished?: boolean) => void;
  open: (title: string) => void;
}

function Tests({ onStep, open }: CardProps) {
  const [thanks, setThanks] = useState(false);
  return (
    <div className="bot-text">
      <p>אלה המסכים שיכולים לעזור:</p>
      <ul className="bot-links">
        {['תוצאות בדיקות מעבדה', 'בדיקות מבתי חולים', 'הפניות לבדיקות'].map((t) => (
          <li key={t}>
            <button onClick={() => open(t)}>
              {t} <ArrowUpLeft size={22} />
            </button>
          </li>
        ))}
      </ul>
      {thanks ? (
        <small>תודה על המשוב</small>
      ) : (
        <span className="bot-thumbs">
          {[ThumbsUp, ThumbsDown].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? 'התשובה לא עזרה' : 'התשובה עזרה'}
              onClick={() => {
                setThanks(true);
                onStep(true);
              }}
            >
              <Icon size={23} />
            </button>
          ))}
        </span>
      )}
    </div>
  );
}

function Sick({ person, onStep }: CardProps) {
  const [days, setDays] = useState('יום אחד');
  const [reason, setReason] = useState('צינון');
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <Sent title="הבקשה נשלחה">
        {person.name}, {days}, {reason}
        <br />
        במקרים רבים האישור מגיע תוך 15 דקות.
      </Sent>
    );
  }
  return (
    <div className="bot-card">
      <b>{person.child ? 'בקשת אישור מחלת ילד' : 'בקשת אישור מחלה'}</b>
      <span>לכמה ימים?</span>
      <Chips options={['יום אחד', 'יומיים', '3 ימים', '4 ימים']} value={days} onPick={setDays} />
      <span>מה הסיבה?</span>
      <Chips options={['צינון', 'חום', 'כאב גרון', 'כאב ראש']} value={reason} onPick={setReason} />
      <button
        className="bot-go"
        onClick={() => {
          setSent(true);
          onStep(true);
        }}
      >
        שליחת בקשה
      </button>
    </div>
  );
}

function Summary({ person, onStep }: CardProps) {
  const [language, setLanguage] = useState('');
  const english = language === 'English';
  return (
    <div className="bot-card">
      <b>סיכום מידע רפואי</b>
      <span>באיזו שפה להפיק?</span>
      <Chips
        options={['עברית', 'English']}
        value={language}
        onPick={(v) => {
          setLanguage(v);
          onStep(true);
        }}
      />
      {language && (
        <div className="bot-doc" key={language} dir={english ? 'ltr' : 'rtl'}>
          <FileText size={34} />
          <div>
            <b>{english ? 'Medical summary' : `סיכום רפואי, ${person.name}`}</b>
            <i />
            <i />
            <i />
          </div>
          <Check size={28} strokeWidth={3} />
        </div>
      )}
    </div>
  );
}

const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'];
/** The next three weekdays, so the example never looks old. */
const slots = () => {
  const out: string[] = [];
  const d = new Date();
  while (out.length < 3) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() < 5) out.push(`יום ${DAY_NAMES[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}, ${['09:15', '16:30', '11:00'][out.length]}`);
  }
  return out;
};

function Book({ person, onStep }: CardProps) {
  const [free] = useState(slots);
  const [slot, setSlot] = useState(free[0]);
  const [mode, setMode] = useState('במרפאה');
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <Sent title={mode === 'בטלפון' ? 'נקבע תור טלפוני' : 'התור נקבע'}>
        {person.name}, {slot}
        <br />
        {mode !== 'בטלפון' && (
          <button className="bot-swap" onClick={() => setMode('בטלפון')}>
            להחליף לתור טלפוני
          </button>
        )}
      </Sent>
    );
  }
  return (
    <div className="bot-card">
      <b>
        תורים קרובים <em>בפיתוח</em>
      </b>
      {free.map((s) => (
        <button key={s} className={`bot-slot${s === slot ? ' is-on' : ''}`} aria-pressed={s === slot} onClick={() => setSlot(s)}>
          <i />
          {s}
        </button>
      ))}
      <span>איך נפגשים?</span>
      <Chips options={['במרפאה', 'בטלפון', 'בווידאו']} value={mode} onPick={setMode} />
      <button
        className="bot-go"
        onClick={() => {
          setDone(true);
          onStep(true);
        }}
      >
        קביעת התור
      </button>
    </div>
  );
}

const CARDS = { tests: Tests, sick: Sick, summary: Summary, book: Book };
const REPLIES: Record<TaskId, string> = {
  tests: '',
  sick: 'בשמחה. צריך רק שני פרטים:',
  summary: 'אפשר להפיק אותו עכשיו.',
  book: 'מצאתי תורים פנויים:',
};

/** A working illustration of the AI bot. Nothing leaves the screen, and leaving the station starts it over. */
export function Assistant() {
  const [person, setPerson] = useState(PEOPLE[0]);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [offer, setOffer] = useState(true);
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const [page, setPage] = useState<{ title: string; person: Person } | null>(null);
  const [used, setUsed] = useState<TaskId[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const count = useRef(0);

  const stop = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setDraft('');
    setListening(false);
    setBusy(false);
  };
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const toEnd = () => {
    const el = list.current;
    window.setTimeout(() => el?.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' }), 60);
  };
  useEffect(() => {
    if (items.length) toEnd();
  }, [items, busy, offer]);

  const add = (...next: Array<{ by: 'user' | 'bot'; text: string } | { by: 'card'; task: TaskId; person: Person }>) =>
    setItems((all) => [...all, ...next.map((n) => ({ ...n, id: count.current++ }))]);

  const run = (id: TaskId, who = person) => {
    stop();
    setOffer(false);
    setUsed((u) => [...u, id]);
    add({ by: 'user', text: TASKS.find((t) => t.id === id)!.ask(who) });
    setBusy(true);
    later(1100, () => {
      setBusy(false);
      add(...(REPLIES[id] ? [{ by: 'bot' as const, text: REPLIES[id] }] : []), { by: 'card', task: id, person: who });
      // An answer that asks for nothing leaves the way open for the next request.
      if (id === 'tests') setOffer(true);
    });
  };

  const left = TASKS.filter((t) => !used.includes(t.id));
  const next = left.length ? left : TASKS;

  /** The visitor speaks, or taps the empty line, and the sentence writes itself. */
  const write = (voice: boolean) => {
    if (busy || draft || listening) return;
    const task = next[0];
    const text = task.ask(person);
    setPage(null);
    setListening(voice);
    const start = voice ? 900 : 0;
    for (let n = 1; n <= text.length; n++) later(start + n * 45, () => setDraft(text.slice(0, n)));
    later(start + text.length * 45 + 500, () => run(task.id));
  };

  const switchTo = (p: Person) => {
    if (p === person) return;
    stop();
    setPerson(p);
    setUsed([]);
    setOffer(true);
    if (items.length) add({ by: 'bot', text: `עברנו לתיק של ${p.name}. במה אפשר לעזור?` });
  };

  const reset = () => {
    stop();
    setPage(null);
    setItems([]);
    setUsed([]);
    setOffer(true);
    setPerson(PEOPLE[0]);
  };

  const step = (finished?: boolean) => {
    if (finished) setOffer(true);
    toEnd();
  };

  const people = (
    <div className="bot-people">
      {PEOPLE.map((p) => (
        <button key={p.id} className={p === person ? 'is-on' : ''} aria-pressed={p === person} onClick={() => switchTo(p)}>
          <Face person={p} />
          {p.name}
        </button>
      ))}
    </div>
  );
  const pills = (
    <div className="bot-pills">
      {(items.length ? next : TASKS).map((t) => (
        <button key={t.id} onClick={() => run(t.id)}>
          {t.label}
          {t.id === 'tests' && <sup>{person.tests}</sup>}
          {t.id === 'book' && <em>בפיתוח</em>}
        </button>
      ))}
    </div>
  );

  return (
    <div className={`bot${items.length ? ' is-talking' : ''}`}>
      <header>
        <button className="bot-x" onClick={reset} aria-label="התחלה מחדש">
          <X size={26} strokeWidth={2.6} />
        </button>
        <Logo />
      </header>
      {items.length === 0 ? (
        <div className="bot-hello">
          <h3>
            שלום, אני הבוט של כללית.
            <br />
            עבור מי השירות?
          </h3>
          {people}
          <p>אז איך אפשר לעזור ל{person.name}?</p>
          {pills}
        </div>
      ) : (
        <>
          {people}
          <div className="bot-list" ref={list}>
            {items.map((item) => {
              if (item.by !== 'card') {
                return (
                  <p key={item.id} className={item.by === 'user' ? 'bot-user' : 'bot-text'}>
                    {item.text}
                  </p>
                );
              }
              const Card = CARDS[item.task];
              return <Card key={item.id} person={item.person} onStep={step} open={(title) => setPage({ title, person: item.person })} />;
            })}
            {busy && (
              <div className="msg msg--typing" aria-label="כותבים">
                <i />
                <i />
                <i />
              </div>
            )}
            {offer && !busy && pills}
          </div>
        </>
      )}
      <footer>
        <small>הדמיה להמחשה. כל הפרטים בדויים</small>
        <div className={`bot-field${draft || listening ? ' is-live' : ''}`}>
          <button className="bot-line" onClick={() => write(false)}>
            {draft ? <span>{draft}</span> : listening ? 'מקשיבים…' : 'כאן כותבים…'}
          </button>
          <button className={`bot-mic${listening ? ' is-on' : ''}`} onClick={() => write(true)} aria-label="דיבור במקום כתיבה">
            {listening ? [0, 1, 2, 3].map((n) => <i key={n} style={{ animationDelay: `${n * 0.13}s` }} />) : <Mic size={27} />}
          </button>
          <button className="bot-send" onClick={() => write(false)} aria-label="שליחה">
            <Search size={26} strokeWidth={2.4} />
          </button>
        </div>
      </footer>
      {page && (
        <div className="bot-page">
          <button
            onClick={() => {
              setPage(null);
              step(true);
            }}
          >
            <ChevronRight size={26} /> חזרה לבוט
          </button>
          <h3>{page.title}</h3>
          <p>התיק של {page.person.name}</p>
          <ul>
            {(page.title.includes('הפניות') ? ['בדיקת דם כללית', 'בדיקת שתן'] : ['ספירת דם', 'תפקודי כליה', 'ויטמין D'].slice(0, page.person.tests)).map((t) => (
              <li key={t}>
                {t}
                <span>{page.title.includes('הפניות') ? 'בתוקף' : 'בטווח התקין'}</span>
              </li>
            ))}
          </ul>
          <small>הבוט פתח את המסך הנכון, בלי לחפש בתפריטים</small>
        </div>
      )}
    </div>
  );
}
