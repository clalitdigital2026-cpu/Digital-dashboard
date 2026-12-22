import { useEffect, useState } from 'react';
import { LineIcon } from '../../icons/line';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Target {
  icon: string;
  label: string;
}
interface Message {
  text: string;
  /** Index in targets. */
  to: number;
}

function Typed({ text }: { text: string }) {
  const [n, setN] = useState(prefersReducedMotion() ? text.length : 0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = window.setTimeout(() => setN(n + 1), 42);
    return () => window.clearTimeout(t);
  }, [n, text]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <i className="sc-caret" />}
    </>
  );
}

const HUB = { x: 1110, y: 590 };

/** Free words go in, the hub understands them, and one of the destinations lights up. */
export function Router({ config }: SceneProps) {
  const targets = config.targets as Target[];
  const messages = config.messages as Message[];
  const [at, pick] = useCycle(messages.length, 5.6);
  const message = messages[at];
  const spot = (n: number) => ({ x: 746 + Math.abs(n - (targets.length - 1) / 2) * 26, y: 590 + (n - (targets.length - 1) / 2) * 142 });
  return (
    <div className={`sc sc-router is-${String(config.tone ?? 'mint')}`}>
      <svg className="sc-lines" viewBox="0 0 1920 1080" aria-hidden="true">
        <path className="sc-in" d={`M1340 590H${HUB.x + 130}`} />
        <path key={`in${at}`} className="sc-run" pathLength={1} d={`M1340 590H${HUB.x + 130}`} />
        {targets.map((t, n) => {
          const p = spot(n);
          const d = `M${HUB.x - 130} 590C${HUB.x - 210} 590 ${p.x + 170} ${p.y} ${p.x + 64} ${p.y}`;
          return (
            <g key={t.label}>
              <path className="sc-in" d={d} />
              {n === message.to && <path key={`out${at}`} className="sc-run sc-run--late" pathLength={1} d={d} />}
            </g>
          );
        })}
      </svg>
      <div className="sc-hub" style={{ left: HUB.x, top: HUB.y }}>
        <i />
        <i />
        <i />
        <LineIcon name={String(config.hub ?? 'chat')} size={104} stroke={1.3} />
      </div>
      {targets.map((t, n) => (
        <button
          key={t.label}
          className={`sc-target${n === message.to ? ' is-on' : ''}`}
          style={{ left: spot(n).x, top: spot(n).y }}
          onClick={() => pick(Math.max(0, messages.findIndex((m) => m.to === n)))}
        >
          <span key={n === message.to ? at : -1}>
            <LineIcon name={t.icon} size={56} stroke={1.5} />
          </span>
          <b>{t.label}</b>
        </button>
      ))}
      <button className="sc-message" onClick={() => pick((at + 1) % messages.length)}>
        <Typed key={at} text={message.text} />
      </button>
      <p className="sc-note">{String(config.note ?? '')}</p>
    </div>
  );
}
