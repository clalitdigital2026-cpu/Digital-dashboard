import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { CheckCheck } from 'lucide-react';
import { LineIcon } from '../../icons/line';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Request {
  icon: string;
  title: string;
  ask: string;
  answer: string;
  /** The room of the clinic that takes care of it. */
  room: keyof typeof rooms;
}

const v = (i: number) => ({ '--i': i }) as CSSProperties;

/** Head and shoulders, standing on (0, 0). */
const Person = ({ x, y, skin, hair, top, long, children }: { x: number; y: number; skin: string; hair: string; top: string; long?: boolean; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="cl-breathe">
      {long && <path fill={hair} d="M-31-104C-31-142 31-142 31-104V-62C31-52-31-52-31-62Z" />}
      <path fill={top} d="M-50 0C-50-46-34-64-12-66H12C34-64 50-46 50 0Z" />
      <path fill={skin} d="M-10-82H10V-64C10-54-10-54-10-64Z" />
      <circle fill={skin} cy="-102" r="25" />
      <path fill={hair} d="M-27-100C-31-138 31-138 27-100 20-116 2-120-8-118-16-116-24-110-27-100Z" />
      <circle className="cl-eye" cx="-9" cy="-100" r="2.8" />
      <circle className="cl-eye" cx="9" cy="-100" r="2.8" />
      <path fill="none" stroke="#8c3d3d" strokeWidth="2.6" strokeLinecap="round" d="M-7-89Q0-83 7-89" />
      {children}
    </g>
  </g>
);

const Done = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="cl-pop" style={v(9)}>
      <circle r="24" fill="#25d366" stroke="#fff" strokeWidth="4" />
      <path d="M-10 1l7 8L11-8" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </g>
);

