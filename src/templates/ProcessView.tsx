import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { cubicsToPath, hash, Sampler, spline, type Pt } from '../animations/curves';
import { prefersReducedMotion } from '../hooks/useMotion';
import { LineIcon } from '../icons/line';
import type { TemplateProps } from './index';

interface Step {
  icon: string;
  title: string;
  text: string;
}
type Variant = 'wave' | 'arc';

const CARD = 760;
const CARD_TOP = 632;

/** Right to left, like the text, and high: the open card takes the space below. */
function layout(variant: Variant, n: number): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const k = n === 1 ? 0.5 : i / (n - 1);
    if (variant === 'arc') return { x: 1660 - k * 1060, y: 520 - Math.sin(Math.PI * (0.1 + k * 0.8)) * 160 };
    return { x: 1660 - k * 1060, y: 408 + (i % 2 ? 52 : -52) };
  });
}

/** Template C. The path is built one step at a time and can be replayed or walked by hand. */
export function ProcessView({ config }: TemplateProps) {
  const steps = useMemo(() => (config.steps as Step[]) ?? [], [config.steps]);
  const variant = (config.variant as Variant) ?? 'wave';
  const points = useMemo(() => layout(variant, steps.length), [variant, steps.length]);
  const [at, setAt] = useState(-1);
  const [auto, setAuto] = useState(true);
  const path = useRef<SVGGElement>(null);
  const rest = useRef<SVGPathElement>(null);
  const spark = useRef<SVGGElement>(null);
  const link = useRef<SVGPathElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const nodes = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({ grow: 0, spark: 0, at: -1 });

  state.current.at = at;
  useLayoutEffect(() => {
    const sampler = new Sampler(16);
    const calm = prefersReducedMotion() ? 0 : 1;
    let t = 0;
    const tick = (_: number, dms: number) => {
      const dt = Math.min(0.05, dms / 1000);
      t += dt;
      const live = points.map((p, i) => ({
        x: p.x + Math.sin(t * (0.7 + hash(i) * 0.4) + i * 2) * 7 * calm,
        y: p.y + Math.sin(t * (0.9 + hash(i + 9) * 0.5) + i * 3.1) * 11 * calm,
      }));
      live.forEach((p, i) => {
        const el = nodes.current[i];
        if (el) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      });
      // The open card hangs from its circle, and the stem follows both.
      const on = live[state.current.at];
      if (on && card.current) {
        const x = Math.max(520 + CARD / 2, Math.min(1780 - CARD / 2, on.x));
        card.current.style.transform = `translate(${(x - CARD / 2).toFixed(1)}px, ${CARD_TOP}px)`;
        link.current?.setAttribute('d', `M${on.x.toFixed(1)} ${on.y.toFixed(1)}V${CARD_TOP + 6}`);
      }
      const cubics = spline(live);
      if (!cubics.length) return;
      sampler.update(cubics);
      const d = cubicsToPath(cubics);
      const s = state.current;
      const i = Math.floor(s.grow);
      const a = sampler.jointAt(i);
      const len = a + (sampler.jointAt(i + 1) - a) * (s.grow - i);
      rest.current?.setAttribute('d', d);
      path.current?.querySelectorAll('path').forEach((p) => {
        p.setAttribute('d', d);
        p.setAttribute('stroke-dasharray', `${len.toFixed(4)} 2`);
        p.style.opacity = len < 0.002 ? '0' : '1';
      });
      s.spark = (s.spark + dt * 0.22) % 1;
      const q = sampler.at(s.spark * len);
      spark.current?.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
      spark.current?.setAttribute('opacity', len > 0.02 ? Math.min(1, s.spark * 8, (1 - s.spark) * 8).toFixed(2) : '0');
    };
    tick(0, 0);
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [points]);

  useEffect(() => {
    const target = Math.max(0, at);
    const t = gsap.to(state.current, { grow: target, duration: at < 0 ? 0.3 : 0.8, ease: 'power2.inOut' });
    return () => void t.kill();
  }, [at]);

  useEffect(() => {
    if (!auto || at >= steps.length - 1) return;
    const t = window.setTimeout(() => setAt(at + 1), at < 0 ? 700 : 2300);
    return () => window.clearTimeout(t);
  }, [at, auto, steps.length]);

  const go = useCallback((i: number) => {
    setAuto(false);
    setAt(i);
  }, []);
  const replay = () => {
    setAt(-1);
    setAuto(true);
  };
  const step = steps[at];

  return (
    <div className="process">
      <svg className="streams" viewBox="0 0 1920 1080" aria-hidden="true">
        <path ref={rest} className="process-rest" />
        <g ref={path}>
          <path className="s-halo" pathLength={1} />
          <path className="s-haze" pathLength={1} />
          <path className="s-glow" pathLength={1} />
          <path className="s-line" pathLength={1} />
          <path className="s-core" pathLength={1} />
        </g>
        {step && <path key={at} ref={link} className="process-link" />}
        <g ref={spark}>
          <circle r="20" fill="url(#dot-glow)" />
          <circle r="6" fill="#fff" />
        </g>
      </svg>
      {step && (
        <div className="process-card" ref={card} aria-live="polite">
          <div key={at}>
            <i>{at + 1}</i>
            <b>{step.title}</b>
            <p>{step.text}</p>
          </div>
        </div>
      )}
      {steps.map((s, i) => (
        <button
          key={s.title}
          ref={(el) => {
            nodes.current[i] = el;
          }}
          className={`process-node${i === at ? ' is-on' : ''}${i < at ? ' is-past' : ''}`}
          onClick={() => go(i)}
          aria-current={i === at}
        >
          <span className="process-disc">
            <LineIcon name={s.icon} size={64} stroke={1.6} />
          </span>
          <b>{s.title}</b>
        </button>
      ))}
      <div className="process-nav">
        <button onClick={() => go(at - 1)} disabled={at <= 0}>
          <ChevronRight size={34} />
          הקודם
        </button>
        {at >= steps.length - 1 ? (
          <button onClick={replay}>
            מההתחלה
            <RotateCcw size={28} />
          </button>
        ) : (
          <button onClick={() => go(at + 1)}>
            הבא
            <ChevronLeft size={34} />
          </button>
        )}
      </div>
    </div>
  );
}
