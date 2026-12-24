import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { BotLogo } from '../screens/bot-shell';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Approval {
  art: keyof typeof art;
  title: string;
  /** A smaller line under the title. */
  sub?: string;
  ask: string;
}

const i = (n: number) => ({ '--i': n }) as CSSProperties;
const HEART = 'M0 9C-13 0-11-10-5-10-2-10 0-7 0-5 0-7 2-10 5-10 11-10 13 0 0 9Z';

/** 240x190 drawings at the head of each document. */
const art = {
  health: (
    <>
      <rect width="240" height="190" fill="#d8f7ea" />
      <circle cx="120" cy="92" r="70" fill="#fff" />
      <g transform="translate(120 92) scale(5)">
        <path className="ap-beat" fill="#ff4f8f" d={HEART} />
      </g>
      <path className="ap-pulse" pathLength={1} fill="none" stroke="#0c9b8f" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" d="M10 98H74L88 72 106 128 124 58 142 112 152 98H230" />
    </>
  ),
  summary: (
    <>
      <rect width="240" height="190" fill="#dfe6ff" />
      <g className="ap-page ap-page--he">
        <rect x="104" y="34" width="104" height="128" rx="10" fill="#fff" />
        <text x="156" y="82" textAnchor="middle" fontSize="42" fontWeight="800" fill="#2a4bd0">
          אב
        </text>
        <path stroke="#b9c6f2" strokeWidth="6" strokeLinecap="round" d="M194 104H122M194 120H138M194 136H128" />
      </g>
      <g className="ap-page ap-page--en">
        <rect x="32" y="34" width="104" height="128" rx="10" fill="#fff" />
        <text x="84" y="82" textAnchor="middle" fontSize="42" fontWeight="800" fill="#d5149a">
          Ab
        </text>
        <path stroke="#f5bfe2" strokeWidth="6" strokeLinecap="round" d="M46 104H118M46 120H102M46 136H112" />
      </g>
      <g className="ap-swap">
        <circle cx="120" cy="98" r="24" fill="#2a3590" stroke="#fff" strokeWidth="5" />
        <path fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" d="M108 92H131L125 86M132 104H109L115 110" />
      </g>
    </>
  ),
  child: (
    <>
      <rect width="240" height="190" fill="#ffeccb" />
      <path fill="#ffd48a" d="M0 158H240V190H0Z" />
      <g className="ap-float">
        <ellipse cx="198" cy="50" rx="21" ry="26" fill="#ff6fb5" />
        <path fill="none" stroke="#b77a3a" strokeWidth="3" d="M198 76C190 96 206 112 196 132" />
      </g>
      <path fill="#8fc7f7" d="M34 190V146C34 128 70 122 110 122S186 128 186 146V190Z" />
      <path fill="#6fb0ea" d="M34 146C70 132 150 132 186 146V158C150 144 70 144 34 158Z" />
      <circle cx="104" cy="88" r="41" fill="#f6cfae" />
      <path fill="#7a4322" d="M62 84C58 28 150 28 146 84 134 62 112 56 98 58 82 56 68 68 62 84Z" />
      <circle cx="80" cy="104" r="9" fill="#ff9f8f" opacity=".7" />
      <circle cx="128" cy="104" r="9" fill="#ff9f8f" opacity=".7" />
      <path fill="none" stroke="#4a2430" strokeWidth="4" strokeLinecap="round" d="M80 91Q86 97 92 91M116 91Q122 97 128 91" />
      <g transform="rotate(24 112 112)">
        <rect x="108" y="106" width="66" height="13" rx="6.5" fill="#fff" stroke="#9fb0de" strokeWidth="2.4" />
        <rect className="ap-heat" x="112" y="110" width="46" height="5" rx="2.5" fill="#f0305c" />
      </g>
      <g className="ap-hug">
        <circle cx="38" cy="126" r="9" fill="#a8623a" />
        <circle cx="64" cy="126" r="9" fill="#a8623a" />
        <circle cx="51" cy="140" r="20" fill="#c47a4b" />
        <ellipse cx="51" cy="146" rx="9" ry="7" fill="#f3d3b3" />
        <path stroke="#3a1e12" strokeWidth="4" strokeLinecap="round" d="M44 136V137M58 136V137M51 144V146" />
      </g>
    </>
  ),
  sick: (
    <>
      <rect width="240" height="190" fill="#e9dffc" />
      <path fill="#cdbaf3" d="M0 156H240V190H0Z" />
      <rect x="22" y="22" width="92" height="88" rx="10" fill="#fff" />
      <path fill="#ff4fa3" d="M32 22H104A10 10 0 0 1 114 32V46H22V32A10 10 0 0 1 32 22Z" />
      {Array.from({ length: 6 }, (_, n) => (
        <rect key={n} className={n === 1 || n === 2 || n === 3 ? 'ap-off' : ''} style={i(n)} x={32 + (n % 3) * 26} y={56 + Math.floor(n / 3) * 25} width="20" height="18" rx="5" fill="#d5def6" />
      ))}
      <path className="ap-steam" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M158 82C148 70 168 62 158 48" />
      <path className="ap-steam" style={i(1)} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M182 82C172 70 192 62 182 48" />
      <path fill="none" stroke="#17a6a0" strokeWidth="10" d="M204 104C230 100 230 136 200 134" />
      <path fill="#19b5ac" d="M130 92H208V130C208 150 196 158 180 158H158C142 158 130 150 130 130Z" />
      <path fill="#fff" transform="translate(169 124) scale(1.7)" d={HEART} />
      <rect x="40" y="136" width="70" height="22" rx="11" fill="#fff" />
      <path fill="#ff9d3c" d="M75 136H99A11 11 0 0 1 99 158H75Z" />
    </>
  ),
} satisfies Record<string, ReactNode>;