/** Each room is 330x250, with its floor at the bottom. What carries a cl- class moves only while the room is at work. */
const rooms = {
  doctor: {
    x: 960,
    y: 326,
    art: (
      <>
        <rect width="330" height="250" fill="#ffe9d6" />
        <path fill="#f3cfae" d="M0 214H330V250H0Z" />
        <rect x="22" y="26" width="74" height="92" rx="6" fill="#8fd0f5" stroke="#fff" strokeWidth="6" />
        <path stroke="#fff" strokeWidth="5" d="M59 28V116M24 72H94" />
        <rect x="240" y="30" width="62" height="80" rx="5" fill="#fff" />
        <path fill="#ff5aa8" transform="translate(271 68) scale(1.9)" d="M0 9C-13 0-11-10-5-10-2-10 0-7 0-5 0-7 2-10 5-10 11-10 13 0 0 9Z" />
        <Person x={168} y={196} skin="#f2c19c" hair="#5b2d1e" top="#fff" long>
          <path fill="none" stroke="#1c8f9e" strokeWidth="5" strokeLinecap="round" d="M-20-62C-22-36-8-24 0-24 8-24 22-36 20-62M0-24V-14" />
          <circle cy="-10" r="6" fill="#1c8f9e" />
        </Person>
        <rect x="28" y="180" width="274" height="16" rx="6" fill="#a8623a" />
        <path fill="#8a4c2b" d="M44 196H60V250H44ZM270 196H286V250H270Z" />
        <path fill="#2a3566" d="M42 126H110A5 5 0 0 1 115 131V170H37V131A5 5 0 0 1 42 126ZM70 170H82V180H70Z" />
        <path fill="#6fe3c1" d="M46 134H106V162H46Z" />
        <g className="cl-paper">
          <rect x="226" y="112" width="66" height="74" rx="5" fill="#fff" stroke="#d5dcef" strokeWidth="2" />
          <path fill="none" stroke="#7a88b8" strokeWidth="4" strokeLinecap="round" d="M238 130H280" />
          <path className="cl-write" pathLength={1} fill="none" stroke="#1a56c4" strokeWidth="4" strokeLinecap="round" d="M280 146H240M280 159H250M262 173C256 165 250 180 242 171" />
        </g>
        <Done x={292} y={112} />
      </>
    ),
  },
  nurse: {
    x: 620,
    y: 326,
    art: (
      <>
        <rect width="330" height="250" fill="#d9f5ec" />
        <path fill="#a7dccb" d="M0 214H330V250H0Z" />
        <rect x="22" y="22" width="104" height="66" rx="6" fill="#fff" />
        <path stroke="#c4e6db" strokeWidth="4" d="M22 55H126M74 22V88" />
        <path fill="#ff8fc7" d="M36 36H46V52H36ZM52 40H62V52H52Z" />
        <path fill="#5cb8f0" d="M86 34H96V52H86ZM102 40H112V52H102ZM36 68H46V84H36Z" />
        <path fill="#ffc857" d="M86 68H112V84H86Z" />
        <Person x={92} y={196} skin="#c98d63" hair="#23160f" top="#19a7a0">
          <path fill="#fff" d="M-14-62L0-44 14-62 8-66H-8Z" />
        </Person>
        <rect x="24" y="180" width="282" height="16" rx="6" fill="#fff" />
        <path fill="#b9d8d0" d="M36 196H294V250H36Z" />
        <path stroke="#fff" strokeWidth="4" d="M165 198V250" />
        <rect x="158" y="150" width="88" height="30" rx="5" fill="#6c7bd1" />
        {[0, 1, 2].map((n) => (
          <g key={n} transform={`translate(${170 + n * 25} 112)`}>
            <path fill="#fff" opacity=".9" d="M0 0H15V50A7.5 7.5 0 0 1 0 50Z" />
            <path className="cl-fill" style={v(n)} fill="#e0244e" d="M2 14H13V50A5.5 5.5 0 0 1 2 50Z" />
            <rect x="-2" y="-8" width="19" height="11" rx="3" fill={['#b04cd8', '#ff6f91', '#3f8cff'][n]} />
          </g>
        ))}
        <g className="cl-paper">
          <rect x="230" y="26" width="76" height="72" rx="8" fill="#fff" />
          <path fill="#ff4fa3" d="M238 26H298A8 8 0 0 1 306 34V46H230V34A8 8 0 0 1 238 26Z" />
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <rect key={n} className={n === 4 ? 'cl-day' : undefined} x={240 + (n % 3) * 21} y={n < 3 ? 56 : 76} width="13" height="13" rx="3" fill="#cfd8f2" />
          ))}
        </g>
        <Done x={302} y={28} />
      </>
    ),
  },
  office: {
    x: 960,
    y: 586,
    art: (
      <>
        <rect width="330" height="270" fill="#e6defc" />
        <path fill="#fff" opacity=".8" d="M24 30H150V40H24ZM24 78H150V88H24Z" />
        {['#ff8fc7', '#6c7bd1', '#19a7a0', '#ffc857', '#ff8fc7', '#6c7bd1', '#5cb8f0'].map((c, n) => (
          <rect key={n} x={30 + n * 16} y={n % 3 ? 48 : 44} width="12" height={n % 3 ? 30 : 34} rx="2" fill={c} />
        ))}
        <Person x={106} y={200} skin="#f6cfae" hair="#e0a13c" top="#ff5fae">
          <path fill="none" stroke="#2a3566" strokeWidth="5" d="M-27-102C-27-136 27-136 27-102" />
          <rect x="-32" y="-108" width="10" height="20" rx="5" fill="#2a3566" />
          <rect x="22" y="-108" width="10" height="20" rx="5" fill="#2a3566" />
          <path fill="none" stroke="#2a3566" strokeWidth="3.5" strokeLinecap="round" d="M-27-90C-26-78-16-76-9-77" />
        </Person>
        <path fill="#7d5bd6" d="M16 184H314A6 6 0 0 1 320 190V202H10V190A6 6 0 0 1 16 184Z" />
        <path fill="#9d80ea" d="M22 202H308V270H22Z" />
        <path fill="#fff" transform="translate(165 238) scale(1.7)" d="M0 9C-13 0-11-10-5-10-2-10 0-7 0-5 0-7 2-10 5-10 11-10 13 0 0 9Z" />
        <g className="cl-print">
          <rect x="222" y="70" width="70" height="84" rx="4" fill="#fff" />
          <text x="257" y="108" textAnchor="middle" fontSize="32" fontWeight="800" fill="#d5149a">
            17
          </text>
          <path stroke="#a9b4d8" strokeWidth="4" strokeLinecap="round" d="M234 124H280M234 138H280" />
        </g>
        <path fill="#2a3566" d="M214 138H300A8 8 0 0 1 308 146V184H206V146A8 8 0 0 1 214 138Z" />
        <circle className="cl-led" cx="222" cy="152" r="5" fill="#48edac" />
        <path stroke="#5a69a8" strokeWidth="5" strokeLinecap="round" d="M222 170H292" />
        <Done x={296} y={74} />
      </>
    ),
  },
  door: {
    x: 620,
    y: 586,
    art: (
      <>
        <rect width="330" height="270" fill="#cfe4ff" />
        <path fill="#9fb8e6" d="M0 246H330V270H0Z" />
        <path fill="#ffe7ae" d="M88 86H242V250H88Z" />
        <path fill="#fff3d3" d="M108 180H222V250H108Z" />
        <g className="cl-door">
          <rect x="88" y="86" width="77" height="164" fill="#7cc4f2" stroke="#fff" strokeWidth="7" />
          <path stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M150 158V190" />
        </g>
        <g className="cl-door cl-door--left">
          <rect x="165" y="86" width="77" height="164" fill="#7cc4f2" stroke="#fff" strokeWidth="7" />
          <path stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M180 158V190" />
        </g>
        <circle cx="165" cy="44" r="33" fill="#fff" stroke="#3a4a92" strokeWidth="6" />
        <path className="cl-hour" stroke="#3a4a92" strokeWidth="6" strokeLinecap="round" d="M165 44V28" />
        <path className="cl-minute" stroke="#ff4fa3" strokeWidth="4" strokeLinecap="round" d="M165 44V20" />
        <g className="cl-sign">
          <rect x="254" y="112" width="68" height="38" rx="9" fill="#12a150" />
          <text x="288" y="139" textAnchor="middle" fontSize="23" fontWeight="800" fill="#fff">
            פתוח
          </text>
        </g>
        <path fill="#d86f4a" d="M24 214H66L60 250H30Z" />
        <path fill="#23a56d" d="M45 214C14 200 14 168 22 156 38 166 45 184 45 214ZM45 214C76 200 76 168 68 156 52 166 45 184 45 214ZM45 214C32 180 38 152 45 138 52 152 58 180 45 214Z" />
      </>
    ),
  },
};

