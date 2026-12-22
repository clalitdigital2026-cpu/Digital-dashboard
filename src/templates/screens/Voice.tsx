import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, Mic, Search, Square } from 'lucide-react';
import { lite } from '../../hooks/device';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { LineIcon } from '../../icons/line';
import type { ScreenProps } from './index';

interface Request {
  icon: string;
  label: string;
  /** What the visitor "says". */
  say: string;
  answer: string;
  actions: string[];
}
type Phase = 'idle' | 'listen' | 'review' | 'think' | 'answer';

const HEADLINES: Record<Phase, string> = {
  idle: 'במה אפשר לעזור?',
  listen: 'מקשיבים…',
  review: 'זה מה ששמענו',
  think: 'רק רגע…',
  answer: '',
};
/** How long the screen waits before it goes on by itself, in seconds. */
const WAIT = { idle: 3.4, review: 1.9, think: 1.5, answer: 7 };
const AFTER_TOUCH = 14;

const RIBBONS = [
  { color: '#48edac', width: 5, speed: 2.1, turns: 2.2, size: 1 },
  { color: '#4cc4ff', width: 4, speed: -1.6, turns: 3.1, size: 0.75 },
  { color: '#ff5fcf', width: 4, speed: 2.9, turns: 1.6, size: 0.6 },
];

/** Ribbons of light that swell with every spoken word. One canvas, so phones hold a single layer. */
function Wave({ phase, beat }: { phase: Phase; beat: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const loud = useRef(0);
  const speaking = useRef(false);
  speaking.current = phase === 'listen';
  useEffect(() => {
    if (speaking.current) loud.current = 0.8 + Math.random() * 0.3;
  }, [beat]);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    const still = prefersReducedMotion();
    let level = 0;
    let last = 0;
    let raf = 0;
    const draw = (ms: number) => {
      if (!still) raf = requestAnimationFrame(draw);
      if (lite && ms - last < 30) return;
      const dt = Math.min(0.06, (ms - last) / 1000);
      last = ms;
      loud.current = Math.max(speaking.current ? 0.22 : 0.05, loud.current - dt * 1.3);
      level += (loud.current - level) * Math.min(1, dt * 9);
      const { width: w, height: h } = el;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const r of RIBBONS) {
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const part = x / w;
          const fade = Math.sin(part * Math.PI) ** 2;
          const y = h / 2 + Math.sin(part * Math.PI * 2 * r.turns + (ms / 1000) * r.speed * 2) * fade * level * r.size * h * 0.46;
          if (x) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={canvas} className="voice-wave" width={560} height={210} aria-hidden="true" />;
}

/** A spoken conversation, acted out. It never listens: the words are written in advance. */
export function Voice({ config }: ScreenProps<{ requests?: Request[] }>) {
  const requests = config.requests ?? [];
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [heard, setHeard] = useState(0);
  const [clock, setClock] = useState(0);
  const [touched, setTouched] = useState(false);
  const [opened, setOpened] = useState('');
  const now = requests[at];
  const words = now?.say.split(' ') ?? [];

  const speak = useCallback((i: number) => {
    setAt(i);
    setHeard(0);
    setClock(0);
    setOpened('');
    setPhase('listen');
  }, []);

  // Each phase leads to the next. A visitor who touched the screen gets more time to choose.
  useEffect(() => {
    if (phase === 'listen') return;
    const wait = touched && (phase === 'idle' || phase === 'answer') ? AFTER_TOUCH : WAIT[phase];
    const t = window.setTimeout(() => {
      if (phase === 'idle') {
        setTouched(false);
        speak(at);
      } else if (phase === 'review') setPhase('think');
      else if (phase === 'think') setPhase('answer');
      else {
        setTouched(false);
        setAt((at + 1) % requests.length);
        setPhase('idle');
      }
    }, wait * 1000);
    return () => window.clearTimeout(t);
  }, [phase, touched, at, opened, requests.length, speak]);

  // Words arrive one by one, longer ones take longer, and a short silence ends the recording.
  useEffect(() => {
    if (phase !== 'listen') return;
    const done = heard >= words.length;
    const t = window.setTimeout(() => (done ? setPhase('review') : setHeard(heard + 1)), done ? 900 : heard ? 190 + words[heard].length * 48 : 800);
    return () => window.clearTimeout(t);
    // `words` follows from `at`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, heard, at]);

  useEffect(() => {
    if (phase !== 'listen') return;
    const t = window.setInterval(() => setClock((c) => c + 1), 100);
    return () => window.clearInterval(t);
  }, [phase]);

  if (!now) return null;
  const main = () => {
    setTouched(true);
    if (phase === 'listen') {
      setHeard(words.length);
      setPhase('review');
    } else if (phase === 'review') setPhase('think');
    else if (phase === 'answer') speak((at + 1) % requests.length);
    else if (phase === 'idle') speak(at);
  };
  const action = { idle: 'לחצו לשיחה לדוגמה', listen: 'לחצו לסיום', review: 'שליחה', think: '', answer: 'לשיחה נוספת' }[phase];

  return (
    <div className={`voice is-${phase}`}>
      <small className="voice-note">הדמיה, המיקרופון כבוי</small>
      {phase !== 'answer' && <h3 key={phase}>{HEADLINES[phase]}</h3>}

      <div className="voice-stage">
        {phase === 'idle' && (
          <ul className="voice-asks">
            {requests.map((r, i) => (
              <li key={r.label}>
                <button
                  onClick={() => {
                    setTouched(true);
                    speak(i);
                  }}
                >
                  <LineIcon name={r.icon} size={32} />
                  {r.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        {(phase === 'listen' || phase === 'review' || phase === 'think') && (
          <p className="voice-said" aria-label={now.say}>
            {words.map((w, i) => (
              <span key={i} className={i < heard ? 'is-heard' : ''}>
                {w}{' '}
              </span>
            ))}
          </p>
        )}
        {phase === 'answer' && (
          <div className="voice-answer">
            <p className="voice-quote">״{now.say}״</p>
            <div>
              <p>{now.answer}</p>
              {now.actions.map((a, i) => (
                <button
                  key={a}
                  className={a === opened ? 'is-on' : ''}
                  style={{ animationDelay: `${0.35 + i * 0.16}s` }}
                  onClick={() => {
                    setTouched(true);
                    setOpened(a);
                  }}
                >
                  {a}
                  {a === opened ? <em>נפתח באפליקציה</em> : <ChevronLeft size={26} />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <Wave phase={phase} beat={heard} />
      <time className="voice-clock" dir="ltr">
        {`00:${String(Math.floor(clock / 10)).padStart(2, '0')}.${clock % 10}`}
      </time>
      <button className="voice-orb" onClick={main} disabled={phase === 'think'} aria-label={action || 'מחפשים תשובה'}>
        <i />
        <i />
        {phase === 'listen' ? <Square size={44} fill="currentColor" /> : phase === 'review' || phase === 'think' ? <Search size={56} strokeWidth={2.4} /> : <Mic size={60} strokeWidth={2} />}
      </button>
      <b className="voice-action">{action}</b>
    </div>
  );
}