function Typed({ text }: { text: string }) {
  const [n, setN] = useState(prefersReducedMotion() ? text.length : 0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = window.setTimeout(() => setN(n + 1), 46);
    return () => window.clearTimeout(t);
  }, [n, text]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <i className="sc-caret" />}
    </>
  );
}

/** Right to left, like the text. */
const spot = (n: number) => 1652 - n * 334;

/** A request in free words, and the document it turns into. */
export function Approvals({ config }: SceneProps) {
  const approvals = config.approvals as Approval[];
  const [at, pick] = useCycle(approvals.length, 7.4);
  const [ready, setReady] = useState(false);
  const spark = useRef<SVGGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const x = spot(at);

  // The words are written, a light carries them to the right document, and it fills in.
  useLayoutEffect(() => {
    setReady(prefersReducedMotion());
    if (prefersReducedMotion()) return;
    const line = path.current!;
    const el = spark.current!;
    const length = line.getTotalLength();
    const go = { p: 0 };
    const place = () => {
      const q = line.getPointAtLength(length * go.p);
      el.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
      line.setAttribute('stroke-dasharray', `${(length * go.p).toFixed(1)} ${length * 2}`);
    };
    place();
    const typed = approvals[at].ask.length * 0.05 + 0.35;
    const tl = gsap
      .timeline()
      .set(el, { opacity: 0 })
      .set(el, { opacity: 1 }, typed)
      .to(go, { p: 1, duration: 0.75, ease: 'power2.inOut', onUpdate: place }, typed)
      .to(el, { opacity: 0, duration: 0.2 }, typed + 0.7)
      .call(setReady, [true], typed + 0.7);
    return () => void tl.kill();
  }, [at, approvals]);

  return (
    <div className="sc sc-approvals">
      <div className="ap-ask">
        <BotLogo />
        <p>
          <Typed key={at} text={approvals[at].ask} />
        </p>
      </div>
      <svg className="sc-lines" viewBox="0 0 1920 1080" aria-hidden="true">
        <path ref={path} className="ap-way" d={`M1151 352C1151 396 ${x} 352 ${x} 408`} />
        <g ref={spark} opacity="0">
          <circle r="26" fill="rgba(110,255,200,.4)" />
          <circle r="10" fill="#fff" />
        </g>
      </svg>
      {approvals.map((a, n) => {
        const on = n === at;
        return (
          <button key={a.art} className={`ap-doc${on ? ' is-on' : ''}${on && ready ? ' is-ready' : ''}`} style={{ left: spot(n) }} aria-pressed={on} onClick={() => pick(n)}>
            <svg viewBox="0 0 240 190" key={on && ready ? 'on' : 'off'} aria-hidden="true">
              {art[a.art]}
            </svg>
            <b>
              {a.title}
              {a.sub && <small>{a.sub}</small>}
            </b>
            <span className="ap-lines">
              <i />
              <i />
            </span>
            <svg className="ap-seal" viewBox="-40 -40 80 80" aria-hidden="true">
              <path fill="#17a673" stroke="#fff" strokeWidth="5" strokeLinejoin="round" d="M0-34L9-27 21-27 25-16 34-8 30 4 32 16 21 21 13 31 0 28-13 31-21 21-32 16-30 4-34-8-25-16-21-27-9-27Z" />
              <path fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" d="M-13 1l9 10L14-10" />
            </svg>
          </button>
        );
      })}
      <p className="sc-note">{String(config.note ?? '')}</p>
    </div>
  );
}