type Phase = 'ask' | 'fly' | 'work' | 'back' | 'done';

const tree = (x: number, s: number, i: number) => (
  <g transform={`translate(${x} 858) scale(${s})`}>
    <g className="cl-tree" style={v(i)}>
      <path fill="#5b3a7a" d="M-7 0L-4-90H4L7 0Z" />
      <path fill="#1f8f77" d="M0-206C48-206 66-160 54-126 76-88 40-52 0-54-40-52-76-88-54-126-66-160-48-206 0-206Z" />
      <path fill="#39b893" d="M-4-196C30-196 42-166 34-142 14-128-30-134-42-158-38-180-24-196-4-196Z" />
    </g>
  </g>
);

/** A message leaves the phone, the right room of the clinic wakes up and takes care of it, and the answer flies back. */
export function Clinic({ config }: SceneProps) {
  const requests = config.requests as Request[];
  const [at, pick] = useCycle(requests.length, 10);
  const [turn, setTurn] = useState(0);
  const [phase, setPhase] = useState<Phase>('ask');
  const path = useRef<SVGPathElement>(null);
  const bubble = useRef<SVGGElement>(null);
  const request = requests[at];
  const room = rooms[request.room];
  const end = { x: room.x + 165, y: room.y + 130 };

  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      setPhase('done');
      return;
    }
    setPhase('ask');
    const line = path.current!;
    const el = bubble.current!;
    const length = line.getTotalLength();
    const spot = { p: 0 };
    const place = () => {
      const q = line.getPointAtLength(length * spot.p);
      el.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
    };
    place();
    const tl = gsap
      .timeline()
      .set(el, { opacity: 0 })
      .call(setPhase, ['fly'], 0.9)
      .set(el, { opacity: 1 }, 0.9)
      .to(spot, { p: 1, duration: 1.15, ease: 'power2.inOut', onUpdate: place }, 0.9)
      .to(el, { opacity: 0, duration: 0.2 }, 2)
      .call(setPhase, ['work'], 2)
      .call(setPhase, ['back'], 5)
      .set(el, { opacity: 1 }, 5)
      .to(spot, { p: 0, duration: 1.05, ease: 'power2.inOut', onUpdate: place }, 5)
      .to(el, { opacity: 0, duration: 0.2 }, 5.95)
      .call(setPhase, ['done'], 6);
    return () => void tl.kill();
  }, [at, turn]);

  // Picking the same request again plays it again.
  const choose = (i: number) => {
    if (i === at) setTurn((n) => n + 1);
    pick(i);
  };

  const awake = phase === 'work' || phase === 'back' || phase === 'done';
  const back = phase === 'back';
  return (
    <div className="sc sc-clinic">
      <svg className="cl-art" viewBox="0 0 1920 1080">
        <defs>
          <radialGradient id="cl-ground">
            <stop offset="0" stopColor="#ff5acb" stopOpacity=".5" />
            <stop offset="1" stopColor="#ff5acb" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="cl-wall" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#c9d3f7" />
          </linearGradient>
          <filter id="cl-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>
        <ellipse cx="955" cy="862" rx="500" ry="44" fill="url(#cl-ground)" />
        {tree(1340, 1.12, 0)}
        {tree(1296, 0.7, 2)}
        <rect x="606" y="312" width="698" height="558" rx="16" fill="url(#cl-wall)" />
        <path fill="#0c9b8f" d="M590 296H1320A10 10 0 0 1 1330 306V318H580V306A10 10 0 0 1 590 296Z" />
        <g className="cl-flag">
          <rect x="808" y="240" width="294" height="62" rx="16" fill="#fff" />
          <path fill="#25d366" d="M850 252a19 19 0 1 1-9 36l-11 3 3-11a19 19 0 0 1 17-28Z" />
          <path fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" d="M842 268h16M842 276h10" />
          <text x="982" y="282" textAnchor="middle" fontSize="33" fontWeight="800" fill="#17306e">
            {String(config.sign ?? '')}
          </text>
        </g>
        {Object.entries(rooms).map(([id, r]) => {
          const on = awake && id === request.room;
          return (
            <g key={id} className={`cl-room${on ? ' is-on' : ''}`} transform={`translate(${r.x} ${r.y})`} onClick={() => choose(Math.max(0, requests.findIndex((q) => q.room === id)))}>
              <rect className="cl-halo" width="330" height={id === 'office' || id === 'door' ? 270 : 250} rx="8" filter="url(#cl-glow)" />
              <svg width="330" height={id === 'office' || id === 'door' ? 270 : 250} key={on ? `${at}-${turn}` : 'off'}>
                {r.art}
                <rect className="cl-dim" width="330" height="270" />
              </svg>
            </g>
          );
        })}
        <path ref={path} className="cl-way" d={`M1424 460C1350 430 ${end.x + 190} ${end.y - 60} ${end.x} ${end.y}`} />
        <g ref={bubble} className={`cl-bubble${back ? ' is-back' : ''}`} opacity="0">
          <circle r="62" />
          <path d="M-26-30H26A14 14 0 0 1 40-16V12A14 14 0 0 1 26 26H-6L-24 42V26H-26A14 14 0 0 1-40 12V-16A14 14 0 0 1-26-30Z" />
          {back ? <path className="cl-tick" d="M-15-2L-4 9 17-12" /> : <path className="cl-tick" d="M-20-10H20M-20 4H6" />}
        </g>
      </svg>
      <div className="cl-phone">
        <div className="cl-head">
          <span>
            <LineIcon name="clinic" size={34} stroke={2} />
          </span>
          <b>{String(config.name ?? '')}</b>
        </div>
        <div className="cl-chat" key={`${at}-${turn}`}>
          <p className="is-mine">
            {request.ask}
            <CheckCheck size={24} className={awake ? 'is-read' : ''} />
          </p>
          {phase === 'done' ? (
            <p>{request.answer}</p>
          ) : (
            awake && (
              <p className="cl-typing">
                <i />
                <i />
                <i />
              </p>
            )
          )}
        </div>
        <div className="cl-menu">
          {requests.map((r, i) => (
            <button key={r.title} className={i === at ? 'is-on' : ''} aria-pressed={i === at} onClick={() => choose(i)}>
              <LineIcon name={r.icon} size={34} stroke={2} />
              {r.title}
            </button>
          ))}
        </div>
      </div>
      <p className="sc-note">{String(config.note ?? '')}</p>
    </div>
  );
}
