import type { CSSProperties, ReactNode } from 'react';

const v = (vars: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(vars).map(([k, x]) => [`--${k}`, x])) as CSSProperties;

const HEART = 'M0 26C-38 2-32-28-14-28-6-28 0-20 0-14 0-20 6-28 14-28 32-28 38 2 0 26Z';
const person = (x: number, y: number, s: number, i: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="k-shift" style={v({ y: '-3px', y2: '1px', i })}>
      <circle className="glass-solid" cy="-26" r="15" />
      <path className="glass-solid" d="M-25 34V14C-25-1-15-7 0-7S25-1 25 14v20Z" />
    </g>
  </g>
);

/** Lit-glass drawings on a 220x180 canvas. */
export const categoryIcons: Record<string, ReactNode> = {
  folder: (
    <>
      <g className="k-part" style={v({ x: '7px', y: '-7px' })}>
        <path className="glass-back" d="M58 30h38l12 13h70a11 11 0 0 1 11 11v80H58Z" />
      </g>
      <g className="k-part" style={v({ y: '-16px', i: 1 })}>
        <rect className="paper" x="66" y="42" width="102" height="80" rx="6" />
        <path className="paper-line" d="M154 58h-44M154 70h-60" />
      </g>
      <g className="folder-front">
        <path className="glass" d="M42 38a10 10 0 0 1 10-10h30a10 10 0 0 1 8 4l9 13h66a11 11 0 0 1 11 11l-4 86a11 11 0 0 1-11 10H49a11 11 0 0 1-11-11Z" />
        <path className="lit-fill k-beat" d="M66 37h8v7h7v8h-7v7h-8v-7h-7v-8h7Z" />
        <circle className="lit-fill" cx="78" cy="88" r="13" />
        <path className="lit-fill" d="M53 130c0-17 9-25 25-25s25 8 25 25Z" />
        {[84, 102, 120].map((y, i) => (
          <path key={y} className="lit-line k-draw" pathLength={1} style={v({ i: i * 2 })} d={`M160 ${y}h${i === 2 ? -28 : -44}`} />
        ))}
      </g>
    </>
  ),
  globe: (
    <>
      <circle className="glass" cx="110" cy="92" r="60" />
      <ellipse className="lit-thin" cx="110" cy="92" rx="26" ry="60" />
      <path className="lit-thin" d="M50 92h120M58 62h104M58 122h104M110 32v120" />
      <g className="k-shift" style={v({ x: '-7px', y: '-4px', x2: '3px' })}>
        <rect className="paper" x="128" y="30" width="62" height="42" rx="7" />
        <path className="paper-line" d="M178 43h-36M178 55h-24" />
      </g>
      <g className="k-shift" style={v({ x: '7px', y: '4px', i: 4 })}>
        <rect className="paper" x="26" y="104" width="64" height="42" rx="7" />
        <path className="paper-line" d="M78 117h-26M78 130h-38" />
      </g>
      <path className="lit-line k-ride" pathLength={1} d="M58 122C82 150 150 146 168 72" />
      <path className="lit-line k-ride" pathLength={1} style={v({ i: 6 })} d="M52 80C70 30 130 26 158 58" />
    </>
  ),
  chat: (
    <g className="is-green">
      <g className="k-shift" style={v({ y: '-5px', x: '-3px', y2: '2px' })}>
        <path className="glass" d="M112 24a56 54 0 0 1 0 108 58 56 0 0 1-26-6l-32 10 10-29A54 54 0 0 1 112 24Z" />
        <path
          className="lit-fill k-swing"
          style={v({ r: '9deg', o: '50% 50%' })}
          d="M92 52c4-3 8-2 10 2l5 11c1 3 0 5-3 8l-3 3c4 8 10 14 18 18l4-4c2-2 5-3 7-2l12 6c3 2 4 5 3 9-2 7-9 11-16 10-24-3-44-23-46-47 0-6 3-11 9-14Z"
        />
      </g>
      <g className="k-pop" style={v({ i: 4 })}>
        <path className="paper" d="M160 92h26a11 11 0 0 1 11 11v20a11 11 0 0 1-11 11h-6v12l-13-12h-13a11 11 0 0 1-11-11v-20a11 11 0 0 1 11-11Z" />
        {[0, 1, 2].map((i) => (
          <circle key={i} className="paper-dot k-dot" style={v({ i })} cx={158 + i * 12} cy="113" r="3.6" />
        ))}
      </g>
    </g>
  ),
  family: (
    <>
      {person(70, 98, 1.18, 0)}
      {person(150, 98, 1.18, 3)}
      {person(110, 126, 0.82, 6)}
      <g transform="translate(110 44) scale(.92)">
        <path className="heart-glow k-sonar" d={HEART} />
        <path className="heart k-beat" d={HEART} />
        <path className="lit-line k-draw" pathLength={1} d="M-22 0h11l6-11 9 19 6-8h12" strokeWidth="3" />
      </g>
    </>
  ),
  brain: (
    <>
      <path className="glass" d="M106 34c-10-12-30-10-35 4-16 0-25 15-19 28-13 8-14 28-2 37-4 16 8 30 24 29 6 14 25 16 32 4Z" />
      <path className="glass" d="M114 34c10-12 30-10 35 4 16 0 25 15 19 28 13 8 14 28 2 37 4 16-8 30-24 29-6 14-25 16-32 4Z" />
      <path className="lit-thin" d="M106 60H86l-10-12M106 84H78L64 74M106 108H88l-12 12M114 60h20l10-12M114 84h28l14-10M114 108h18l12 12" />
      {[
        'M106 60H86l-10-12',
        'M106 84H78L64 74',
        'M106 108H88l-12 12',
        'M114 60h20l10-12',
        'M114 84h28l14-10',
        'M114 108h18l12 12',
      ].map((d, i) => (
        <path key={d} className="lit-line k-ride" pathLength={1} style={v({ i: (i * 5) % 14 })} d={d} />
      ))}
      {[[76, 48], [64, 74], [76, 120], [144, 48], [156, 74], [144, 120]].map(([x, y], i) => (
        <circle key={i} className="lit-fill k-beat" style={v({ i: (i * 4) % 11 })} cx={x} cy={y} r="5" />
      ))}
    </>
  ),
  shapes: (
    <>
      <g className="k-part" style={v({ x: '-13px', y: '-9px' })}>
        <rect className="glass" x="54" y="32" width="54" height="54" rx="12" />
      </g>
      <g className="k-part" style={v({ x: '13px', y: '-9px' })}>
        <circle className="glass" cx="141" cy="59" r="27" />
      </g>
      <g className="k-part" style={v({ x: '-13px', y: '9px' })}>
        <path className="glass" d="M81 94l28 50H53Z" strokeLinejoin="round" />
      </g>
      <g className="k-part" style={v({ x: '13px', y: '9px' })}>
        <path className="glass" d="M127 92h28l14 26-14 26h-28l-14-26Z" />
      </g>
      <path className="lit-line k-ride" pathLength={1} d="M81 59h60v59H81Z" />
      <circle className="lit-fill k-beat" cx="111" cy="89" r="7" />
    </>
  ),
};

