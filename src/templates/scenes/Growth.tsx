import type { ReactNode } from 'react';
import { LineIcon } from '../../icons/line';
import { halfYear, newborn, oneYear, sixYears, threeYears } from './children';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Pillar {
  icon: string;
  title: string;
  text: string;
}

/** Each child is drawn at its own height, so the row itself is the growth chart. */
const ages: { label: string; x: number; y: number; h: number; figure: ReactNode }[] = [
  { label: 'לידה', x: 1690, y: 760, h: 118, figure: newborn },
  { label: 'חצי שנה', x: 1448, y: 728, h: 134, figure: halfYear },
  { label: 'שנה', x: 1188, y: 700, h: 182, figure: oneYear },
  { label: 'שלוש', x: 918, y: 676, h: 226, figure: threeYears },
  { label: 'שש', x: 640, y: 656, h: 280, figure: sixYears },
];

/** From the first day to the age of six, on one growing line. */
export function Growth({ config }: SceneProps) {
  const pillars = config.pillars as Pillar[];
  const [at, pick] = useCycle(ages.length, 2.6);
  const now = ages[at];
  return (
    <div className="sc sc-growth">
      <svg className="sc-lines" viewBox="0 0 1920 1080" aria-hidden="true">
        <path className="sc-ground" d="M1800 772C1500 748 1200 712 960 684S640 654 520 652" />
        <path className="sc-ground is-on" pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: 1 - (at + 0.62) / ages.length }} d="M1800 772C1500 748 1200 712 960 684S640 654 520 652" />
        <path className="sc-trend" d="M1690 666C1448 596 1188 520 918 442S700 372 640 362" />
        <g className="sc-ruler" style={{ transform: `translate(${now.x - 100}px, ${now.y}px)` }}>
          <path d={`M0 0V${-now.h}M-14 0h28M-14 ${-now.h}h28`} />
          {Array.from({ length: Math.floor(now.h / 28) }, (_, k) => (
            <path key={k} d={`M0 ${-(k + 1) * 28 + 6}h9`} opacity=".7" />
          ))}
        </g>
      </svg>
      {ages.map((a, n) => (
        <button key={a.label} className={`sc-age${n === at ? ' is-on' : ''}${n < at ? ' is-past' : ''}`} style={{ left: a.x, top: a.y }} onClick={() => pick(n)} aria-pressed={n === at}>
          <svg viewBox="-90 -300 180 310">{a.figure}</svg>
          <b>{a.label}</b>
        </button>
      ))}
      <ul className="sc-pillars">
        {pillars.map((p) => (
          <li key={p.title}>
            <LineIcon name={p.icon} size={54} stroke={1.5} />
            <span>
              <b>{p.title}</b>
              {p.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
