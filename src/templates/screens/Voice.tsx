import { useCallback, useEffect, useRef, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { BotLogo, BotShell, Face, type Person } from './bot-shell';
import type { ScreenProps } from './index';

interface Request {
  /** What the visitor "says". */
  say: string;
  answer: string;
  actions: string[];
}
type Phase = 'idle' | 'ask' | 'listen' | 'review' | 'think' | 'answer';

/** Invented people, drawn instead of the photographs in the original screens. */
const PEOPLE: Person[] = [
  { id: 'dana', name: 'דנה', shirt: '#6bb8e8', hair: '#7d4a2d', long: true },
  { id: 'uri', name: 'אורי', shirt: '#f0c95c', hair: '#2e3d5c', long: false },
  { id: 'maya', name: 'מאיה', shirt: '#f291cf', hair: '#4b2f25', long: true },
  { id: 'noam', name: 'נועם', shirt: '#62cfa8', hair: '#a8652f', long: false },
  { id: 'gal', name: 'גל', shirt: '#9b8cf0', hair: '#59351f', long: false },
];

/** How long the screen waits before it goes on by itself, in seconds. */
const WAIT = { idle: 3.6, ask: 2.4, review: 2, think: 1.4, answer: 7 };
const AFTER_TOUCH = 14;

/** A spoken request in the bot of the Clalit app, acted out. It never listens: the words are written in advance. */
export function Voice({ config }: ScreenProps<{ requests?: Request[] }>) {
  const requests = config.requests ?? [];
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [heard, setHeard] = useState(0);
  const [clock, setClock] = useState(0);
  const [touched, setTouched] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [person, setPerson] = useState(PEOPLE[3]);
  const [opened, setOpened] = useState('');
  const [thanks, setThanks] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const now = requests[at];
  const words = now?.say.split(' ') ?? [];

  const record = useCallback((i: number) => {
    setAt(i);
    setHeard(0);
    setClock(0);
    setOpened('');
    setThanks(-1);
    setPhase('listen');
  }, []);
  /** As in the app, the first recording asks for permission. */
  const begin = useCallback(
    (i: number) => {
      if (allowed) record(i);
      else {
        setAt(i);
        setPhase('ask');
      }
    },
    [allowed, record],
  );
  const home = () => {
    setHeard(0);
    setPhase('idle');
  };

  // Each phase leads to the next. A visitor who touched the screen gets more time to look.
  useEffect(() => {
    if (phase === 'listen') return;
    const wait = touched && phase !== 'think' ? AFTER_TOUCH : WAIT[phase];
    const t = window.setTimeout(() => {
      if (phase === 'idle') {
        setTouched(false);
        begin(at);
      } else if (phase === 'ask') {
        setTouched(false);
        setAllowed(true);
        record(at);
      } else if (phase === 'review') setPhase('think');
      else if (phase === 'think') setPhase('answer');
      else {
        setTouched(false);
        setAt((at + 1) % requests.length);
        home();
      }
    }, wait * 1000);
    return () => window.clearTimeout(t);
  }, [phase, touched, at, opened, thanks, person, requests.length, begin, record]);

  // Words arrive one by one, longer ones take longer, and a short silence ends the recording.
  useEffect(() => {
    if (phase !== 'listen') return;
    const done = heard >= words.length;
    const t = window.setTimeout(() => (done ? setPhase('review') : setHeard(heard + 1)), done ? 1000 : heard ? 190 + words[heard].length * 48 : 900);
    return () => window.clearTimeout(t);
    // `words` follows from `at`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, heard, at]);

  useEffect(() => {
    if (phase !== 'listen') return;
    const t = window.setInterval(() => setClock((c) => c + 1), 100);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    list.current?.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [phase]);

  if (!now) return null;
  const talking = phase === 'think' || phase === 'answer';

  const mic = () => {
    setTouched(true);
    if (phase === 'listen') {
      setHeard(words.length);
      setPhase('review');
    } else if (phase === 'answer') begin((at + 1) % requests.length);
    else if (phase !== 'think') begin(at);
  };

  return (
    <BotShell
      owner={PEOPLE[0]}
      list={list}
      text={phase === 'idle' || phase === 'ask' ? '' : words.slice(0, heard).join(' ')}
      recording={phase === 'listen'}
      clock={`00:${String(Math.floor(clock / 10)).padStart(2, '0')}.${clock % 10}`}
      onClose={() => {
        setTouched(true);
        setAllowed(false);
        setAt(0);
        home();
      }}
      onMic={mic}
      onSend={() => {
        setTouched(true);
        if (phase === 'review') setPhase('think');
        else if (!talking) begin(at);
      }}
      overlay={
        phase === 'ask' && (
          <div className="cb-over">
            <div className="cb-permit" role="dialog" aria-label="להפעיל את הגישה למיקרופון? הדמיה">
              <button className="cb-x" onClick={home} aria-label="ביטול">
                <span aria-hidden="true">✕</span>
              </button>
              <BotLogo />
              <b>להפעיל את הגישה למיקרופון?</b>
              <p>כדי להשתמש במיקרופון עליך להפעיל את הגישה למיקרופון.</p>
              <div>
                <button
                  onClick={() => {
                    setTouched(true);
                    home();
                  }}
                >
                  ביטול
                </button>
                <button
                  className="is-main"
                  onClick={() => {
                    setTouched(true);
                    setAllowed(true);
                    record(at);
                  }}
                >
                  הפעל
                </button>
              </div>
            </div>
          </div>
        )
      }
    >
      {!talking && (
        <h3>
          שלום {PEOPLE[0].name}, אני העוזר המהיר של כללית.
          <br />
          עבור מי השירות?
        </h3>
      )}
      {(phase === 'idle' || phase === 'ask') && (
        <>
          <div className="cb-people">
            {PEOPLE.map((p) => (
              <button
                key={p.id}
                className={p === person ? 'is-on' : ''}
                aria-pressed={p === person}
                onClick={() => {
                  setTouched(true);
                  setPerson(p);
                }}
              >
                <Face person={p} />
                {p.name}
              </button>
            ))}
          </div>
          <p>
            אני העוזר המהיר של כללית ואני מבוסס AI.
            <br />
            אני אסייע לך למצוא שירותים ומידע באפליקציית כללית.
            <br />
            אני עדיין חדש ומתאמן המון, אבל משתפר כל הזמן.
          </p>
          <p>
            <b>לתשומת ליבך:</b> אני לא מיועד למענה בנושאים אישיים ורפואיים ולכן חשוב לא לכתוב לי פרטים מזהים (כמו תעודת זהות).
          </p>
          <p className="cb-link">אלו הם תנאי השימוש שלי.</p>
          <p className="cb-how">אז איך אוכל לעזור ל{person.name}?</p>
        </>
      )}
      {talking && (
        <>
          <p className="cb-bubble">{now.say}</p>
          {phase === 'think' ? (
            <div className="cb-dots" aria-label="מחפש תשובה">
              <i />
              <i />
              <i />
            </div>
          ) : (
            <div className="cb-reply">
              <p>{now.answer}</p>
              <div className="cb-pills">
                {now.actions.map((a) => (
                  <button
                    key={a}
                    className={a === opened ? 'is-on' : ''}
                    onClick={() => {
                      setTouched(true);
                      setOpened(a);
                    }}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <div className="cb-thumbs">
                {[ThumbsUp, ThumbsDown].map((Icon, i) => (
                  <button
                    key={i}
                    className={thanks === i ? 'is-on' : ''}
                    aria-label={i ? 'התשובה לא עזרה' : 'התשובה עזרה'}
                    onClick={() => {
                      setTouched(true);
                      setThanks(i);
                    }}
                  >
                    <Icon size={17} strokeWidth={1.5} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </BotShell>
  );
}
