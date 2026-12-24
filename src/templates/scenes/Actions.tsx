import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { askDemo } from '../../hooks/demo';
import { lite } from '../../hooks/device';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { BotLogo } from '../screens/bot-shell';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Action {
  art: keyof typeof art;
  title: string;
  ask: string;
}

const i = (n: number) => ({ '--i': n }) as CSSProperties;

/** 220x170 drawings, one for each thing people do in the chat. */
const art = {
  visits: (
    <>
      <rect x="30" y="24" width="132" height="126" rx="16" fill="#fff" />
      <path fill="#ff4fa3" d="M46 24H146A16 16 0 0 1 162 40V58H30V40A16 16 0 0 1 46 24Z" />
      <path stroke="#fff" strokeWidth="7" strokeLinecap="round" d="M62 14V34M130 14V34" />
      {Array.from({ length: 12 }, (_, n) => (
        <rect key={n} x={44 + (n % 4) * 28} y={70 + Math.floor(n / 4) * 25} width="19" height="16" rx="5" fill="#d5def6" />
      ))}
      <g className="ac-day">
        <rect x="96" y="91" width="27" height="24" rx="7" fill="#25d08a" />
        <path className="ac-draw" pathLength={1} d="M103 103l5 6 9-11" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <circle cx="168" cy="122" r="33" fill="#2a3590" stroke="#fff" strokeWidth="6" />
      <path className="ac-hand" stroke="#ffd0f2" strokeWidth="5" strokeLinecap="round" d="M168 122V100" />
      <path stroke="#fff" strokeWidth="5" strokeLinecap="round" d="M168 122H182" />
    </>
  ),
  prescriptions: (
    <>
      <rect x="70" y="44" width="84" height="110" rx="16" fill="#ff9d3c" />
      <path fill="#ffbf73" d="M86 44H100V154H86A16 16 0 0 1 70 138V60A16 16 0 0 1 86 44Z" />
      <rect x="70" y="72" width="84" height="52" fill="#fff" />
      <path stroke="#ff4fa3" strokeWidth="9" strokeLinecap="round" d="M96 98H116M106 88V108" />
      <path stroke="#c3cdec" strokeWidth="5" strokeLinecap="round" d="M128 90H142M128 104H138" />
      <g className="ac-lid">
        <rect x="62" y="20" width="100" height="28" rx="8" fill="#fff" />
        <path stroke="#c3cdec" strokeWidth="4" d="M80 24V44M96 24V44M112 24V44M128 24V44M144 24V44" />
      </g>
      {[[34, 118, -24, '#ff4fa3'], [188, 104, 28, '#25d08a'], [196, 142, -12, '#6f8cff']].map(([x, y, r, c], n) => (
        <g key={n} transform={`translate(${x} ${y}) rotate(${r})`}>
          <g className="ac-pill" style={i(n)}>
            <rect x="-22" y="-10" width="44" height="20" rx="10" fill="#fff" />
            <path fill={String(c)} d="M0-10H12A10 10 0 0 1 12 10H0Z" />
          </g>
        </g>
      ))}
    </>
  ),
  tests: (
    <>
      <rect x="24" y="22" width="134" height="130" rx="14" fill="#fff" />
      <path stroke="#e3e9fa" strokeWidth="4" d="M38 62H144M38 88H144M38 114H144" />
      <path fill="#d9f8ec" d="M38 76H144V100H38Z" />
      <path className="ac-draw ac-draw--slow" pathLength={1} fill="none" stroke="#1a78e0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" d="M40 116L62 82 82 96 104 58 122 90 142 80" />
      {[[62, 82], [104, 58], [142, 80]].map(([x, y], n) => (
        <circle key={n} className="ac-dot" style={i(n)} cx={x} cy={y} r="7" fill="#fff" stroke="#ff4fa3" strokeWidth="5" />
      ))}
      <path stroke="#9fb0de" strokeWidth="6" strokeLinecap="round" d="M40 38H88" />
      <g transform="rotate(14 182 92)">
        <path fill="#eaf2ff" d="M166 42H198V134A16 16 0 0 1 166 134Z" />
        <path className="ac-fill" fill="#f0305c" d="M171 74H193V134A11 11 0 0 1 171 134Z" />
        <rect x="161" y="32" width="42" height="17" rx="6" fill="#8d5cf0" />
      </g>
    </>
  ),
  forms: (
    <>
      <path fill="#fff" d="M58 16H132L164 48V142A12 12 0 0 1 152 154H58A12 12 0 0 1 46 142V28A12 12 0 0 1 58 16Z" />
      <path fill="#cfd9f5" d="M132 16L164 48H142A10 10 0 0 1 132 38Z" />
      <text x="88" y="66" textAnchor="middle" fontSize="42" fontWeight="800" fill="#2a3590">
        17
      </text>
      <path className="ac-draw" pathLength={1} fill="none" stroke="#9fb0de" strokeWidth="6" strokeLinecap="round" d="M148 86H64" />
      <path className="ac-draw" style={i(1)} pathLength={1} fill="none" stroke="#9fb0de" strokeWidth="6" strokeLinecap="round" d="M148 104H84" />
      <g className="ac-mark">
        <circle cx="76" cy="126" r="19" fill="none" stroke="#17a673" strokeWidth="5" />
        <path d="M67 126l7 8 12-15" fill="none" stroke="#17a673" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className="ac-stamp">
        <path fill="#ff4fa3" d="M64 52A14 14 0 0 1 92 52C92 62 86 66 86 78H70C70 66 64 62 64 52Z" />
        <rect x="52" y="78" width="52" height="16" rx="6" fill="#c92a86" />
      </g>
    </>
  ),
} satisfies Record<string, ReactNode>;

/** The four things people do most, around the chat that does them. Each one opens its own demonstration. */
export function Actions({ config, onStation }: SceneProps) {
  const actions = config.actions as Action[];
  const [at] = useCycle(actions.length, 4.4);
  const board = useRef<HTMLDivElement>(null);

  // The board leans toward the pointer, and breathes when there is none.
  useEffect(() => {
    if (lite || prefersReducedMotion()) return;
    const aim = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let t = 0;
    const onMove = (e: PointerEvent) => {
      aim.x = (e.clientX / window.innerWidth) * 2 - 1;
      aim.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const tick = (_: number, dms: number) => {
      const dt = Math.min(0.05, dms / 1000);
      t += dt;
      now.x += (aim.x - now.x) * Math.min(1, dt * 3);
      now.y += (aim.y - now.y) * Math.min(1, dt * 3);
      board.current!.style.transform = `rotateX(${(4 - now.y * 6 + Math.sin(t * 0.7) * 1.6).toFixed(2)}deg) rotateY(${(9 + now.x * 9 + Math.sin(t * 0.5) * 2.4).toFixed(2)}deg)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="sc sc-actions">
      <div className="ac-board" ref={board}>
        <i className="ac-floor" />
        {actions.map((a, n) => (
          <button
            key={a.art}
            className={`ac-tile ac-tile--${n}${n === at ? ' is-on' : ''}`}
            onClick={() => {
              askDemo(a.art);
              onStation('demo');
            }}
          >
            <b>{a.title}</b>
            <svg key={n === at ? 'on' : 'off'} viewBox="0 0 220 170" aria-hidden="true">
              {art[a.art]}
            </svg>
          </button>
        ))}
        <div className="ac-hub" aria-hidden="true">
          <i />
          <i style={i(1)} />
          <span>
            <BotLogo />
          </span>
        </div>
      </div>
      <p className="ac-ask" key={at} aria-live="polite">
        {actions[at].ask}
      </p>
    </div>
  );
}
