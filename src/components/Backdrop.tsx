import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { hash } from '../animations/curves';
import { Floaters } from '../animations/floaters';
import { lite, pageSize, watchSize } from '../hooks/device';
import { prefersReducedMotion } from '../hooks/useMotion';

const COLORS = ['255,79,198', '0,232,255', '130,190,255', '255,121,220'];

interface Props {
  warm: boolean;
  low: boolean;
  /** Front category and how many there are: the background turns with the carousel. */
  index: number;
  count: number;
}

/** Slow light, drifting shapes, a little grain and a few dozen motes at different depths. */
export function Backdrop({ warm, low, index, count }: Props) {
  const aim = useRef({ index, turn: 0, calm: 0 });
  aim.current.calm = warm ? 1 : 0;
  if (aim.current.index !== index) {
    let step = index - aim.current.index;
    if (Math.abs(step) > count / 2) step -= Math.sign(step) * count;
    aim.current.turn += step;
    aim.current.index = index;
  }
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    const still = prefersReducedMotion();
    const floaters = new Floaters(low);
    let turn = aim.current.turn;
    let calm = aim.current.calm;
    const motes = Array.from({ length: low ? 28 : 64 }, (_, i) => ({
      x: hash(i),
      y: hash(i + 50),
      z: 0.25 + hash(i + 100) * 0.75,
      p: hash(i + 150) * 6.28,
      c: COLORS[Math.floor(hash(i + 200) * COLORS.length)],
    }));
    let w = 0;
    let h = 0;
    let k = 1;
    const resize = () => {
      const page = pageSize();
      const size = lite ? Math.min(1, 1000 / Math.max(page.w, page.h)) : 1;
      const [nw, nh] = [Math.round(page.w * size), Math.round(page.h * size)];
      if (nw === w && nh === h) return;
      w = el.width = nw;
      h = el.height = nh;
      k = Math.min(w / 1920, h / 1080);
    };
    resize();
    let t = 0;
    let odd = false;
    const draw = (_: number, dms: number) => {
      const dt = Math.min(50, dms) / 1000;
      t += dt;
      const ease = Math.min(1, dt * 2.6);
      turn += (aim.current.turn - turn) * ease;
      calm += (aim.current.calm - calm) * ease;
      // On a weak machine every second frame is plenty for things this slow.
      odd = !odd;
      if (odd && low) return;
      ctx.clearRect(0, 0, w, h);
      floaters.draw(ctx, w, h, k, t, low ? dt * 2 : dt, turn, calm);
      for (const m of motes) {
        const x = (((m.x + t * 0.0022 * m.z + turn * 0.05 * m.z + Math.sin(t * 0.13 + m.p) * 0.006) % 1) + 1) % 1;
        const y = (((m.y - t * 0.0034 * m.z) % 1) + 1) % 1;
        const a = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.7 + m.p * 3))) * m.z;
        const r = (0.8 + m.z * 1.9) * k;
        ctx.fillStyle = `rgba(${m.c},${(a * 0.13).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x * w, y * h, r * 3.6, 0, 6.29);
        ctx.fill();
        ctx.fillStyle = `rgba(${m.c},${(a * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x * w, y * h, r, 0, 6.29);
        ctx.fill();
      }
    };
    const unwatch = watchSize(resize);
    if (still) {
      draw(0, 0);
      draw(0, 0);
    } else gsap.ticker.add(draw);
    return () => {
      gsap.ticker.remove(draw);
      unwatch();
    };
  }, [low]);

  return (
    <div className={`backdrop${warm ? ' is-warm' : ''}`} aria-hidden="true">
      <div className="light light-a" />
      <div className="light light-b" />
      <div className="light light-c" />
      <div className="light light-warm" />
      <canvas ref={canvas} />
      <div className="grain" />
    </div>
  );
}