export function CategoryIcon({ name, delay = 0 }: { name: string; delay?: number }) {
  return (
    <span className="icon category-icon" style={{ '--d': `${-delay}s` } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 220 180">{categoryIcons[name] ?? categoryIcons.shapes}</svg>
    </span>
  );
}

/** Gradients shared by all icons and streams. Rendered once. */
export function SharedDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {[28, 70].map((x, k) => (
          <clipPath key={x} id={`tube-${k}`}>
            <path d={`M${x - 9} 16h18v59a9 9 0 0 1-18 0Z`} />
          </clipPath>
        ))}
        <linearGradient id="mint-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9BFBD6" />
          <stop offset="1" stopColor="#2FD79A" />
        </linearGradient>
        <linearGradient id="glass-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5CE6FF" stopOpacity=".78" />
          <stop offset=".45" stopColor="#0E86F0" stopOpacity=".62" />
          <stop offset="1" stopColor="#0A49C9" stopOpacity=".72" />
        </linearGradient>
        <linearGradient id="glass-green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8CFFD3" stopOpacity=".8" />
          <stop offset=".5" stopColor="#1FC98B" stopOpacity=".62" />
          <stop offset="1" stopColor="#07795F" stopOpacity=".75" />
        </linearGradient>
        <linearGradient id="paper-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E9FBFF" stopOpacity=".95" />
          <stop offset="1" stopColor="#8CDDFF" stopOpacity=".8" />
        </linearGradient>
        <linearGradient id="heart-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8FE2" />
          <stop offset="1" stopColor="#FF28B8" />
        </linearGradient>
        <radialGradient id="dot-glow">
          <stop offset="0" stopColor="#FFC4F0" stopOpacity=".95" />
          <stop offset=".3" stopColor="#FF4FC6" stopOpacity=".6" />
          <stop offset="1" stopColor="#FF28B8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="src-wide">
          <stop offset="0" stopColor="#FF4FC6" stopOpacity=".5" />
          <stop offset=".45" stopColor="#FF28B8" stopOpacity=".16" />
          <stop offset="1" stopColor="#923AFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="src-mid">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".3" stopColor="#FF9CE6" stopOpacity=".75" />
          <stop offset="1" stopColor="#FF28B8" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}
