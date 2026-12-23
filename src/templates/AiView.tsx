import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { prefersReducedMotion } from '../hooks/useMotion';
import { askDemo } from '../hooks/demo';
import { LineIcon } from '../icons/line';
import { AiScene, type AiShape } from '../scenes/AiScene';
import type { TemplateProps } from './index';

interface Query {
  q: string;
  a: string;
}
interface Source {
  icon: string;
  label: string;
  /** A letter to show instead of the icon. */
  letter?: string;
  /** The station this opens, and what it should start with. */
  opens?: string;
  value?: string;
}
type Phase = 'ask' | 'think' | 'answer';

/** Letters appear one after another; layout is reserved up front so nothing jumps. */
function Typed({ text, speed, onDone }: { text: string; speed: number; onDone?: () => void }) {
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (prefersReducedMotion()) {
      setN(text.length);
      const t = window.setTimeout(() => done.current?.(), 300);
      return () => window.clearTimeout(t);
    }
    let i = 0;
    const t = window.setInterval(() => {
      i++;
      setN(i);
      if (i >= text.length) {
        window.clearInterval(t);
        done.current?.();
      }
    }, speed);
    return () => window.clearInterval(t);
  }, [text, speed]);
  return (
    <>
      {text.slice(0, n)}
      <span style={{ opacity: 0 }}>{text.slice(n)}</span>
    </>
  );
}

/** Template E. A living point cloud with its sources, and in the demo a question that gets answered. */
export default function AiView({ config, layout, quality, onStation }: TemplateProps) {
  const shape = (config.shape as AiShape) ?? 'brain';
  const sources = ((config.sources as Source[]) ?? []).slice(0, 5);
  const queries = (config.queries as Query[]) ?? [];
  /** Words in the middle of a smaller cloud, when the labels around it are buttons. */
  const call = config.call as { title: string; text: string } | undefined;
  const demo = layout === 'wide' && queries.length > 0;

  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<AiScene | null>(null);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>('ask');

  useEffect(() => {
    let s: AiScene;
    try {
      s = new AiScene(canvas.current!, quality, shape, prefersReducedMotion());
    } catch {
      setFailed(true);
      return;
    }
    scene.current = s;
    const onMove = (e: PointerEvent) => s.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      s.dispose();
      scene.current = null;
    };
  }, [shape, quality]);

  useEffect(() => {
    if (call) scene.current?.setComposition(-0.107, 0.012, 7.1, 0.74);
    else scene.current?.setComposition(demo ? -0.096 : -0.112, demo ? 0.045 : 0, demo ? 7.3 : 7.1);
  }, [demo, call]);

  useEffect(() => {
    if (!demo) scene.current?.mood('idle');
    else scene.current?.mood(phase === 'ask' ? 'idle' : phase);
    if (!demo || phase !== 'think') return;
    const t = window.setTimeout(() => setPhase('answer'), 2400);
    return () => window.clearTimeout(t);
  }, [demo, phase]);

  const ask = (i: number) => {
    setAt(i);
    setPhase('ask');
  };

  return (
    <div className={`ai${demo ? ' is-demo' : ''} is-${phase}`}>
      <div className="ai-light" />
      <canvas ref={canvas} />
      {failed && <p className="city-failed">הדפדפן הזה אינו תומך בתצוגה תלת־ממדית. פתחו את המערכת בכרום מעודכן.</p>}
      {call && (
        <p className="ai-call">
          <LineIcon name="click" size={58} stroke={1.8} />
          <b>{call.title}</b>
          {call.text}
        </p>
      )}
      <ul className={`sources${call ? ' is-around' : ''}`}>
        {sources.map((s, i) => (
          <li key={s.label} className={s.letter ? 'is-letter' : ''} style={{ animationDelay: `${0.5 + i * 0.18}s` }}>
            {s.letter ? <i aria-hidden="true">{s.letter}</i> : <LineIcon name={s.icon} size={36} />}
            {s.opens ? (
              <button
                onClick={() => {
                  askDemo(s.value ?? '');
                  onStation(s.opens!);
                }}
              >
                {s.label}
              </button>
            ) : (
              s.label
            )}
          </li>
        ))}
      </ul>
      {demo && (
        <div className="ask">
          <p className="ask-field" key={`q${at}`}>
            <Search size={32} />
            <span>
              <Typed key={at} text={queries[at].q} speed={42} onDone={() => setPhase('think')} />
            </span>
          </p>
          <div className="answer">
            {phase === 'answer' ? (
              <p key={`a${at}`}>
                <Typed text={queries[at].a} speed={18} />
              </p>
            ) : (
              <div className={`thinking${phase === 'think' ? ' is-on' : ''}`}>
                {sources.map((s, i) => (
                  <span key={s.label} style={{ animationDelay: `${i * 0.45}s` }}>
                    <LineIcon name={s.icon} size={26} /> {s.label}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="questions">
            {queries.map((q, i) => (
              <button key={q.q} className={i === at ? 'is-on' : ''} onClick={() => ask(i)}>
                {q.q}
              </button>
            ))}
          </div>
          <small>שיחה לדוגמה, עם תשובות מוכנות מראש</small>
        </div>
      )}
    </div>
  );
}
