import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { cubicsToPath, Sampler, spline, type Pt } from '../animations/curves';
import type { ProductSection } from '../data/types';
import { prefersReducedMotion } from '../hooks/useMotion';
import { LineIcon } from '../icons/line';

/** Two shapes of the same rail. Points 3 to 5 carry the stations and are identical in both. */
const RAILS: Record<'loop' | 'arc', [number, number][]> = {
  // Comes in from the top right, passes behind the device and returns in front of it.
  loop: [[1270, -40], [880, 236], [500, 206], [354, 300], [288, 504], [336, 700], [478, 862], [770, 956], [1052, 896], [850, 764]],
  // Frames the scene from the left.
  arc: [[770, -50], [600, 30], [455, 152], [354, 300], [288, 504], [336, 700], [442, 836], [558, 900], [670, 936], [775, 950]],
};
/** Between these points the loop runs in front of the device. */
const FRONT = [6, 8] as const;

interface Props {
  sections: ProductSection[];
  active: number;
  shape: 'loop' | 'arc';
  onSelect: (index: number) => void;
}

export function Rail({ sections, active, shape, onSelect }: Props) {
  const back = useRef<SVGGElement>(null);
  const front = useRef<SVGGElement>(null);
  const comet = useRef<SVGGElement>(null);
  const drift = useRef<SVGGElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({ mix: shape === 'loop' ? 0 : 1, draw: 0, comet: 0, cometOn: 0, drift: 0 });
  const count = sections.length;
  const radius = count <= 3 ? 62 : count <= 4 ? 54 : 46;

  /** Position of a station as a spline parameter (point index). */
  const stationU = useCallback(
    (i: number) => {
      if (count === 1) return 4;
      const spread = count <= 3 ? 1 : 1.16;
      return 4 - spread + (i / (count - 1)) * spread * 2;
    },
    [count],
  );

  const engine = useMemo(() => {
    const whole = new Sampler(16);
    const parts = { whole, joints: [0, 0] };
    return parts;
  }, []);

  const render = useCallback(() => {
    const s = state.current;
    const pts: Pt[] = RAILS.loop.map(([x, y], i) => ({
      x: x + (RAILS.arc[i][0] - x) * s.mix,
      y: y + (RAILS.arc[i][1] - y) * s.mix,
    }));
    const cubics = spline(pts);
    engine.whole.update(cubics);
    const drawn = Math.max(0, Math.min(1, s.draw));
    const set = (g: SVGGElement | null, d: string, from: number, to: number) => {
      const part = Math.max(0, Math.min(1, (drawn - from) / (to - from)));
      g?.querySelectorAll('path').forEach((p) => {
        p.setAttribute('d', d);
        p.setAttribute('stroke-dasharray', part >= 1 ? 'none' : `${part.toFixed(4)} 2`);
        p.style.opacity = part <= 0 ? '0' : '1';
      });
    };
    set(back.current, cubicsToPath(cubics), 0, 1);
    set(front.current, cubicsToPath(cubics.slice(FRONT[0], FRONT[1])), engine.whole.jointAt(FRONT[0]), engine.whole.jointAt(FRONT[1]));

    const at = (t: number) => engine.whole.at(t);
    const lenOf = (u: number) => {
      const i = Math.floor(u);
      const a = engine.whole.jointAt(i);
      return a + (engine.whole.jointAt(i + 1) - a) * (u - i);
    };
    buttons.current.slice(0, count).forEach((b, i) => {
      if (!b) return;
      const t = lenOf(stationU(i));
      const p = at(t);
      const pop = Math.max(0, Math.min(1, (drawn - t) * 9));
      b.style.transform = `translate(${(p.x - radius).toFixed(1)}px, ${(p.y - radius).toFixed(1)}px) scale(${(0.4 + 0.6 * pop).toFixed(3)})`;
      b.style.opacity = pop.toFixed(3);
    });
    const c = at(lenOf(s.comet));
    comet.current?.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`);
    comet.current?.setAttribute('opacity', s.cometOn.toFixed(2));
    const d = at(s.drift);
    drift.current?.setAttribute('transform', `translate(${d.x.toFixed(1)} ${d.y.toFixed(1)})`);
    drift.current?.setAttribute('opacity', (drawn >= 1 ? Math.min(1, s.drift * 12, (1 - s.drift) * 12) : 0).toFixed(2));
  }, [count, engine, radius, stationU]);

  /* first drawing, then an idle light that travels the whole rail */
  useLayoutEffect(() => {
    const s = state.current;
    s.draw = 0;
    render();
    const calm = prefersReducedMotion();
    const tweens = [
      gsap.to(s, { draw: 1, duration: calm ? 0.01 : 1.15, ease: 'power2.inOut', delay: 0.1, onUpdate: render }),
      ...(calm ? [] : [gsap.fromTo(s, { drift: 0 }, { drift: 1, duration: 9, ease: 'none', repeat: -1, repeatDelay: 1.5, delay: 1.4, onUpdate: render })]),
    ];
    return () => tweens.forEach((t) => t.kill());
  }, [render]);

  useEffect(() => {
    const target = shape === 'loop' ? 0 : 1;
    if (state.current.mix === target) return;
    const t = gsap.to(state.current, { mix: target, duration: 0.8, ease: 'power3.inOut', onUpdate: render });
    return () => void t.kill();
  }, [shape, render]);

  /* a flash of light runs to the chosen station */
  const previous = useRef(active);
  useEffect(() => {
    if (previous.current === active) return;
    const s = state.current;
    s.comet = stationU(Math.min(previous.current, count - 1));
    previous.current = active;
    const tl = gsap
      .timeline({ onUpdate: render })
      .set(s, { cometOn: 1 })
      .to(s, { comet: stationU(active), duration: 0.45, ease: 'power2.inOut' })
      .to(s, { cometOn: 0, duration: 0.3 });
    return () => void tl.kill();
  }, [active, count, render, stationU]);

  const layers = (
    <>
      <path className="s-halo" pathLength={1} />
      <path className="s-haze" pathLength={1} />
      <path className="s-glow" pathLength={1} />
      <path className="s-line" pathLength={1} />
      <path className="s-core" pathLength={1} />
    </>
  );

  return (
    <>
      <svg className="streams rail rail--back" viewBox="0 0 1920 1080" aria-hidden="true">
        <g ref={back}>{layers}</g>
        <g ref={drift}>
          <circle r="22" fill="url(#dot-glow)" />
          <circle r="8" fill="#fff" />
        </g>
      </svg>
      <svg className="streams rail rail--front" viewBox="0 0 1920 1080" aria-hidden="true" style={{ opacity: shape === 'loop' ? 1 : 0 }}>
        <g ref={front}>{layers}</g>
      </svg>
      <nav className="stations" aria-label="תחנות מידע">
        {sections.map((section, i) => (
          <button
            key={section.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            className={`station${i === active ? ' is-on' : ''}`}
            style={{ width: radius * 2, height: radius * 2 }}
            aria-current={i === active}
            onClick={() => onSelect(i)}
          >
            <span className="station-disc">
              <LineIcon name={section.icon} size={Math.round(radius * 0.94)} stroke={1.8} />
            </span>
            <span className="station-label">{section.label}</span>
          </button>
        ))}
      </nav>
      <svg className="streams rail rail--comet" viewBox="0 0 1920 1080" aria-hidden="true">
        <g ref={comet} opacity="0">
          <circle r="58" fill="url(#dot-glow)" />
          <circle r="11" fill="#fff" />
        </g>
      </svg>
    </>
  );
}
