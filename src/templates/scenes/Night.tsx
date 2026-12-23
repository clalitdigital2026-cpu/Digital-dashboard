import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { RotateCcw } from 'lucide-react';
import { lite } from '../../hooks/device';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { bolt, clamp, cloud, curtain, EUROPE, galaxy, glow, ISRAEL, layer, LIGHTS, rnd, route, SEA, skyline, smooth, windowsOf } from './night-art';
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
const STAY = [4.6, 5.6, 4.2];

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
  const clock = useRef<HTMLButtonElement>(null);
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
    const folds = [curtain('90,255,190', '90,120,255'), curtain('255,90,210', '130,80,255')];
    // Soft light needs no detail: the northern lights are painted at a quarter of the size.
    const aurora = layer(Math.ceil(W / 4), 136, () => undefined);
    const a2 = aurora.getContext('2d')!;
    a2.globalCompositeOperation = 'lighter';
    const stars = Array.from({ length: STARS }, (_, i) => ({ x: rnd(i) * W, y: rnd(i + 500) ** 1.25 * (SEA - 40), r: 0.7 + rnd(i + 900) ** 3 * 2.4, s: rnd(i + 70) }));
    const stamp = (g: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
      if (a <= 0.01) return;
      c.globalAlpha = Math.min(1, a);
      c.drawImage(g, x - r, y - r, r * 2, r * 2);
    };

    const meteor = (n: number, k: number, x0: number, y0: number, a: number) => {
      const x = x0 - rnd(n) * 700 - k * 420;
      const y = y0 + rnd(n + 4) * 160 + k * 150;
      const g = c.createLinearGradient(x, y, x + 190, y - 68);
      g.addColorStop(0, '#fff');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = Math.sin(k * Math.PI) * a;
      c.strokeStyle = g;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 190, y - 68);
      c.stroke();
    };

    let t = 0;
    /** Seconds since the line was cut. */
    let s = 0;
    let last = 0;
    const draw = () => {
      const { T } = night.current;
      const cut = smooth(T, 0.55, 0.72);
      const dark = smooth(T, 0.55, 0.95) * (1 - smooth(T, 1.7, 2));
      s = T < 0.56 || T > 1.6 ? 0 : prefersReducedMotion() ? 99 : s + t - last;
      last = t;
      // Eleven at night: everything is dark, and the systems wait for the way home to open.
      const hush = smooth(T, 0.62, 0.95) * (1 - smooth(T, 1.08, 1.5));
      const landed = Array.from({ length: FLEET }, (_, i) => progress(i, T)).filter((p) => p >= 1).length / FLEET;
      const dawn = smooth(T, 2.1, 3);
      root.current?.style.setProperty('--dark', dark.toFixed(3));
      root.current?.style.setProperty('--dawn', dawn.toFixed(3));
      if (clock.current) {
        // The hours run inside the button of the landing itself.
        const label = T > 1.01 && T < 1.99 ? clockAt(T) : steps[2].title;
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
        meteor(Math.floor(t * 0.16), fall / 0.12, 1500, 90, 1);
      }
      if (hush > 0.01) {
        // With the lights out, the sky wakes up.
        c.globalCompositeOperation = 'lighter';
        const gap = lite ? 34 : 20;
        a2.clearRect(0, 0, aurora.width, 136);
        for (let b = 0; b < 2; b++)
          for (let x = -ox - 60; x < W - ox + 60; x += gap) {
            const hem = 385 + b * 45 + Math.sin(x * 0.0042 + t * 0.35 + b * 2.1) * 62 + Math.sin(x * 0.011 - t * 0.5) * 22;
            const tall = 270 + Math.sin(x * 0.007 + t * 0.6 + b) * 80;
            const a = 0.5 + 0.5 * Math.sin(x * 0.0085 - t * 0.8 + b * 2.6) * Math.sin(x * 0.023 + t * 0.55);
            a2.globalAlpha = a * (gap / 20) * 0.2;
            a2.drawImage(folds[b], (x + ox - 46) / 4, (hem - tall) / 4, 23, tall / 4);
          }
        c.globalAlpha = hush;
        c.drawImage(aurora, -ox, 0, W, 544);
        for (let i = 0; i < 4; i++) {
          const k = t * 0.42 + i * 0.27;
          if (k % 1 < 0.45) meteor(Math.floor(k) * 7 + i * 31, (k % 1) / 0.45, 1950 - i * 170, 150, hush * 0.9);
        }
        // The coast looks for its systems.
        for (const [x, y, turn] of [[668, 552, 0], [842, 570, 2.2]]) {
          const a = -0.72 + Math.sin(t * 0.7 + turn) * 0.42;
          const beam = c.createRadialGradient(x, y, 10, x, y, 640);
          beam.addColorStop(0, 'rgba(150,235,255,.5)');
          beam.addColorStop(1, 'rgba(110,200,255,0)');
          c.fillStyle = beam;
          c.globalAlpha = hush * 0.62;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + Math.cos(a - 0.055) * 900, y + Math.sin(a - 0.055) * 900);
          c.lineTo(x + Math.cos(a + 0.055) * 900, y + Math.sin(a + 0.055) * 900);
          c.fill();
          stamp(cyan, x, y, 34, hush);
        }
        c.globalCompositeOperation = 'source-over';
      }

      // The moon crosses the sky with the hours, and the sun follows it.
      const m = clamp(T / 2);
      const mx = 1700 - m * 1185;
      const my = 330 - Math.sin(Math.PI * clamp(0.12 + m * 0.84)) * 200 + smooth(T, 2, 2.9) * 420;
      // It fades while it passes behind the title.
      const moon = (1 - dawn) * (0.05 + 0.95 * smooth(Math.abs(mx - 1172), 260, 440));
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
      // The old town goes dark one block after another.
      const block = (W - ox - 1430) / 8;
      for (let i = 0; i < 8; i++) {
        const off = smooth(T, 0.54 + i * 0.035, 0.6 + i * 0.035);
        if (off >= 1) continue;
        c.globalAlpha = (1 - off) * 0.9 * (off > 0 ? rnd(Math.floor(t * 22) + i) : 1);
        c.drawImage(lightsEurope, 1430 + ox + i * block, 0, block, SEA, 1430 + i * block, 0, block, SEA);
      }
      c.globalAlpha = (0.34 + 0.66 * landed) * (1 - dawn * 0.75);
      c.drawImage(lightsIsrael, -ox, 0);
      c.globalAlpha = 1;
      const copied = 0.12 + 0.34 * smooth(T + Math.min(0.5, t * 0.07), 0, 0.6);
      cloud(c, EUROPE, CYAN, 1 - cut, 1 - cut * 0.75, t, T > 0.45 && T < 0.8 ? 0.45 : 0);
      if (landed > 0) stamp(pink, ISRAEL.x, ISRAEL.y, 330, landed * 0.42);
      cloud(c, ISRAEL, landed > 0.5 ? PINK : CYAN, copied + (1 - copied) * landed, 0.7 + 0.3 * landed, t, 0);

      c.globalCompositeOperation = 'lighter';
      // The cable, until it is cut: then each half falls back to its own side.
      const stub = 1 - smooth(T, 1.1, 1.4);
      const reach = 0.5 - 0.39 * smooth(T, 0.6, 0.9);
      if (stub > 0.01) {
        for (const [a, b] of [[0, reach], [1 - reach, 1]]) {
          c.beginPath();
          for (let i = 0; i <= 24; i++) {
            const p = route(a + ((b - a) * i) / 24);
            const sag = cut * Math.sin((i / 24) * Math.PI) * 40;
            if (i) c.lineTo(p.x, p.y + sag);
            else c.moveTo(p.x, p.y + sag);
          }
          c.globalAlpha = 0.22 * stub;
          c.strokeStyle = `rgb(${CYAN})`;
          c.lineWidth = 13;
          c.stroke();
          c.globalAlpha = 0.75 * stub;
          c.lineWidth = 2.6;
          c.stroke();
        }
      }
      for (let i = 0; i < STREAM; i++) {
        const k = (t * (0.13 + rnd(i) * 0.12) + rnd(i + 40)) % 1;
        const p = route(k, (rnd(i + 80) - 0.5) * 70);
        stamp(i % 5 ? cyan : pink, p.x, p.y + (rnd(i + 120) - 0.5) * 26 * Math.sin(k * Math.PI), 7 + rnd(i + 160) * 11, Math.sin(k * Math.PI) * 1.4 * (1 - cut));
      }
      if (s > 0 && stub > 0.01) {
        // Both torn ends keep spitting sparks into the sea.
        for (const [e, side] of [[reach, -1], [1 - reach, 1]]) {
          const p = route(e);
          const live = stub * smooth(s, 0.1, 0.5);
          stamp(white, p.x, p.y, 40 + rnd(Math.floor(t * 24) + side) * 46, live * 0.9);
          for (let i = 0; i < (lite ? 12 : 26); i++) {
            const k = (t * (0.7 + rnd(i + 300) * 0.5) + rnd(i + 330)) % 1;
            stamp(i % 4 ? cyan : gold, p.x + side * (rnd(i + 360) * 150 - 40) * k, p.y - 70 * k * rnd(i + 390) + 250 * k * k, 11 * (1 - k) + 3, live * (1 - k) * 1.3);
          }
        }
        // The lights of the empty cloud pour down.
        if (s < 3.2)
          LIGHTS.forEach((l, i) => {
            if (lite && i % 2) return;
            const k = clamp((s - 0.1 - l.seed * 1.2) / 1.6);
            if (k <= 0 || k >= 1) return;
            stamp(i % 4 ? cyan : pink, EUROPE.x + l.x * 1.2 + Math.sin(k * 5 + i) * 16, EUROPE.y + l.y * 1.2 + k * k * 260, 9, (1 - k) * 1.2);
          });
      }
      const spark = clamp(s / 1.5);
      if (spark > 0 && spark < 1) {
        const p = route(0.5);
        stamp(white, p.x, p.y, 620 * (1 - spark * 0.5), (1 - spark) ** 2);
        for (const late of [0, 0.14, 0.3]) {
          const k = clamp((spark - late) / 0.7);
          if (k <= 0 || k >= 1) continue;
          c.globalAlpha = (1 - k) ** 1.6 * 0.9;
          c.strokeStyle = `rgb(${late === 0.14 ? PINK : CYAN})`;
          c.lineWidth = 9 * (1 - k) + 1;
          c.beginPath();
          c.ellipse(p.x, p.y, 760 * (1 - (1 - k) ** 2), 400 * (1 - (1 - k) ** 2), 0, 0, 7);
          c.stroke();
        }
        // The last current jumps back to both clouds.
        if (spark < 0.6)
          for (let i = 0; i < 4; i++) {
            const n = Math.floor(t * 10) * 13 + i * 97;
            if (rnd(n) < 0.25) continue;
            bolt(c, p, route(i % 2), n, 120);
            c.globalAlpha = (1 - spark / 0.6) * 0.3;
            c.strokeStyle = `rgb(${CYAN})`;
            c.lineWidth = 12;
            c.stroke();
            c.globalAlpha = 1 - spark / 0.6;
            c.strokeStyle = '#fff';
            c.lineWidth = 2.6;
            c.stroke();
          }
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
        // Until its turn comes, each one circles the dark cloud.
        const out = smooth(s, 0.5 + rnd(i + 420) * 0.5, 2);
        const go = smooth(k, 0, 0.22);
        const ring = (back: number) => {
          const a = t * 1.15 + (i / FLEET) * 6.283 - back;
          return { x: EUROPE.x + Math.cos(a) * 208 * out, y: EUROPE.y + 6 + (Math.sin(a) * 62 - Math.cos(a) * 26) * out, near: 0.72 + 0.28 * Math.sin(a) };
        };
        if (k <= 0) {
          if (out > 0)
            for (let n = lite ? 4 : 9; n >= 0; n--) {
              const p = ring(n * (lite ? 0.055 : 0.028));
              stamp(i ? (i % 3 ? cyan : mint) : pink, p.x, p.y, (i ? 20 : 40) * p.near * (1 - n / 13), out * p.near * (n ? 0.4 : 1) * (1 - n / 10));
            }
          continue;
        }
        const lift = i ? rnd(i + 200) * 430 - 340 : 70;
        const ease = k * k * (3 - 2 * k);
        if (k < 1) {
          for (let n = TAIL; n >= 0; n--) {
            const p = route(clamp(ease - (n * 0.2) / TAIL), lift);
            if (go < 1 && out > 0) {
              const from = ring(n * 0.02);
              p.x += (from.x - p.x) * (1 - go);
              p.y += (from.y - p.y) * (1 - go);
            }
            stamp(i ? (i % 3 ? cyan : mint) : pink, p.x, p.y, (i ? 22 : 46) * (1 - n / (TAIL + 3)), (n ? 0.5 : 1) * (1 - n / (TAIL + 1)) ** 1.5 * (out > 0 ? 1 : Math.min(1, k * 8)));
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
        c.ellipse(ISRAEL.x, SEA, 282, 372 * dome, 0, Math.PI, 0);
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
        for (let y = 0; y < 9; y++)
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
          <button key={s.title} ref={i === 2 ? clock : undefined} className={`${i === at ? 'is-on' : ''}${i < at ? ' is-past' : ''}`} aria-current={i === at} onClick={() => go(i)}>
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
