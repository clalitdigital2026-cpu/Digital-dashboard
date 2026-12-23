import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { RotateCcw } from 'lucide-react';
import { lite } from '../../hooks/device';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { clamp, cloud, EUROPE, galaxy, glow, ISRAEL, layer, rnd, route, SEA, skyline, smooth, windowsOf } from './night-art';
import type { SceneProps } from './index';

interface Step {
  title: string;
  text: string;
}

const CYAN = '110,235,255';
const PINK = '255,80,200';
const MINT = '90,240,180';
/** The application, and about twenty systems behind it. */
const FLEET = 21;
const STREAM = lite ? 46 : 110;
const TAIL = lite ? 9 : 20;
const STARS = lite ? 130 : 300;
/** Seconds from one moment of the night to the next, and how long to stay there. */
const TRAVEL = [1.2, 1.9, 6.6, 3.8];
const STAY = [4.6, 3.4, 4.2];

const clockAt = (T: number): string => {
  const m = (23 * 60 + Math.round(((T - 1) * 360) / 5) * 5) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** How far each light of the fleet is on its way. The first one leads, and all have landed just before five. */
const progress = (i: number, T: number): number => clamp((T - 1.03 - (i / FLEET) * 0.42) / 0.5);

/** One night over the sea: the data streams, the line is cut, the systems land, and the sun rises on the other side. */
export function Night({ config }: SceneProps) {
  const steps = config.steps as Step[];
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLElement>(null);
  const night = useRef({ T: 0 });
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  /** The systems are in the air between the second moment and the third. */
  const [flying, setFlying] = useState(false);

  useEffect(() => {
    const from = night.current.T;
    const next = at === Math.round(from) + 1 && Math.abs(from - at + 1) < 0.05;
    const calm = prefersReducedMotion();
    const flight = at === 2 && next && !calm;
    setFlying(flight);
    const move = gsap.to(night.current, {
      T: at,
      duration: calm ? 0.01 : next ? TRAVEL[at] : 1.2,
      ease: flight ? 'sine.inOut' : 'power2.inOut',
      onComplete: () => setFlying(false),
    });
    const wait = !auto || at >= steps.length - 1 ? 0 : (from === at ? 0 : TRAVEL[at]) + STAY[at];
    const t = wait ? window.setTimeout(() => setAt(at + 1), wait * 1000) : 0;
    return () => {
      move.kill();
      window.clearTimeout(t);
    };
  }, [at, auto, steps.length]);

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext('2d')!;
    // A phone on its side shows more than the frame, so the coast goes on past its edges.
    const long = Math.max(window.innerWidth, window.innerHeight) / Math.min(window.innerWidth, window.innerHeight);
    const ox = Math.ceil(clamp((long * 1080 - 1920) / 2, 0, 400));
    const W = 1920 + ox * 2;
    const H = 1080;
    el.width = W;
    el.height = H;
    el.style.left = `${-ox}px`;
    el.style.width = `${W}px`;

    // The reflection is drawn from one small copy: a canvas that paints itself strip by strip is slow.
    const mirror = layer(W / 2, SEA / 2, () => undefined);
    const m2 = mirror.getContext('2d')!;
    const town = skyline(W, ox);
    const lightsEurope = windowsOf(W, ox, 'europe');
    const lightsIsrael = windowsOf(W, ox, 'israel');
    const band = galaxy(W);
    const cyan = glow(CYAN);
    const pink = glow(PINK);
    const mint = glow(MINT);
    const gold = glow('255,190,110');
    const white = glow('215,225,255');
    const stars = Array.from({ length: STARS }, (_, i) => ({ x: rnd(i) * W, y: rnd(i + 500) ** 1.25 * (SEA - 40), r: 0.7 + rnd(i + 900) ** 3 * 2.4, s: rnd(i + 70) }));
    const stamp = (g: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
      if (a <= 0.01) return;
      c.globalAlpha = Math.min(1, a);
      c.drawImage(g, x - r, y - r, r * 2, r * 2);
    };

    let t = 0;
    const draw = () => {
      const { T } = night.current;
      const cut = smooth(T, 0.55, 0.72);
      const dark = smooth(T, 0.55, 0.95) * (1 - smooth(T, 1.7, 2));
      const landed = Array.from({ length: FLEET }, (_, i) => progress(i, T)).filter((p) => p >= 1).length / FLEET;
      const dawn = smooth(T, 2.1, 3);
      root.current?.style.setProperty('--dark', dark.toFixed(3));
      root.current?.style.setProperty('--dawn', dawn.toFixed(3));
      if (clock.current) {
        const label = T < 0.55 ? steps[0].title : T < 1.01 ? steps[1].title : T < 1.99 ? clockAt(T) : T < 2.5 ? steps[2].title : steps[3].title;
        if (clock.current.textContent !== label) clock.current.textContent = label;
      }

      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, W, H);

      // Sky
      c.globalAlpha = (0.75 + dark * 0.25) * (1 - dawn);
      c.drawImage(band, 0, 0, W, SEA);
      c.fillStyle = '#fff';
      for (const s of stars) {
        const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.6 + s.s * 2.2) + s.s * 40))) * (0.62 + dark * 0.38) * (1 - dawn * 0.96);
        c.globalAlpha = a;
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, 7);
        c.fill();
        if (s.r > 2.2) stamp(white, s.x, s.y, s.r * 7, a * 0.5);
      }
      c.setTransform(1, 0, 0, 1, ox, 0);
      const fall = (t * 0.16) % 1;
      if (fall < 0.12 && dawn < 0.3) {
        const n = Math.floor(t * 0.16);
        const k = fall / 0.12;
        const x = 1500 - rnd(n) * 700 - k * 420;
        const y = 90 + rnd(n + 4) * 160 + k * 150;
        const g = c.createLinearGradient(x, y, x + 190, y - 68);
        g.addColorStop(0, '#fff');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.globalAlpha = Math.sin(k * Math.PI);
        c.strokeStyle = g;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 190, y - 68);
        c.stroke();
      }

      // The moon crosses the sky with the hours, and the sun follows it.
      const m = clamp(T / 2);
      const mx = 1700 - m * 1185;
      const my = 330 - Math.sin(Math.PI * clamp(0.12 + m * 0.84)) * 200 + smooth(T, 2, 2.9) * 420;
      // It fades while it passes behind the title.
      const moon = (1 - dawn) * (0.22 + 0.78 * smooth(Math.abs(mx - 1010), 300, 540));
      stamp(white, mx, my, 330, moon * 0.5);
      c.globalAlpha = moon;
      c.fillStyle = '#eef2ff';
      c.beginPath();
      c.arc(mx, my, 80, 0, 7);
      c.fill();
      c.fillStyle = 'rgba(150,165,215,.42)';
      for (const [x, y, r] of [[-27, -21, 19], [24, 12, 25], [-15, 37, 12], [33, -36, 10], [-46, 18, 8]]) {
        c.beginPath();
        c.arc(mx + x, my + y, r, 0, 7);
        c.fill();
      }
      if (dawn > 0) {
        const sx = 1190;
        const sy = SEA + 90 - dawn * 150;
        c.globalCompositeOperation = 'lighter';
        const beams = c.createRadialGradient(sx, sy, 60, sx, sy, 1150);
        beams.addColorStop(0, 'rgba(255,225,170,.34)');
        beams.addColorStop(1, 'rgba(255,190,150,0)');
        c.fillStyle = beams;
        c.globalAlpha = dawn;
        for (let i = 0; i < 13; i++) {
          const a = Math.PI + (i + 0.5) * (Math.PI / 13) + Math.sin(t * 0.12 + i) * 0.05;
          const open = 0.035 + rnd(i + 60) * 0.05;
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(sx + Math.cos(a - open) * 1300, sy + Math.sin(a - open) * 1300);
          c.lineTo(sx + Math.cos(a + open) * 1300, sy + Math.sin(a + open) * 1300);
          c.fill();
        }
        stamp(gold, sx, sy, 700, dawn * 0.8);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = dawn;
        const disc = c.createLinearGradient(0, sy - 100, 0, sy + 60);
        disc.addColorStop(0, '#fffbe8');
        disc.addColorStop(1, '#ffc46b');
        c.fillStyle = disc;
        c.beginPath();
        c.arc(sx, sy, 100, 0, 7);
        c.fill();
        c.clearRect(-ox, SEA, W, H - SEA);
      }

      // Two coasts. In Europe the lights go out, here they come on.
      c.globalCompositeOperation = 'lighter';
      stamp(gold, EUROPE.x + 40, SEA, 420, 0.42 * (1 - cut));
      stamp(pink, ISRAEL.x, SEA, 520, (0.1 + 0.5 * landed) * (1 - dawn));
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.drawImage(town, -ox, 0);
      const flick = T > 0.5 && T < 0.8 ? rnd(Math.floor(t * 22)) : 1;
      c.globalAlpha = (1 - cut) * 0.9 * flick;
      c.drawImage(lightsEurope, -ox, 0);
      c.globalAlpha = (0.34 + 0.66 * landed) * (1 - dawn * 0.75);
      c.drawImage(lightsIsrael, -ox, 0);
      c.globalAlpha = 1;
      const copied = 0.12 + 0.34 * smooth(T + Math.min(0.5, t * 0.07), 0, 0.6);
      cloud(c, EUROPE, CYAN, 1 - cut, 1 - cut * 0.75, t, T > 0.45 && T < 0.8 ? 0.45 : 0);
      if (landed > 0) stamp(pink, ISRAEL.x, ISRAEL.y, 330, landed * 0.42);
      cloud(c, ISRAEL, landed > 0.5 ? PINK : CYAN, copied + (1 - copied) * landed, 0.7 + 0.3 * landed, t, 0);

      c.globalCompositeOperation = 'lighter';
      // The cable, until it is cut: then each half falls back to its own side.
      const reach = 0.5 * (1 - smooth(T, 0.6, 0.9));
      if (reach > 0.01) {
        for (const [a, b] of [[0, reach], [1 - reach, 1]]) {
          c.beginPath();
          for (let i = 0; i <= 24; i++) {
            const p = route(a + ((b - a) * i) / 24);
            const sag = cut * Math.sin((i / 24) * Math.PI) * 40;
            if (i) c.lineTo(p.x, p.y + sag);
            else c.moveTo(p.x, p.y + sag);
          }
          c.globalAlpha = 0.22;
          c.strokeStyle = `rgb(${CYAN})`;
          c.lineWidth = 13;
          c.stroke();
          c.globalAlpha = 0.75;
          c.lineWidth = 2.6;
          c.stroke();
        }
      }
      for (let i = 0; i < STREAM; i++) {
        const k = (t * (0.13 + rnd(i) * 0.12) + rnd(i + 40)) % 1;
        const p = route(k, (rnd(i + 80) - 0.5) * 70);
        stamp(i % 5 ? cyan : pink, p.x, p.y + (rnd(i + 120) - 0.5) * 26 * Math.sin(k * Math.PI), 7 + rnd(i + 160) * 11, Math.sin(k * Math.PI) * 1.4 * (1 - cut));
      }
      const spark = clamp((T - 0.56) / 0.36);
      if (spark > 0 && spark < 1) {
        const p = route(0.5);
        stamp(white, p.x, p.y, 420 * (1 - spark * 0.5), (1 - spark) ** 2);
        for (let i = 0; i < 46; i++) {
          const a = rnd(i) * 6.28;
          const d = (60 + rnd(i + 9) * 330) * (1 - (1 - spark) ** 2);
          stamp(i % 3 ? cyan : pink, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7 + spark * spark * 120, 12 * (1 - spark) + 3, 1 - spark);
        }
      }

      // Runway lights on the water run ahead of the fleet, toward the coast.
      const runway = smooth(T, 0.8, 1) * (1 - smooth(T, 2.2, 2.7));
      if (runway > 0)
        for (let i = 0; i < 16; i++) {
          const k = i / 15;
          const beat = 0.35 + 0.65 * Math.max(0, Math.cos((k + t * 0.9) * 6.28 * 1.5)) ** 3;
          const x = 1400 - k * 440;
          const gap = 34 - k * 22;
          stamp(pink, x, SEA + 18 + gap, 20 - k * 8, runway * beat);
          stamp(pink, x, SEA + 18 - gap * 0.35, 16 - k * 7, runway * beat);
        }
      for (let i = 0; i < FLEET; i++) {
        const k = progress(i, T);
        if (k <= 0) continue;
        const lift = i ? rnd(i + 200) * 330 - 290 : 20;
        const ease = k * k * (3 - 2 * k);
        if (k < 1) {
          for (let n = TAIL; n >= 0; n--) {
            const p = route(clamp(ease - (n * 0.2) / TAIL), lift);
            stamp(i ? (i % 3 ? cyan : mint) : pink, p.x, p.y, (i ? 22 : 46) * (1 - n / (TAIL + 3)), (n ? 0.5 : 1) * (1 - n / (TAIL + 1)) ** 1.5 * Math.min(1, k * 8));
          }
        } else {
          // A ring where it touched down.
          const since = clamp((T - 1.53 - (i / FLEET) * 0.42) / 0.1);
          if (since < 1) {
            c.globalAlpha = (1 - since) * 0.8;
            c.strokeStyle = `rgb(${i ? CYAN : PINK})`;
            c.lineWidth = 3;
            c.beginPath();
            c.ellipse(ISRAEL.x + 60 - rnd(i) * 120, ISRAEL.y + 20, 30 + since * 190, 14 + since * 80, 0, 0, 7);
            c.stroke();
          }
        }
      }

      // By morning a shield stands over the coast.
      const dome = smooth(T, 2.45, 2.95);
      if (dome > 0) {
        c.save();
        c.beginPath();
        c.ellipse(ISRAEL.x, SEA, 280, 296 * dome, 0, Math.PI, 0);
        c.globalAlpha = 0.95;
        c.strokeStyle = `rgba(${MINT},.9)`;
        c.lineWidth = 4;
        c.stroke();
        c.globalAlpha = 0.09;
        c.fillStyle = `rgb(${MINT})`;
        c.fill();
        c.clip();
        c.globalAlpha = 0.3;
        c.lineWidth = 1.6;
        const sweep = ((t * 0.22) % 1) * 1000 - 200;
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 12; x++) {
            const hx = ISRAEL.x - 310 + x * 62 + (y % 2) * 31;
            const hy = SEA - 20 - y * 53;
            c.globalAlpha = 0.12 + 0.6 * Math.max(0, 1 - Math.abs(hx - ISRAEL.x + 310 - sweep) / 130);
            c.beginPath();
            for (let s = 0; s <= 6; s++) c.lineTo(hx + Math.sin((s * Math.PI) / 3) * 34, hy + Math.cos((s * Math.PI) / 3) * 34);
            c.stroke();
          }
        c.restore();
      }
      c.globalCompositeOperation = 'source-over';

      // The water repeats everything above it, in moving strips.
      c.setTransform(1, 0, 0, 1, 0, 0);
      m2.clearRect(0, 0, W / 2, SEA / 2);
      m2.drawImage(el, 0, 0, W, SEA, 0, 0, W / 2, SEA / 2);
      const strip = lite ? 14 : 8;
      for (let y = 0; y < 300; y += strip) {
        const k = y / 300;
        c.globalAlpha = 0.5 * (1 - k) ** 1.3;
        const from = SEA - (y + strip) * 1.18;
        const wave = Math.sin(y * 0.11 + t * 1.7) * (2 + k * 13) + Math.sin(y * 0.043 - t) * k * 9;
        c.drawImage(mirror, 0, from / 2, W / 2, strip / 2, wave, SEA + y, W, strip);
      }
      c.globalAlpha = 1;
    };

    if (prefersReducedMotion()) {
      gsap.ticker.add(draw);
      return () => gsap.ticker.remove(draw);
    }
    let skip = false;
    const tick = (_: number, dms: number) => {
      t += Math.min(0.05, dms / 1000);
      // A phone draws every other frame.
      skip = lite && !skip;
      if (!skip) draw();
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [steps]);

  const go = (i: number) => {
    setAuto(false);
    setAt(i);
  };
  const replay = () => {
    setAuto(true);
    setAt(0);
  };

  return (
    <div className="sc sc-night" ref={root}>
      <i className="nt-sky" />
      <i className="nt-sky is-dark" />
      <i className="nt-sky is-dawn" />
      <canvas ref={canvas} aria-hidden="true" />
      <div className="nt-words" aria-live="polite">
        <b ref={clock}>{steps[0].title}</b>
        <p key={flying ? 'air' : at}>{flying ? String(config.air) : steps[at].text}</p>
      </div>
      <span className="nt-place" style={{ left: ISRAEL.x }}>
        הענן בישראל
      </span>
      <span className="nt-place" style={{ left: EUROPE.x }}>
        הענן באירופה
      </span>
      <div className="nt-hours">
        {steps.map((s, i) => (
          <button key={s.title} className={`${i === at ? 'is-on' : ''}${i < at ? ' is-past' : ''}`} aria-current={i === at} onClick={() => go(i)}>
            {s.title}
          </button>
        ))}
        <button className="nt-again" onClick={replay} aria-label="הפעלה מההתחלה">
          <RotateCcw size={30} />
        </button>
      </div>
    </div>
  );
}
