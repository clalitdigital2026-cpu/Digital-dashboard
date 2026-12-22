import type { ReactNode } from 'react';
import { LineIcon } from '../../icons/line';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Pillar {
  icon: string;
  title: string;
  text: string;
}

/** Feet at 0,0. Each one is drawn at its own height, so the row itself is the growth chart. */
const ages: { label: string; x: number; y: number; h: number; figure: ReactNode }[] = [
  {
    label: 'לידה',
    x: 1690,
    y: 760,
    h: 84,
    figure: (
      <>
        <path className="g" d="M-62-8c0-34 24-52 60-52 38 0 62 18 62 40 0 12-10 16-22 16h-88c-8 0-12 0-12-4Z" />
        <circle className="l" cx="-34" cy="-46" r="21" />
        <path className="l" d="M-46-46q4 5 8 0M-26-46q4 5 8 0" />
        <path className="g" d="M2-56c4 16 4 34-4 50M28-54c8 14 8 32 2 48" opacity=".6" />
      </>
    ),
  },
  {
    label: 'חצי שנה',
    x: 1448,
    y: 728,
    h: 122,
    figure: (
      <>
        <circle className="l" cy="-92" r="27" />
        <path className="l" d="M-10-94v1M10-94v1M-9-82q9 8 18 0M0-119c0-9 9-11 12-5" />
        <path className="g" d="M-24-60c-12 22-14 44-6 56h60c8-12 6-34-6-56-14-8-34-8-48 0Z" />
        <path className="l" d="M-30-4h-26M30-4h26M-24-50l-24 14" />
        <path className="l sc-wave" d="M24-50l26-22" />
      </>
    ),
  },
  {
    label: 'שנה',
    x: 1188,
    y: 700,
    h: 168,
    figure: (
      <>
        <circle className="l" cy="-138" r="27" />
        <path className="l" d="M-10-140v1M10-140v1M-9-128q9 8 18 0" />
        <path className="g" d="M-20-106l-10 60h60l-10-60Z" />
        <path className="l" d="M-14-46l-6 44h-10M14-46l8 44h10M-20-98l-32 20" />
        <path className="l sc-wave" d="M20-98l34-16" />
      </>
    ),
  },
  {
    label: 'שלוש',
    x: 918,
    y: 676,
    h: 222,
    figure: (
      <>
        <circle className="l" cy="-190" r="28" />
        <path className="l" d="M-10-192v1M10-192v1M-9-180q9 8 18 0M-28-196c-16-4-18 14-12 24M28-196c16-4 18 14 12 24" />
        <path className="g" d="M-20-158l-18 86h76l-18-86Z" />
        <path className="l" d="M-14-72v70h-12M14-72v70h12M-22-148l-30 44" />
        <g className="sc-sway">
          <path className="l" d="M22-148l34-22M56-170c-4-24 6-40 2-64" />
          <circle className="pf" cx="56" cy="-262" r="28" />
        </g>
      </>
    ),
  },
  {
    label: 'שש',
    x: 640,
    y: 656,
    h: 282,
    figure: (
      <>
        <circle className="l" cy="-250" r="29" />
        <path className="l" d="M-10-252v1M10-252v1M-9-240q9 8 18 0M-26-262c10-22 46-24 54-2" />
        <path className="g" d="M-26-216h52v108h-52Z" />
        <path className="p" d="M-26-206c-18 4-18 74 0 78M-26-216c10 20 10 40 0 62" />
        <path className="l" d="M-14-108v106h-14M14-108v106h14M-26-204l-24 66" />
        <path className="l sc-wave" d="M26-204l40-44" />
      </>
    ),
  },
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
