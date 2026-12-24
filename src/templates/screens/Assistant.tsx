import { useEffect, useRef, useState } from 'react';
import { takeAsked } from '../../hooks/demo';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { BotShell, Dots, Notice, PEOPLE, People, Thumbs, type Person } from './bot-shell';

type TopicId = 'visits' | 'prescriptions' | 'tests' | 'forms';

interface Action {
  label: string;
  answer: (name: string) => string;
  rows?: string[];
}
interface Topic {
  id: TopicId;
  label: string;
  ask: (name: string) => string;
  actions: Action[];
}

/** The buttons, and the two actions of a prescription, are those of the original screens. The answers are invented. */
const TOPICS: Topic[] = [
  {
    id: 'visits',
    label: 'תורים',
    ask: (n) => `אילו תורים יש ל${n}?`,
    actions: [
      { label: 'צפייה בתורים', answer: (n) => `אלה התורים הקרובים של ${n}:`, rows: ['רופא משפחה', 'בדיקת דם'] },
      { label: 'זימון תור חדש', answer: () => 'אלה התורים הקרובים, בהתאם להעדפות שלך:', rows: ['מחר, 16:40', 'יום ראשון, 08:20'] },
    ],
  },
  {
    id: 'prescriptions',
    label: 'מרשמים',
    ask: (n) => `איזה מרשם מחכה ל${n}?`,
    actions: [
      { label: 'צפייה במרשם', answer: (n) => `זה המרשם שמחכה ל${n}:`, rows: ['תרופה קבועה, בתוקף'] },
      { label: 'זימון תור לבית מרקחת', answer: () => 'מצאתי תורים פנויים בבית המרקחת. מתי נוח להגיע?', rows: ['היום, 16:30', 'מחר, 09:15'] },
    ],
  },
  {
    id: 'tests',
    label: 'תוצאות בדיקות',
    ask: (n) => `הגיעו תוצאות בדיקות של ${n}?`,
    actions: [{ label: 'צפייה בתוצאות', answer: (n) => `אלה התוצאות החדשות של ${n}:`, rows: ['ספירת דם', 'תפקודי כליה', 'ויטמין D'] }],
  },
  {
    id: 'forms',
    label: 'טופסי 17',
    ask: (n) => `יש טופס 17 ל${n}?`,
    actions: [{ label: 'צפייה בטופס', answer: (n) => `זה הטופס של ${n}:`, rows: ['ביקור במרפאת חוץ, מאושר'] }],
  },
];

/** What waits for each person. Noam's numbers are those in the original screen, and none of them is real data. */
const WAITING: Record<string, Partial<Record<TopicId, number>>> = {
  dana: { visits: 2, prescriptions: 1, tests: 1 },
  uri: { visits: 1, tests: 2 },
  maya: { visits: 3, forms: 1 },
  noam: { visits: 6, prescriptions: 1, tests: 3, forms: 1 },
  gal: { visits: 1, prescriptions: 2 },
};
const NOAM = PEOPLE.find((p) => p.id === 'noam') ?? PEOPLE[0];
const topicsOf = (p: Person) => TOPICS.filter((t) => WAITING[p.id]?.[t.id]);

type Phase = 'home' | 'think' | 'answer';
/** How long the screen waits before it goes on by itself, in seconds. */
const WAIT = { home: 4, chosen: 3.4, think: 1.3, answer: 6.5 };
const AFTER_TOUCH = 16;

