import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { hash } from '../animations/curves';
import { prefersReducedMotion } from '../hooks/useMotion';

const COLORS = ['255,79,198', '0,232,255', '130,190,255', '255,121,220'];

/** Slow light, a little grain and a few dozen motes at different depths. */
export function Backdrop({ warm, low }: { warm: boolean; low: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    const still = prefersReducedMotion();
    const count = low ? 28 : 64;
    const motes = Array.from({ length: count }, (_, i) => ({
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
      w = el.width = window.innerWidth;
      h = el.height = window.innerHeight;
      k = Math.min(w / 1920, h / 1080);
    };
    resize();
    let t = 0;
    let odd = false;
    const draw = (_: number, dms: number) => {
      t += Math.min(50, dms) / 1000;
      // Motes move a fraction of a pixel per frame, every second frame is plenty.
      odd = !odd;
      if (odd) return;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        const x = (((m.x + t * 0.0022 * m.z + Math.sin(t * 0.13 + m.p) * 0.006) % 1) + 1) % 1;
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
    window.addEventListener('resize', resize);
    if (still) {
      draw(0, 0);
      draw(0, 0);
    } else gsap.ticker.add(draw);
    return () => {
      gsap.ticker.remove(draw);
      window.removeEventListener('resize', resize);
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
