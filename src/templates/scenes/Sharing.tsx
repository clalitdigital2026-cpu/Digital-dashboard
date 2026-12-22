import { useState } from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import { LineIcon } from '../../icons/line';
import type { SceneProps } from './index';

interface Place {
  name: string;
  field: string;
  icon: string;
}

/** The drawing is symmetric around this line, so only the right side is written down. */
const MIDDLE = 1130;
const SPOTS = [
  { at: [1408, 362], chip: [1312, 516], from: [1158, 762], bends: [1172, 630, 1214, 516], to: [1318, 436] },
  { at: [1655, 538], chip: [1360, 618], from: [1186, 770], bends: [1236, 654, 1340, 610], to: [1534, 588] },
  { at: [1615, 780], chip: [1346, 736], from: [1222, 786], bends: [1290, 726, 1400, 730], to: [1496, 790] },
];
const flip = (p: number[]) => p.map((v, i) => (i % 2 ? v : 2 * MIDDLE - v));
const spots = [...SPOTS, ...SPOTS.map((s) => ({ at: flip(s.at), chip: flip(s.chip), from: flip(s.from), bends: flip(s.bends), to: flip(s.to) }))];

/** Isometric drawing: a runs right and down, b runs left and down, z goes up. */
const iso = (a: number, b: number, z: number) => `${((a - b) * 0.866).toFixed(1)} ${((a + b) / 2 - z).toFixed(1)}`;
const face = (...points: string[]) => `M${points.join('L')}Z`;

function Box({ a, b, w, d, h, z = 0, tone = 0 }: { a: number; b: number; w: number; d: number; h: number; z?: number; tone?: number }) {
  const [A, B, H] = [a + w, b + d, z + h];
  const windows: string[] = [];
  for (let up = z + 12; up < H - 12; up += 17) {
    for (let n = 7; n < w - 9; n += 14) windows.push(face(iso(a + n, B, up), iso(a + n + 8, B, up), iso(a + n + 8, B, up + 9), iso(a + n, B, up + 9)));
    for (let n = 7; n < d - 9; n += 14) windows.push(face(iso(A, b + n, up), iso(A, b + n + 8, up), iso(A, b + n + 8, up + 9), iso(A, b + n, up + 9)));
  }
  return (
    <>
      <path d={face(iso(a, B, z), iso(A, B, z), iso(A, B, H), iso(a, B, H))} fill={tone ? '#6fd3e8' : '#d3e2f7'} />
      <path d={face(iso(A, b, z), iso(A, B, z), iso(A, B, H), iso(A, b, H))} fill={tone ? '#3d9fc4' : '#9fb9e0'} />
      <path d={face(iso(a, b, H), iso(A, b, H), iso(A, B, H), iso(a, B, H))} fill={tone ? '#b4f0fa' : '#f6faff'} />
      <path d={windows.join('')} fill="#1c5fa8" opacity="0.8" />
    </>
  );
}

const Tree = ({ a, b }: { a: number; b: number }) => {
  const [x, y] = iso(a, b, 10).split(' ');
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0v-9" stroke="#9a6a43" strokeWidth="3" />
      <circle cy="-16" r="9" fill="#37c98f" />
      <circle cx="-2.5" cy="-18.5" r="5" fill="#7af0bf" />
    </g>
  );
};

/** One building in three shapes, so the six do not look stamped. */
const Hospital = ({ kind }: { kind: number }) => {
  const [tower, right, left] = [
    [112, 66, 80],
    [96, 80, 52],
    [122, 50, 66],
  ][kind];
  return (
    <svg viewBox="-122 -132 244 268" aria-hidden="true">
      <path d={face(iso(0, 0, 0), iso(132, 0, 0), iso(132, 132, 0), iso(0, 132, 0))} fill="#0b2c74" opacity="0.6" transform="translate(0 10)" />
      <Box a={0} b={0} w={132} d={132} h={9} />
      <Tree a={16} b={112} />
      <Tree a={112} b={16} />
      <Box a={22} b={22} w={52} d={52} h={tower} z={9} />
      <Box a={74} b={28} w={38} d={46} h={right} z={9} />
      <Box a={28} b={74} w={46} d={38} h={left} z={9} />
      <Box a={74} b={74} w={30} d={30} h={17} z={9} tone={1} />
      <g transform={`translate(${iso(48, 48, tower + 9)}) matrix(.866 .5 -.866 .5 0 0)`}>
        <path d="M-6-18H6V-6H18V6H6V18H-6V6H-18V-6H-6Z" fill="#ff28b8" />
      </g>
      <Tree a={122} b={92} />
    </svg>
  );
};