/** The personal bot of the Clalit app, acted out. Nothing leaves the screen, and leaving the station starts it over. */
export function Assistant() {
  const [person, setPerson] = useState(NOAM);
  // An action that was pressed on the overview is already open here.
  const [asked] = useState(() => {
    const id = takeAsked();
    return TOPICS.find((t) => t.id === id) ?? null;
  });
  const [topic, setTopic] = useState<Topic | null>(asked);
  const [action, setAction] = useState<Action | null>(null);
  const [said, setSaid] = useState('');
  const [phase, setPhase] = useState<Phase>('home');
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState('');
  const [thanks, setThanks] = useState(-1);
  const [touched, setTouched] = useState(false);
  /** Which button the screen presses by itself next. */
  const [turn, setTurn] = useState(asked ? TOPICS.indexOf(asked) : 1);
  const list = useRef<HTMLDivElement>(null);
  const typing = useRef(0);

  const topics = topicsOf(person);
  const count = topic ? (WAITING[person.id]?.[topic.id] ?? 0) : 0;

  const stopTyping = () => {
    window.clearInterval(typing.current);
    typing.current = 0;
    setDraft('');
  };
  useEffect(() => () => window.clearInterval(typing.current), []);

  const home = () => {
    stopTyping();
    setTopic(null);
    setAction(null);
    setPhase('home');
  };
  const say = (text: string, t: Topic, a: Action | null) => {
    stopTyping();
    setSaid(text);
    setTopic(t);
    setAction(a);
    setPicked('');
    setThanks(-1);
    setPhase('think');
  };
  /** The keyboard stays closed: the request writes itself, and then it is sent. */
  const write = () => {
    if (typing.current || phase === 'think') return;
    setTouched(true);
    const t = topics[(topics.findIndex((x) => x === topic) + 1) % topics.length];
    const text = t.ask(person.name);
    let n = 0;
    typing.current = window.setInterval(() => {
      n += 1;
      if (n > text.length + 10) say(text, t, null);
      else setDraft(text.slice(0, n));
    }, 50);
  };

  // Left alone, the screen plays a whole request and moves on to the next one.
  useEffect(() => {
    if (draft) return;
    const wait = phase === 'think' ? WAIT.think : touched ? AFTER_TOUCH : phase === 'answer' ? WAIT.answer : topic ? WAIT.chosen : WAIT.home;
    const t = window.setTimeout(() => {
      if (phase === 'think') return setPhase('answer');
      setTouched(false);
      if (phase === 'answer') {
        setTurn(turn + 1);
        setPerson(NOAM);
        home();
      } else if (topic) say(topic.actions[0].label, topic, topic.actions[0]);
      else setTopic(topics[turn % topics.length]);
    }, wait * 1000);
    return () => window.clearTimeout(t);
    // Every touch changes one of these, and starts the wait again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, topic, touched, person, draft, picked, thanks, turn]);

  // The home screen is a little taller than the phone once a button opens its actions, as in the app.
  useEffect(() => {
    const el = list.current;
    el?.scrollTo({ top: phase === 'home' && topic ? el.scrollHeight : 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [phase, topic]);

  const actions = (t: Topic, skip?: Action | null) => (
    <div className="cb-actions">
      {t.actions
        .filter((a) => a !== skip)
        .map((a) => (
          <button
            key={a.label}
            onClick={() => {
              setTouched(true);
              say(a.label, t, a);
            }}
          >
            {a.label}
          </button>
        ))}
    </div>
  );

  return (
    <BotShell
      owner={PEOPLE[0]}
      list={list}
      text={draft || <span className="cb-hint">כאן מקלידים…</span>}
      onClose={() => {
        setTouched(true);
        setPerson(NOAM);
        home();
      }}
      onField={write}
      onSend={() => {
        if (phase === 'think') return;
        setTouched(true);
        const t = draft && topics.find((x) => x.ask(person.name).startsWith(draft));
        if (t) say(t.ask(person.name), t, null);
        else write();
      }}
    >
      {phase === 'home' ? (
        <>
          <h3>
            שלום {PEOPLE[0].name}, אני העוזר המהיר של כללית.
            <br />
            עבור מי השירות?
          </h3>
          <People
            value={person}
            onPick={(p) => {
              setTouched(true);
              setPerson(p);
              home();
            }}
          />
          <Notice />
          <p className="cb-how">אז איך אוכל לעזור ל{person.name}?</p>
          <div className="cb-pills has-counts" key={person.id}>
            {topics.map((t) => (
              <button
                key={t.id}
                className={t === topic ? 'is-on' : ''}
                aria-pressed={t === topic}
                onClick={() => {
                  setTouched(true);
                  setTopic(t);
                }}
              >
                {t.label}
                <sup>{WAITING[person.id]?.[t.id]}</sup>
              </button>
            ))}
          </div>
          {topic && (
            <div className="cb-next" key={topic.id}>
              <p>מה תרצי לעשות?</p>
              {actions(topic)}
            </div>
          )}
        </>
      ) : (
        <>
          <p className="cb-bubble">{said}</p>
          {phase === 'think' && <Dots />}
          {phase === 'answer' && topic && (
            <div className="cb-reply">
              {action ? (
                <>
                  <p>{action.answer(person.name)}</p>
                  <div className="cb-pills">
                    {action.rows?.slice(0, action === topic.actions[0] ? count : undefined).map((r) => (
                      <button
                        key={r}
                        className={r === picked ? 'is-on' : ''}
                        onClick={() => {
                          setTouched(true);
                          setPicked(r);
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  מצאתי ל{person.name}: {topic.label} ({count})
                </p>
              )}
              {topic.actions.some((a) => a !== action) && (
                <div className="cb-next">
                  <p>{action ? 'מה עוד תרצי לעשות?' : 'מה תרצי לעשות?'}</p>
                  {actions(topic, action)}
                </div>
              )}
              <Thumbs
                value={thanks}
                onPick={(i) => {
                  setTouched(true);
                  setThanks(i);
                }}
              />
            </div>
          )}
        </>
      )}
    </BotShell>
  );
}
