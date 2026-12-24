import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { Play, RotateCcw } from 'lucide-react';
import { setDemo, startDemo, useDemo, useDemoKind } from '../hooks/demo';
import { prefersReducedMotion } from '../hooks/useMotion';

/** Starts the demonstration in the phone. It belongs to the gallery, so it never looks like a part of the product. */
export function DemoButton({ label, kind }: { label: string; kind?: string }) {
  const demo = useDemo();
  const playing = useDemoKind();
  const mine = kind === undefined || kind === playing;
  const busy = mine && (demo === 'fly' || demo === 'run');
  const again = mine && demo === 'done';
  return (
    <button className={`demo-button${kind === 'detect' ? ' is-violet' : ''}${busy ? ' is-busy' : ''}`} disabled={busy} onClick={() => startDemo(kind)} data-in={kind === undefined || undefined}>
      <i>{again ? <RotateCcw size={30} strokeWidth={2.6} /> : <Play size={30} fill="currentColor" strokeWidth={0} />}</i>
      {busy ? 'מסתכלים בטלפון' : again && kind === undefined ? 'עוד הדגמה' : label}
    </button>
  );
}

/** One button, or one for each demonstration of the same screen. */
export function DemoButtons({ demo }: { demo: string | { id: string; label: string }[] }) {
  if (typeof demo === 'string') return <DemoButton label={demo} />;
  return (
    <div className="demo-buttons" data-in>
      {demo.map((d) => (
        <DemoButton key={d.id} kind={d.id} label={d.label} />
      ))}
    </div>
  );
}

/** The light that leaves the button and lands where the visitor should look first. */
export function DemoLight() {
  const demo = useDemo();
  const kind = useDemoKind();
  const svg = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    if (demo !== 'fly') return;
    const el = svg.current;
    const frame = el?.parentElement;
    // The button that was pressed is the busy one.
    const from = frame?.querySelector('.demo-button.is-busy')?.getBoundingClientRect();
    const to = frame?.querySelector(kind === 'detect' ? '.cb-field' : '.cb-lang, .cb-mic, .cb-stop')?.getBoundingClientRect();
    if (!el || !frame || !from || !to || prefersReducedMotion()) {
      const t = window.setTimeout(() => setDemo('run'), 60);
      return () => window.clearTimeout(t);
    }
    const box = frame.getBoundingClientRect();
    const k = frame.offsetWidth / box.width;
    const x1 = (from.left - box.left) * k;
    const y1 = (from.top + from.height / 2 - box.top) * k;
    const x2 = (to.left + to.width / 2 - box.left) * k;
    const y2 = (to.top + to.height / 2 - box.top) * k;
    const dx = x1 - x2;
    const d = `M${x1} ${y1}C${x1 - dx * 0.3} ${y1 + 10} ${x2 + dx * 0.42} ${y2 - 130} ${x2} ${y2}`;
    const paths = el.querySelectorAll('path');
    paths.forEach((p) => p.setAttribute('d', d));
    const length = paths[0].getTotalLength();
    const head = el.querySelector('g')!;
    const at = { p: 0 };
    const draw = () => {
      const point = paths[0].getPointAtLength(length * at.p);
      head.setAttribute('transform', `translate(${point.x} ${point.y})`);
      // The tail follows the light, and catches up with it at the end.
      const tail = length * Math.max(0, at.p * 1.55 - 0.55);
      paths.forEach((p) => {
        p.setAttribute('stroke-dasharray', `${length * at.p - tail} ${length * 2}`);
        p.setAttribute('stroke-dashoffset', `${-tail}`);
      });
    };
    draw();
    const tl = gsap
      .timeline({ onComplete: () => setDemo('run') })
      .set(el, { opacity: 1 })
      .fromTo(head, { opacity: 0 }, { opacity: 1, duration: 0.2 })
      .to(at, { p: 1, duration: 1.25, ease: 'power2.inOut', onUpdate: draw }, 0.1)
      .to(el, { opacity: 0, duration: 0.2 }, '-=0.1');
    return () => {
      tl.kill();
      gsap.set(el, { opacity: 0 });
    };
  }, [demo, kind]);

  return (
    <svg className="demo-light" ref={svg} viewBox="0 0 1920 1080" aria-hidden="true">
      <path className="is-glow" />
      <path />
      <g>
        <circle r="26" />
        <circle r="8" />
      </g>
    </svg>
  );
}