/** The person in charge, with the list of approvals in hand. Feet at 0,0. */
const Person = () => (
  <svg className="sc-person" viewBox="-110 -384 220 400" aria-hidden="true">
    <ellipse rx="66" ry="13" fill="#03103a" opacity="0.5" />
    <path d="M-24-176L-22-10M22-176L22-10" stroke="#16306e" strokeWidth="34" strokeLinecap="round" />
    <path d="M-42-2q0-15 18-15h14v15ZM42-2q0-15-18-15H10v15Z" fill="#fff" />
    <path d="M0-352C-52-352-54-272-36-250H36C54-272 52-352 0-352Z" fill="#7a4128" />
    <path d="M-12-272H12V-240H-12Z" fill="#f2ae86" />
    <path d="M-44-246C-26-254 26-254 44-246 54-214 50-190 44-150H-44C-50-190-54-214-44-246Z" fill="#12a7b8" />
    <path d="M-14-250L0-214 14-250 10-256H-10Z" fill="#fff" />
    <path d="M0-214V-150" stroke="#0b7f92" strokeWidth="3" />
    <circle cy="-306" r="35" fill="#ffd3b0" />
    <path d="M-37-300C-42-362 42-362 37-300 30-318 20-328 4-332-8-320-28-318-37-300Z" fill="#8a4f2d" />
    <ellipse cx="-12" cy="-302" rx="3.8" ry="4.8" fill="#3a2233" />
    <ellipse cx="12" cy="-302" rx="3.8" ry="4.8" fill="#3a2233" />
    <circle cx="-21" cy="-292" r="6" fill="#ff8fa6" opacity="0.65" />
    <circle cx="21" cy="-292" r="6" fill="#ff8fa6" opacity="0.65" />
    <path d="M-9-289q9 9 18 0" fill="none" stroke="#3a2233" strokeWidth="3" strokeLinecap="round" />
    <path d="M-44-230Q-68-196-34-176" fill="none" stroke="#0e93a4" strokeWidth="22" strokeLinecap="round" />
    <path d="M44-230Q74-200 52-178" fill="none" stroke="#0e93a4" strokeWidth="22" strokeLinecap="round" />
    <g transform="rotate(7 12 -192)">
      <rect x="-22" y="-232" width="68" height="88" rx="9" fill="#06143f" stroke="#7fe9ff" strokeWidth="3" />
      <rect x="-15" y="-224" width="54" height="72" rx="4" fill="#f4fbff" />
      {[-212, -190, -168].map((y) => (
        <g key={y}>
          <path d={`M-8 ${y}l5 5 8-9`} fill="none" stroke="#0fae5e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M12 ${y}H32`} stroke="#9db6d8" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      ))}
    </g>
    <circle cx="-24" cy="-176" r="11" fill="#ffd3b0" />
    <circle cx="49" cy="-176" r="11" fill="#ffd3b0" />
  </svg>
);

/** The patient stands in the middle and decides, hospital by hospital, who sees what. */
export function Sharing({ config }: SceneProps) {
  const places = (config.hospitals as Place[]).slice(0, 6);
  const [ended, setEnded] = useState<number[]>([]);
  const [last, setLast] = useState(-1);
  const active = places.length - ended.length;

  const toggle = (i: number) => {
    setEnded((all) => (all.includes(i) ? all.filter((n) => n !== i) : [...all, i]));
    setLast(i);
  };
  const off = ended.includes(last);
  const place = places[last];

  return (
    <div className="sc sc-sharing">
      <svg className="sc-lines" viewBox="0 0 1920 1080" aria-hidden="true">
        <defs>
          <radialGradient id="sc-disc">
            <stop offset="0" stopColor="#8ff7ff" stopOpacity="0.95" />
            <stop offset="0.7" stopColor="#12a7d8" stopOpacity="0.55" />
            <stop offset="1" stopColor="#12a7d8" stopOpacity="0.1" />
          </radialGradient>
        </defs>
        <ellipse className="sc-halo" cx={MIDDLE} cy={792} rx={230} ry={58} />
        <ellipse className="sc-halo" cx={MIDDLE} cy={792} rx={190} ry={50} />
        <ellipse cx={MIDDLE} cy={790} rx={142} ry={36} fill="url(#sc-disc)" />
        {places.map((p, i) => {
          const { from, bends, to } = spots[i];
          const d = `M${from}C${bends} ${to}`;
          const angle = (Math.atan2(to[1] - bends[3], to[0] - bends[2]) * 180) / Math.PI;
          return (
            <g key={p.name} className={`sc-beam${ended.includes(i) ? ' is-off' : ''}${i % 2 ? ' is-blue' : ''}`}>
              <path className="sc-glow" d={d} />
              <path className="sc-core" d={d} />
              <path className="sc-light" d={d} style={{ animationDelay: `${-i * 0.55}s` }} />
              <path className="sc-tip" d="M-14-17L16 0-14 17Z" transform={`translate(${to}) rotate(${angle.toFixed(1)})`} />
            </g>
          );
        })}
      </svg>
      <Person />
      {places.map((p, i) => {
        const { at, chip } = spots[i];
        const isOff = ended.includes(i);
        return (
          <div key={p.name} className={`sc-place${isOff ? ' is-off' : ''}`}>
            <button
              className="sc-hospital"
              style={{ left: at[0], top: at[1] }}
              aria-pressed={!isOff}
              aria-label={`${p.name}, ${p.field}. ${isOff ? 'השיתוף הסתיים, לחיצה מחזירה אותו' : 'השיתוף פעיל, לחיצה מסיימת אותו'}`}
              onClick={() => toggle(i)}
            >
              <Hospital kind={i % 3} />
              <b>{p.name}</b>
            </button>
            <button className="sc-field" style={{ left: chip[0], top: chip[1] }} tabIndex={-1} aria-hidden="true" onClick={() => toggle(i)}>
              {isOff ? <Lock size={28} /> : <LineIcon name={p.icon} size={30} />}
              {p.field}
            </button>
          </div>
        );
      })}
      <div className="sc-status" aria-live="polite">
        <p key={`${last}${off}`}>
          {!place ? 'כל בית חולים רואה רק את התחום שאישרתם לו' : off ? `השיתוף עם ${place.name} הסתיים` : `${place.name}: שוב יש אישור ל${place.field}`}
        </p>
        <span>
          {active > 1 ? (
            <>
              <b>{active}</b> אישורים פעילים
            </>
          ) : active ? (
            'אישור פעיל אחד'
          ) : (
            'אין אישורים פעילים'
          )}
        </span>
        {ended.length > 0 && (
          <button
            onClick={() => {
              setEnded([]);
              setLast(-1);
            }}
          >
            <RotateCcw size={26} /> מההתחלה
          </button>
        )}
      </div>
      <small className="sc-small">איור להמחשה בלבד</small>
    </div>
  );
}
