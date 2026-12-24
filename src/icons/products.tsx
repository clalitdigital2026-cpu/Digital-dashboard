import type { CSSProperties, ReactNode } from 'react';

/** Per-part stagger and motion parameters for the loops in styles/icons.css */
const v = (vars: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(vars).map(([k, x]) => [`--${k}`, x])) as CSSProperties;

const HEART = 'M0 9C-13 0-11-10-5-10-2-10 0-7 0-5 0-7 2-10 5-10 11-10 13 0 0 9Z';
const heart = (x: number, y: number, s = 1, cls = 'm k-beat') => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className={cls} d={HEART} />
  </g>
);
const check = (x: number, y: number, r = 14) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="m k-pop" r={r} />
    <path className="ns k-draw" pathLength={1} d={`M${-r * 0.42} ${r * 0.04}L${-r * 0.1} ${r * 0.36}L${r * 0.46} ${-r * 0.32}`} />
  </g>
);
const typing = (x: number, y: number, gap = 9, r = 3.1, cls = 'm') =>
  [0, 1, 2].map((i) => <circle key={i} className={`${cls} k-dot`} style={v({ i })} cx={x + (i - 1) * gap} cy={y} r={r} />);
const BUBBLE = 'M16 20h50a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H40L26 76V64H16A10 10 0 0 1 6 54V30a10 10 0 0 1 10-10Z';
const DOC = 'M28 10h30l18 18v54a7 7 0 0 1-7 7H28a7 7 0 0 1-7-7V17a7 7 0 0 1 7-7Z';

/** 100x100 drawings. White line work, mint for the living part. */
export const productIcons: Record<string, ReactNode> = {
  calendar: (
    <>
      <rect className="w" x="14" y="20" width="64" height="60" rx="9" />
      <path className="w" d="M14 38h64M31 12v14M61 12v14" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} className="m k-glow" style={v({ i })} cx={30 + (i % 3) * 16} cy={51 + Math.floor(i / 3) * 14} r="3.6" />
      ))}
      <path className="wf k-flip" opacity=".9" d="M18 40h56v32a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5Z" />
      {check(76, 74, 17)}
    </>
  ),
  tubes: (
    <>
      {[28, 70].map((x, k) => (
        <g key={x}>
          <g clipPath={`url(#tube-${k})`}>
            <rect className="m k-level" style={v({ s: k ? 1.3 : 0.6, i: k * 6 })} x={x - 9} y={k ? 48 : 42} width="18" height="38" />
            {[0, 1, 2].map((i) => (
              <circle key={i} className="wf k-rise" style={v({ i: i * 4 + k * 3 })} cx={x - 4 + i * 4} cy={56 + i * 6} r="2.3" />
            ))}
          </g>
          <path className="w" d={`M${x - 14} 14h28M${x - 10} 14v61a10 10 0 0 0 20 0V14`} />
        </g>
      ))}
    </>
  ),
  pills: (
    <>
      <g transform="rotate(-45 42 42)">
        <g className="k-part" style={v({ x: '-7px' })}>
          <path className="w" d="M40 29H24a13 13 0 0 0 0 26h16Z" />
        </g>
        <g className="k-part" style={v({ x: '7px' })}>
          <path className="m" d="M44 29h16a13 13 0 0 1 0 26H44Z" />
          <path className="w" d="M44 29h16a13 13 0 0 1 0 26H44Z" />
        </g>
        {[0, 1, 2].map((i) => (
          <circle key={i} className="wf k-glow" style={v({ i: i * 2 })} cx="42" cy={35 + i * 7} r="1.7" />
        ))}
      </g>
      <g className="k-shift" style={v({ x: '3px', y: '-3px', x2: '-2px', y2: '2px' })}>
        <rect className="m" x="56" y="58" width="36" height="21" rx="10.5" transform="rotate(-45 74 68)" />
        <path className="ns" strokeWidth="3" d="M68 62l12 12" opacity=".55" />
      </g>
    </>
  ),
  'clinic-chat': (
    <>
      <circle className="wf" cx="34" cy="42" r="14" />
      <path className="wf" d="M8 88c0-18 10-27 26-27s26 9 26 27Z" />
      <path className="ns" strokeWidth="3" d="M25 63v8a4 4 0 1 0 .1 0M43 63v7a5 5 0 0 0-5 5v4M43 70a5 5 0 0 1 5 5v4" />
      <path className="ms" d="M60 14h24a9 9 0 0 1 9 9v13a9 9 0 0 1-9 9H72l-9 8v-8h-3a9 9 0 0 1-9-9V23a9 9 0 0 1 9-9Z" />
      {typing(72, 30, 9, 3)}
    </>
  ),
  summary: (
    <>
      <path className="w" d={DOC} />
      <path className="w" d="M57 11v18h18" />
      {[44, 56].map((y, i) => (
        <path key={y} className="w k-draw" style={v({ i: i * 2 })} pathLength={1} d={`M64 ${y}H${36 + i * 6}`} />
      ))}
      <path className="ms k-draw" style={v({ i: 5 })} pathLength={1} d="M66 73h-7l-4-9-6 15-5-10-3 4h-8" />
    </>
  ),
  'near-me': (
    <>
      {[0, 1, 2].map((i) => (
        <ellipse key={i} className="ms k-sonar" style={v({ i: i * 5 })} cx="50" cy="80" rx="38" ry="12" strokeWidth="3" />
      ))}
      <g className="k-shift" style={v({ y: '-5px', y2: '1px' })}>
        <path className="w" d="M50 80C33 60 25 50 25 37a25 25 0 0 1 50 0c0 13-8 23-25 43Z" />
        <circle className="m" cx="50" cy="37" r="14" />
        <path className="ns" d="M50 30v14M43 37h14" />
      </g>
    </>
  ),
  'search-doc': (
    <>
      <path className="w" d={DOC} />
      <path className="w" d="M34 30h16M34 44h28M34 57h28M34 70h16" opacity=".75" />
      <g className="k-shift" style={v({ x: '-22px', y: '-26px', x2: '2px', y2: '-14px' })}>
        <circle className="nf" cx="66" cy="66" r="16" opacity=".85" />
        <circle className="ms" cx="66" cy="66" r="16" />
        <path className="ms" d="M78 78l12 12" strokeWidth="7" />
      </g>
    </>
  ),
  'site-clalit': (
    <>
      <rect className="w" x="8" y="16" width="84" height="66" rx="10" />
      <path className="w" d="M8 33h84" />
      {[18, 27, 36].map((x, i) => (
        <circle key={x} className="m k-glow" style={v({ i: i * 2 })} cx={x} cy="24.5" r="2.8" />
      ))}
      <rect className="w" x="20" y="43" width="60" height="16" rx="8" />
      <path className="ms k-draw" pathLength={1} d="M70 51H34" />
      {[30, 50, 70].map((x, i) => (
        <circle key={x} className="m k-beat" style={v({ i: i * 2 })} cx={x} cy="70" r="5" />
      ))}
    </>
  ),
  'site-mushlam': (
    <>
      <g className="k-shift" style={v({ x: '-4px', x2: '3px' })}>
        <rect className="w" x="8" y="14" width="66" height="44" rx="8" />
        <path className="w" d="M8 28h66" />
      </g>
      <rect className="nf" x="24" y="38" width="70" height="48" rx="9" />
      <rect className="w" x="26" y="40" width="66" height="44" rx="8" />
      <path className="ms k-draw" pathLength={1} d="M36 72h26" />
      {heart(76, 58, 1.05)}
    </>
  ),
  guide: (
    <>
      <path className="w" d="M50 30C40 20 26 18 10 20v56c16-2 30 0 40 10 10-10 24-12 40-10V20c-16-2-30 0-40 10Z" />
      <path className="w" d="M50 30v56" />
      <path className="wf k-flip" opacity=".8" d="M54 33c8-7 18-9 31-9v46c-13 0-23 2-31 8Z" />
      {heart(30, 50, 1)}
      <path className="ms k-draw" pathLength={1} d="M58 54h7l4-9 5 16 4-7h6" />
    </>
  ),
  'find-doctor': (
    <>
      <circle className="w" cx="42" cy="42" r="31" />
      <path className="w" d="M65 65l23 23" strokeWidth="8" />
      <g className="k-shift" style={v({ x: '-3px', x2: '3px' })}>
        <circle className="m" cx="42" cy="34" r="9" />
        <path className="m" d="M24 60c1-11 8-16 18-16s17 5 18 16c-10 11-26 11-36 0Z" />
      </g>
      <path className="ms k-draw" pathLength={1} d="M20 32a24 24 0 0 1 16-13" strokeWidth="3" />
    </>
  ),
  rights: (
    <>
      <path className="w" d="M50 8l34 12v26c0 22-14 36-34 46C30 82 16 68 16 46V20Z" />
      <path className="ms k-draw" pathLength={1} strokeWidth="8" d="M34 49l12 12 22-25" />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="m k-glow" style={v({ i: i * 3 })} cx={36 + i * 14} cy="24" r="2.6" />
      ))}
    </>
  ),
  'wa-booking': (
    <>
      <path className="w" d={BUBBLE} />
      <path className="ms" d="M26 34h30v20H26ZM34 29v8M48 29v8" />
      <g className="k-shift" style={v({ y: '-2px' })}>
        <path className="ms k-draw" pathLength={1} d="M58 82l7 7 14-16" />
        <path className="ms k-draw" style={v({ i: 2 })} pathLength={1} d="M70 86l3 3 16-18" />
      </g>
    </>
  ),
  'wa-clinic': (
    <>
      <path className="w" d={BUBBLE} />
      <path className="ms" d="M24 54V38L41 26 58 38V54ZM41 34v14M34 41h14" />
      <g className="k-shift" style={v({ y: '-3px' })}>{check(76, 74, 16)}</g>
    </>
  ),
  'wa-mind': (
    <>
      <path className="w" d={BUBBLE} />
      <path className="ms k-draw" pathLength={1} d="M22 46C20 28 44 26 42 42 40 56 26 50 32 38 38 28 58 32 54 46 51 54 42 52 46 44 52 34 68 40 84 40" />
      <g className="k-shift" style={v({ y: '-3px' })}>{heart(74, 76, 1.5)}</g>
    </>
  ),
  'chat-actions': (
    <>
      <path className="w" d="M18 10h64a12 12 0 0 1 12 12v44a12 12 0 0 1-12 12H48L30 92V78H18A12 12 0 0 1 6 66V22a12 12 0 0 1 12-12Z" />
      {[[36, 32], [64, 32], [36, 57], [64, 57]].map(([x, y], i) => (
        <rect key={i} className="m k-beat" style={v({ i: i * 3 })} x={x - 9} y={y - 8} width="18" height="16" rx="5" />
      ))}
    </>
  ),
  approvals: (
    <>
      <path className="w" d={DOC} />
      <path className="w" d="M34 34h20M34 48h30M34 62h16" opacity=".8" />
      <g className="k-shift" style={v({ y: '-3px' })}>{check(74, 74, 18)}</g>
    </>
  ),
  'service-bot': (
    <>
      <path className="w" d="M50 12v10" />
      <circle className="m k-beat" cx="50" cy="10" r="5" />
      <rect className="w" x="20" y="24" width="60" height="44" rx="16" />
      <circle className="m k-blink" cx="38" cy="45" r="5.5" />
      <circle className="m k-blink" cx="62" cy="45" r="5.5" />
      <path className="w" d="M10 40v14M90 40v14M42 57q8 5 16 0" />
      <g className="k-shift" style={v({ y: '-3px' })}>
        <path className="ms" d="M32 80h36" strokeWidth="13" opacity=".25" />
        {typing(50, 82, 11, 3.4)}
      </g>
    </>
  ),
  reminder: (
    <>
      <g className="k-swing" style={v({ r: '13deg' })}>
        <path className="w" d="M50 12c-17 0-26 12-26 28 0 20-9 26-9 32h70c0-6-9-12-9-32 0-16-9-28-26-28Z" />
        <circle className="m" cx="50" cy="82" r="7" />
      </g>
      <path className="ms k-glow" d="M12 32c1-9 5-15 10-20M88 32c-1-9-5-15-10-20" />
      <path className="ms" d="M50 32v14l9 6" />
    </>
  ),
  'wa-locate': (
    <>
      <path className="w" d={BUBBLE} />
      {[0, 1].map((i) => (
        <circle key={i} className="ms k-sonar" style={v({ i: i * 7 })} cx="64" cy="66" r="27" strokeWidth="3" />
      ))}
      <g className="k-shift" style={v({ y: '-6px', y2: '1px' })}>
        <path className="m" d="M64 90C52 76 47 69 47 60a17 17 0 0 1 34 0c0 9-5 16-17 30Z" />
        <circle className="nf" cx="64" cy="60" r="6.5" />
      </g>
    </>
  ),
  'receive-doc': (
    <>
      <path className="w" d="M12 58v22a8 8 0 0 0 8 8h60a8 8 0 0 0 8-8V58" />
      <g className="k-shift" style={v({ y: '-9px', y2: '7px' })}>
        <path className="m" d="M34 8h24l12 12v42a5 5 0 0 1-5 5H34a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5Z" />
        <path className="ns" d="M39 30h20M39 42h20M39 54h11" strokeWidth="3.6" />
      </g>
      <path className="ms k-draw" pathLength={1} d="M78 28v18M71 40l7 8 7-8" />
    </>
  ),
  baby: (
    <>
      <circle className="w" cx="50" cy="54" r="32" />
      <path className="w" d="M18 48a8 8 0 0 0 0 15M82 48a8 8 0 0 1 0 15" />
      <path className="ms" d="M50 22c-9-3-9-14 0-14 8 0 8 11 1 10" />
      <circle className="wf k-blink" cx="39" cy="51" r="3.8" />
      <circle className="wf k-blink" cx="61" cy="51" r="3.8" />
      <path className="w" d="M38 64q12 11 24 0" />
      {heart(82, 22, 1.15)}
    </>
  ),
  pregnancy: (
    <>
      <circle className="w" cx="44" cy="15" r="9" />
      <path className="w" d="M36 32c-10 9-12 24-9 38l3 20M50 32c4 5 5 8 6 12 14 1 22 11 20 24-2 11-12 15-24 14l1 8" />
      <circle className="m k-sonar" cx="57" cy="62" r="16" opacity=".35" />
      {heart(57, 62, 1.05)}
    </>
  ),
  vaccine: (
    <>
      <g transform="rotate(45 50 50)">
        <rect className="w" x="36" y="22" width="28" height="48" rx="5" />
        <g className="k-shift" style={v({ y: '9px', y2: '0px' })}>
          <path className="w" d="M50 4v16M40 4h20" />
        </g>
        <rect className="m k-level" style={v({ s: 0.45 })} x="41" y="38" width="18" height="27" rx="2" />
        <path className="w" d="M50 70v22M36 36h8M36 48h8" />
      </g>
      <circle className="m k-rise" cx="17" cy="88" r="3.2" />
      {check(80, 78, 13)}
    </>
  ),
  growth: (
    <>
      <path className="w" d="M80 10v80M80 20h-9M80 36h-13M80 52h-9M80 68h-13M80 84h-9" />
      <g className="k-grow">
        <circle className="wf" cx="36" cy="36" r="11" />
        <path className="wf" d="M22 88V62c0-9 5-13 14-13s14 4 14 13v26Z" />
      </g>
      <path className="ms k-shift" style={v({ y: '-5px', y2: '2px' })} d="M14 22h46" strokeDasharray="5 7" />
      {heart(36, 66, 0.75)}
    </>
  ),
  'family-home': (
    <>
      <path className="w" d="M10 48L50 12l40 36M20 42v44h60V42" />
      <g className="k-shift" style={v({ y: '-2px' })}>
        <circle className="wf" cx="37" cy="52" r="6.5" />
        <path className="wf" d="M26 80V70c0-6 4-9 11-9s11 3 11 9v10Z" />
      </g>
      <g className="k-shift" style={v({ y: '-3px', i: 3 })}>
        <circle className="m" cx="62" cy="59" r="5.5" />
        <path className="m" d="M53 80v-7c0-5 3-7 9-7s9 2 9 7v7Z" />
      </g>
      {heart(50, 33, 0.72)}
    </>
  ),
  neta: (
    <>
      <circle className="w" cx="50" cy="44" r="25" />
      <path className="w" d="M22 48v-6a28 28 0 0 1 56 0v6M78 50c0 14-8 20-20 21" />
      <rect className="m" x="15" y="42" width="10" height="17" rx="5" />
      <rect className="m" x="75" y="42" width="10" height="17" rx="5" />
      <circle className="wf k-blink" cx="41" cy="43" r="3.6" />
      <circle className="wf k-blink" cx="59" cy="43" r="3.6" />
      <path className="ms" d="M41 53q9 7 18 0" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} className="ms k-wave" style={v({ i })} d={`M${30 + i * 10} ${i % 2 ? 82 : 85}v${i % 2 ? 12 : 6}`} />
      ))}
    </>
  ),
  'voice-search': (
    <>
      <circle className="w" cx="44" cy="44" r="33" />
      <path className="w" d="M68 68l21 21" strokeWidth="8" />
      {[14, 26, 36, 22, 12].map((h, i) => (
        <path key={i} className="ms k-wave" style={v({ i })} strokeWidth="5.4" d={`M${26 + i * 9} ${44 - h / 2}v${h}`} />
      ))}
    </>
  ),
  'ai-summary': (
    <>
      {[22, 38, 54, 70].map((y, i) => (
        <path key={y} className="w k-shift" style={v({ x: '7px', i })} d={`M${60 + (i % 2) * 6} ${y}h${26 - (i % 2) * 6}`} opacity=".8" />
      ))}
      <path className="ms k-ride" pathLength={1} d="M58 22C46 22 48 46 38 46M58 70C46 70 48 50 38 48" />
      <rect className="w" x="8" y="28" width="30" height="38" rx="7" />
      <path className="ms k-draw" pathLength={1} d="M16 41h14" />
      <path className="ms k-draw" style={v({ i: 3 })} pathLength={1} d="M16 53h9" />
      <path className="m k-pop" d="M23 74l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
    </>
  ),
  neurons: (
    <>
      <path className="w" d="M50 50L22 24M50 50l28-28M50 50L16 62M50 50l34 14M50 50L48 90M22 24l-6 38M78 22l6 42M16 62l32 28 36-26" opacity=".6" strokeWidth="3" />
      <path className="ms k-ride" pathLength={1} d="M22 24l28 26 34 14" />
      <path className="ms k-ride" style={v({ i: 5 })} pathLength={1} d="M78 22L50 50 48 90" />
      <path className="ms k-ride" style={v({ i: 9 })} pathLength={1} d="M16 62l34-12 28-28" />
      {[[22, 24], [78, 22], [16, 62], [84, 64], [48, 90]].map(([x, y], i) => (
        <circle key={i} className="wf k-beat" style={v({ i: i * 2 })} cx={x} cy={y} r="6.5" />
      ))}
      <circle className="m k-beat" cx="50" cy="50" r="13" />
    </>
  ),
  recommend: (
    <>
      <path className="w" d="M14 24h72M14 50h72M14 76h72" />
      {[[34, 24], [64, 50], [44, 76]].map(([x, y], i) => (
        <g key={i} className="k-shift" style={v({ x: i % 2 ? '-22px' : '20px', x2: i % 2 ? '8px' : '-10px', i: i * 2 })}>
          <circle className="nf" cx={x} cy={y} r="10" />
          <circle className="m" cx={x} cy={y} r="8.5" />
        </g>
      ))}
    </>
  ),
  'video-doctor': (
    <>
      <rect className="w" x="22" y="14" width="56" height="58" rx="10" />
      <circle className="wf" cx="50" cy="36" r="9" />
      <path className="wf" d="M32 71c0-14 6-21 18-21s18 7 18 21Z" />
      <path className="ns" strokeWidth="2.6" d="M44 52v6a6 6 0 0 0 12 0v-6" />
      <path className="ms k-glow" d="M13 32a18 18 0 0 0 0 22M87 32a18 18 0 0 1 0 22" />
      <path className="ms k-glow" style={v({ i: 2 })} d="M4 24a32 32 0 0 0 0 38M96 24a32 32 0 0 1 0 38" />
      <circle className="m k-beat" cx="50" cy="85" r="6.5" />
    </>
  ),
  consent: (
    <>
      <path className="w" d={DOC} />
      <path className="w" d="M35 32h20M35 45h28" opacity=".75" />
      <path className="ms k-draw" pathLength={1} d="M32 72c5-14 10-12 8-2s6 6 9-3 5-3 5 3 7 2 11-2" />
      <g className="k-shift" style={v({ x: '-26px', y: '4px', x2: '-4px', y2: '-2px' })}>
        <path className="wf" d="M66 72l2-10 20-22 8 8-20 22Z" />
      </g>
    </>
  ),
  telemedicine: (
    <>
      <rect className="w" x="8" y="16" width="84" height="54" rx="8" />
      <path className="w" d="M50 70v14M32 86h36" />
      <path className="ms k-draw" strokeWidth="5.6" pathLength={1} d="M16 45h16l6-14 10 28 8-20 5 6h23" />
      <circle className="m k-beat" cx="82" cy="26" r="4" />
    </>
  ),
  accessibility: (
    <>
      <circle className="w" cx="50" cy="50" r="40" />
      <g className="k-spin" style={{ transformOrigin: '50px 50px', transformBox: 'view-box' }}>
        <circle className="m" cx="50" cy="10" r="5.5" />
      </g>
      <circle className="m k-beat" cx="50" cy="29" r="7" />
      <path className="w" d="M28 43c14 5 30 5 44 0M42 47v14l-6 18M58 47v14l6 18M42 61h16" />
    </>
  ),
  alerts: (
    <>
      <rect className="w" x="10" y="16" width="62" height="20" rx="8" />
      <rect className="w" x="10" y="44" width="62" height="20" rx="8" opacity=".75" />
      <rect className="w" x="10" y="72" width="62" height="16" rx="8" opacity=".45" />
      <path className="ms k-draw" pathLength={1} d="M22 26h26" />
      <path className="ms k-draw" style={v({ i: 3 })} pathLength={1} d="M22 54h34" />
      <g className="k-swing" style={v({ r: '16deg' })}>
        <path className="nf" d="M78 10c-12 0-17 8-17 18 0 12-5 15-5 20h44c0-5-5-8-5-20 0-10-5-18-17-18Z" />
        <path className="m" d="M78 14c-9 0-13 6-13 15 0 10-4 12-4 16h34c0-4-4-6-4-16 0-9-4-15-13-15Z" />
      </g>
      <circle className="m k-sonar" cx="78" cy="50" r="6" />
    </>
  ),
  offline: (
    <>
      <path className="w" d="M20 74a16 16 0 0 1 2-32 25 25 0 0 1 48-4 18 18 0 0 1 10 34" />
      <path className="w" opacity=".5" d="M16 18l66 66" />
      <rect className="nf" x="34" y="50" width="34" height="42" rx="8" />
      <rect className="w" x="36" y="50" width="30" height="40" rx="7" />
      {heart(51, 69, 0.9)}
    </>
  ),
  languages: (
    <>
      <path className="w" d="M14 14h40a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H32L20 61V50h-6a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8Z" />
      <path className="w" d="M24 41l10-21 10 21M28 34h12" />
      <path className="m k-pop" d="M52 44h34a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8h-4v11L70 80H52a8 8 0 0 1-8-8V52a8 8 0 0 1 8-8Z" />
      {typing(69, 62, 11, 3.6, 'nf')}
    </>
  ),
  refund: (
    <>
      <path className="w" d="M20 8h44v66l-7.3-6-7.3 6-7.4-6-7.3 6-7.4-6-7.3 6Z" />
      <path className="ms k-draw" pathLength={1} d="M30 24h24" />
      <path className="ms k-draw" style={v({ i: 2 })} pathLength={1} d="M30 37h16" />
      <circle className="m k-pop" cx="70" cy="70" r="21" />
      <path className="ns" d="M62 78V63h6a5 5 0 0 1 5 5v5M78 62v15h-6a5 5 0 0 1-5-5v-5" />
    </>
  ),
  workshops: (
    <>
      <rect className="w" x="10" y="14" width="80" height="52" rx="9" />
      <circle className="m k-beat" cx="50" cy="33" r="8" />
      <path className="ms" d="M35 54c2-13 28-13 30 0" />
      {[22, 50, 78].map((x, i) => (
        <g key={x} className="k-glow" style={v({ i: i * 2 })}>
          <circle className="w" cx={x} cy="78" r="5.5" />
          <path className="w" d={`M${x - 10} 95c1-10 19-10 20 0`} />
        </g>
      ))}
    </>
  ),
  lungs: (
    <>
      <path className="ms k-draw" pathLength={1} d="M50 8v30M50 38c0 7-6 10-14 14M50 38c0 7 6 10 14 14" />
      <path className="w" d="M42 24c-3-6-10-5-15 3C17 42 10 60 10 76c0 13 9 15 18 11 9-4 14-7 14-17Z" />
      <path className="w" d="M58 24c3-6 10-5 15 3 10 15 17 33 17 49 0 13-9 15-18 11-9-4-14-7-14-17Z" />
      <circle className="m k-beat" cx="73" cy="64" r="7" />
      <path className="ms k-glow" d="M26 58c-3 5-4 10-4 15M33 62c-2 4-3 7-3 11" />
    </>
  ),
  landing: (
    <g className="k-swing">
      <path className="m" d="M10 40C10 4 90 4 90 40c-8-7-18-7-26.7 0-8-7-18.6-7-26.6 0C28 33 18 33 10 40Z" />
      <path className="w" d="M10 40l27 24M36.7 40 43 62M63.3 40 57 62M90 40 63 64" />
      <rect className="w" x="32" y="62" width="36" height="32" rx="5" />
      <path className="w" d="M32 78h36" />
      <path className="ms k-glow" d="M40 70h9M40 86h9" />
      <circle className="m k-beat" cx="60" cy="70" r="2.6" />
      <circle className="m k-beat" cx="60" cy="86" r="2.6" />
    </g>
  ),
  equipment: (
    <>
      <circle className="w" cx="40" cy="66" r="24" />
      <circle className="m k-beat" cx="40" cy="66" r="6" />
      <g className="k-spin" style={{ transformOrigin: '40px 66px', transformBox: 'view-box' }}>
        <path className="ms" d="M40 46v11M40 75v11M20 66h11M49 66h11" />
      </g>
      <path className="w" d="M28 10h8l6 32h30l8 34h9M40 28h24" />
      <circle className="w" cx="78" cy="85" r="7" />
    </>
  ),
};

export function ProductIcon({ name, delay = 0, className = '' }: { name: string; delay?: number; className?: string }) {
  return (
    <span className={`icon ${className}`} style={{ '--d': `${-delay}s` } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 100 100">{productIcons[name] ?? productIcons.calendar}</svg>
    </span>
  );
}
