import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { RotateCcw } from 'lucide-react';
import { LineIcon } from '../../icons/line';
import { lite } from '../../hooks/device';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { clamp, glow, layer, rnd, smooth } from './night-art';
import type { SceneProps } from './index';

interface Step {
  title: string;
  text: string;
}
interface Way {
  icon: string;
  title: string;
}

const PINK = [255, 96, 200];
const MINT = [120, 255, 205];
const POINTS = lite ? 260 : 460;
const RAIN = lite ? 50 : 120;
const PETALS = lite ? 26 : 54;
/** Seconds from one moment to the next, and how long to stay there. */
const TRAVEL = [1.4, 2, 2.8, 2.4];
const STAY = [4.4, 6.4, 5.6];

const HEAD = { x: 1480, y: 470 };
const KNOT = { x: 1480, y: 316 };
const CHILD = { x: 1258, y: 566 };
/** Where the straightened thread passes. The ways ahead hang on it. */
const WAYS = [1130, 950, 770, 590];
const flow = (x: number, t: number) => 372 + Math.sin(x * 0.0072 + t * 0.5) * 26;
const hill = (x: number) => 742 - 46 * Math.exp(-(((x - 1420) / 420) ** 2)) + Math.sin(x * 0.004) * 14;

/** A knot of one long thread. `k` runs along it. */
const tangle = (k: number, t: number, r: number) => {
  const a = k * 6.283;
  return {
    x: Math.cos(a * 7 + t * 0.35) * r * (0.62 + 0.38 * Math.sin(a * 5 + 1)) + Math.sin(a * 11) * r * 0.22,
    y: Math.sin(a * 6 - t * 0.28) * r * 0.78 * (0.66 + 0.34 * Math.cos(a * 4)) + Math.cos(a * 13 + t * 0.2) * r * 0.2,
  };
};

/** Places of the words around the knot. */
const AROUND = [[1206, 262], [1748, 280], [1196, 392], [1760, 402]];

/** A soft patch without a bright heart, for clouds. */
const haze = (rgb: string): HTMLCanvasElement =>
  layer(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},.8)`);
    g.addColorStop(0.5, `rgba(${rgb},.42)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

interface Look {
  skin: string;
  hair: string;
  top: string;
  legs: string;
}
/** Sitting with crossed legs and a phone, on (0, 0). */
const Sitter = ({ look, long }: { look: Look; long?: boolean }) => (
  <g className="mi-breathe">
    {long && <path className="mi-head" fill={look.hair} d="M-37-196C-40-250 40-250 37-196L44-126C30-108-30-108-44-126Z" />}
    <path fill={look.legs} d="M-104 2C-122-22-84-46-40-42H40C84-46 122-22 104 2 92 18 30 12 0 4-30 12-92 18-104 2Z" />
    <path fill="rgba(0,0,0,.16)" d="M-84-2C-40-26 0-18 34 6 10 6 0 4 0 4-30 12-74 14-84-2Z" />
    <path fill={look.top} d="M-46-30C-54-90-50-132-14-138H14C50-132 54-90 46-30 20-22-20-22-46-30Z" />
    <path fill={look.skin} d="M-11-154H11V-134C11-124-11-124-11-134Z" />
    <g className="mi-head">
      <circle fill={look.skin} cy="-184" r="33" />
      <path fill={look.hair} d="M-36-182C-42-234 42-234 36-182 28-204 8-212-10-208-22-206-34-198-36-182Z" />
      <path className="mi-face is-low" d="M-17-180Q-12-175-7-180M7-180Q12-175 17-180M-7-164Q0-169 7-164" />
      <path className="mi-face is-calm" d="M-18-182Q-12-188-6-182M6-182Q12-188 18-182M-10-168Q0-157 10-168" />
    </g>
    <path fill="none" stroke={look.top} strokeWidth="21" strokeLinecap="round" strokeLinejoin="round" d="M-42-112C-60-80-52-58-18-60M42-112C60-80 52-58 18-60" />
    <circle fill={look.skin} cx="-15" cy="-60" r="11" />
    <circle fill={look.skin} cx="15" cy="-60" r="11" />
    <rect x="-15" y="-88" width="30" height="46" rx="6" fill="#0d1130" stroke="#fff" strokeWidth="2.4" />
    <circle className="mi-light" cy="-65" r="8" fill="#25d366" />
  </g>
);

/** A tangled thread above someone's head. A few answers loosen it, and it opens into a way forward. */
export function Mind({ config }: SceneProps) {
  const steps = config.moments as Step[];
  const ways = config.ways as Way[];
  const words = config.words as string[];
  const talk = config.talk as { from: 'bot' | 'user'; text: string }[];
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const mood = useRef({ T: 0 });
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    const from = mood.current.T;
    const move = gsap.to(mood.current, { T: at, duration: prefersReducedMotion() ? 0.01 : at === Math.round(from) + 1 ? TRAVEL[at] : 1.5, ease: 'sine.inOut' });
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
    // A phone on its side shows more than the frame, so the hills go on past its edges.
    const long = Math.max(window.innerWidth, window.innerHeight) / Math.min(window.innerWidth, window.innerHeight);
    const ox = Math.ceil(clamp((long * 1080 - 1920) / 2, 0, 400));
    const W = 1920 + ox * 2;
    el.width = W;
    el.height = 1080;
    el.style.left = `${-ox}px`;
    el.style.width = `${W}px`;
    const font = getComputedStyle(root.current!).fontFamily;
    const dot = { mint: glow('110,255,200'), pink: glow('255,90,200'), white: glow('225,235,255'), storm: haze('20,14,58'), fog: haze('122,112,196'), sun: glow('255,214,160'), dawn: haze('255,214,160') };
    const stamp = (g: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, a: number) => {
      if (a <= 0.01) return;
      c.globalAlpha = Math.min(1, a);
      c.drawImage(g, x - rx, y - ry, rx * 2, ry * 2);
    };

    const slope = (lift: number, k: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(-ox, 1080);
      for (let x = -ox; x <= W - ox + 24; x += 24) c.lineTo(x, hill(x * k + lift * 6) - lift);
      c.lineTo(W - ox, 1080);
      c.fill();
    };

    /** One thread: `open` 0 is a knot at `knot`, 1 is a calm line that ends at `end`. */
    const thread = (points: number, knot: { x: number; y: number }, r: number, open: number, t: number, line: (k: number) => { x: number; y: number }, width: number, a: number) => {
      const size = r * (1 - open * 0.45);
      const list = Array.from({ length: points }, (_, i) => {
        const k = i / (points - 1);
        // The far end is pulled out first.
        const w = smooth(open * 1.7 - (1 - k) * 0.7, 0, 1);
        const q = tangle(k, t, size);
        const l = line(k);
        return { x: knot.x + q.x + (l.x - knot.x - q.x) * w, y: knot.y + q.y + (l.y - knot.y - q.y) * w, w };
      });
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const chunk = 12;
      for (const [wide, alpha] of [[width * 5, 0.13], [width, 0.95]]) {
        c.lineWidth = wide;
        for (let i = 0; i < points - 1; i += chunk) {
          const m = list[Math.min(points - 1, i + chunk / 2)].w;
          c.strokeStyle = `rgb(${PINK.map((v, n) => Math.round(v + (MINT[n] - v) * m)).join()})`;
          c.globalAlpha = alpha * a;
          c.beginPath();
          c.moveTo(list[i].x, list[i].y);
          for (let j = i + 1; j <= Math.min(points - 1, i + chunk); j++) c.lineTo(list[j].x, list[j].y);
          c.stroke();
        }
      }
      return list;
    };

    let t = 0;
    const draw = () => {
      const { T } = mood.current;
      const calm = smooth(T, 0.6, 2);
      const open = 0.4 * smooth(T, 0.15, 1) + 0.6 * smooth(T, 1.05, 1.95);
      const child = smooth(T, 2.1, 2.7);
      const free = smooth(T, 2.35, 3);
      root.current?.style.setProperty('--calm', calm.toFixed(3));
      root.current?.style.setProperty('--child', child.toFixed(3));
      root.current?.style.setProperty('--free', free.toFixed(3));

      c.setTransform(1, 0, 0, 1, ox, 0);
      c.clearRect(-ox, 0, W, 1080);
      // Morning light behind the hills
      stamp(dot.dawn, 960, 730, 1300, 420, calm * 0.75);
      for (let i = 0; i < 60; i++) stamp(dot.white, rnd(i) * W - ox, rnd(i + 200) * 430, 5 + rnd(i + 90) * 6, 5 + rnd(i + 90) * 6, (1 - calm * 0.8) * (0.3 + 0.5 * Math.sin(t * (0.5 + rnd(i + 7)) + i) ** 2));

      // The weather leaves as the thread loosens.
      for (let i = 0; i < 16; i++) {
        const away = calm * (500 + rnd(i + 60) * 700) * (i % 2 ? 1 : -1);
        const x = KNOT.x + (rnd(i + 20) - 0.5) * 760 + away + Math.sin(t * 0.25 + i) * 26;
        const y = 170 + rnd(i + 40) * 190 + Math.sin(t * 0.4 + i * 2) * 9;
        const r = 130 + rnd(i + 80) * 130;
        stamp(i % 3 ? dot.storm : dot.fog, x, y, r * 1.5, r * 0.72, (1 - calm) * (i % 3 ? 0.9 : 0.42));
      }
      if (calm < 1) {
        c.strokeStyle = '#b9c4ff';
        c.lineWidth = 2;
        c.globalAlpha = 0.38 * (1 - calm);
        c.beginPath();
        for (let i = 0; i < RAIN; i++) {
          const k = (t * (0.9 + rnd(i) * 0.5) + rnd(i + 33)) % 1;
          const x = KNOT.x + (rnd(i + 66) - 0.5) * 860 - k * 40;
          const y = 250 + k * 470;
          c.moveTo(x, y);
          c.lineTo(x - 3, y + 26);
        }
        c.stroke();
      }

      c.globalAlpha = 1;
      slope(74, 0.8, `rgb(${40 + calm * 58},${38 + calm * 82},${104 + calm * 44})`);
      slope(30, 0.9, `rgb(${26 + calm * 24},${28 + calm * 72},${84 + calm * 26})`);
      slope(0, 1, `rgb(${13 + calm * 2},${18 + calm * 40},${58 + calm * 18})`);
      const deep = c.createLinearGradient(0, 760, 0, 960);
      deep.addColorStop(0, 'rgba(8,10,44,0)');
      deep.addColorStop(1, 'rgba(8,10,44,.94)');
      c.fillStyle = deep;
      c.fillRect(-ox, 760, W, 320);

      // Flowers open on the hill, one after another.
      for (let i = 0; i < PETALS; i++) {
        const x = 480 + rnd(i + 410) * (W - ox - 500);
        if (Math.abs(x - HEAD.x) < 130 || (Math.abs(x - CHILD.x) < 90 && T > 2)) continue;
        const grow = smooth(T, 0.7 + rnd(i + 450) * 0.9, 1.4 + rnd(i + 450) * 0.9);
        if (grow <= 0) continue;
        const foot = hill(x) + 4 + rnd(i + 470) * 22;
        const h = (22 + rnd(i + 490) * 34) * grow;
        const lean = Math.sin(t * 1.1 + x * 0.01) * 5 * grow;
        c.globalAlpha = 0.9;
        c.strokeStyle = '#3fbf95';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, foot);
        c.quadraticCurveTo(x, foot - h * 0.6, x + lean, foot - h);
        c.stroke();
        c.fillStyle = ['#ff8fd8', '#ffd68a', '#ffffff', '#b8a4ff'][i % 4];
        for (let p = 0; p < 5; p++) {
          c.beginPath();
          c.arc(x + lean + Math.cos(p * 1.257 + i) * 5.5 * grow, foot - h + Math.sin(p * 1.257 + i) * 5.5 * grow, 4.4 * grow, 0, 7);
          c.fill();
        }
        c.fillStyle = '#ff9f43';
        c.beginPath();
        c.arc(x + lean, foot - h, 3 * grow, 0, 7);
        c.fill();
      }
      // Two birds, once it is quiet.
      c.strokeStyle = '#fff';
      c.lineWidth = 3.4;
      for (let i = 0; i < 3; i++) {
        const x = 1880 - ((t * 46 + i * 74) % 1500);
        const y = 236 + i * 24 + Math.sin(t + i) * 12;
        const flap = Math.sin(t * 6 + i * 2) * 9;
        c.globalAlpha = smooth(T, 1.6, 2) * 0.8 * smooth(x, 440, 640);
        c.beginPath();
        c.moveTo(x - 17, y - flap);
        c.quadraticCurveTo(x - 6, y - 4, x, y);
        c.quadraticCurveTo(x + 6, y - 4, x + 17, y - flap);
        c.stroke();
      }

      // What sits inside the knot
      c.fillStyle = '#ffe3f6';
      c.textAlign = 'center';
      c.font = `600 35px ${font}`;
      const heavy = 1 - smooth(T, 0.1, 0.7);
      if (heavy > 0.01)
        words.forEach((word, i) => {
          const [x, y] = AROUND[i % AROUND.length];
          c.globalAlpha = heavy * (0.82 + 0.18 * Math.sin(t * 0.9 + i * 1.7));
          c.fillText(word, x + Math.sin(t * 0.5 + i) * 10, y + Math.sin(t * 0.8 + i * 2) * 9);
        });

      c.globalCompositeOperation = 'lighter';
      stamp(dot.pink, KNOT.x, KNOT.y, 270, 240, 0.4 * (1 - open));
      c.globalCompositeOperation = 'source-over';
      const line = (k: number) => {
        // From the head, up, and away to the left.
        const x = HEAD.x - 20 - k * (HEAD.x - 20 - 520);
        const rise = smooth(k, 0, 0.16);
        return { x, y: (HEAD.y - 6) * (1 - rise) + flow(x, t) * rise };
      };
      const main = thread(POINTS, KNOT, 124, open, t, line, 5, 1);
      if (child > 0) {
        const top = { x: CHILD.x, y: CHILD.y - 92 };
        const join = (k: number) => ({ x: CHILD.x - k * 120, y: (CHILD.y - 14) * (1 - k) + flow(CHILD.x - 120, t) * k + Math.sin(k * 3.14) * 16 });
        thread(Math.round(POINTS / 3), top, 52, free, t * 1.2 + 4, join, 4, child);
      }

      // Light runs along the open thread and wakes the ways ahead.
      c.globalCompositeOperation = 'lighter';
      const lit = smooth(T, 1.7, 2);
      for (let i = 0; i < 5; i++) {
        const q = main[Math.floor((((t * 0.16 + i / 5) % 1) * (POINTS - 1)) | 0)];
        stamp(dot.mint, q.x, q.y, 24, 24, lit * 0.95);
      }
      for (let i = 0; i < 22; i++) {
        const x = 520 + rnd(i + 700) * 1300 + Math.sin(t * 0.4 + i) * 40;
        stamp(dot.sun, x, 560 + rnd(i + 740) * 160 + Math.sin(t * 0.7 + i * 3) * 24, 9, 9, calm * (0.3 + 0.7 * Math.sin(t * 1.3 + i * 2) ** 2));
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      WAYS.forEach((x, i) => root.current?.style.setProperty(`--y${i}`, `${flow(x, t).toFixed(1)}px`));
    };

    let skip = false;
    const tick = (_: number, dms: number) => {
      if (!prefersReducedMotion()) t += Math.min(0.05, dms / 1000);
      // A phone draws every other frame.
      skip = lite && !skip;
      if (!skip) draw();
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [words]);

  const go = (i: number) => {
    setAuto(false);
    setAt(i);
  };
  const replay = () => {
    setAuto(true);
    setAt(0);
  };

  return (
    <div className="sc sc-night sc-mind" ref={root}>
      <i className="mi-sky" />
      <i className="mi-sky is-calm" />
      <canvas ref={canvas} aria-hidden="true" />
      <svg className="cl-art" viewBox="0 0 1920 1080" aria-hidden="true">
        <g transform={`translate(${HEAD.x} ${HEAD.y + 246}) scale(1.08)`}>
          <Sitter long look={{ skin: '#f2c19c', hair: '#4a2540', top: '#ff6fc1', legs: '#4b57c9' }} />
        </g>
        <g className="mi-child" transform={`translate(${CHILD.x} ${CHILD.y + 158}) scale(.74)`}>
          <Sitter look={{ skin: '#e9b48c', hair: '#7a4322', top: '#ffc857', legs: '#1f9d8f' }} />
        </g>
      </svg>
      {at === 1 && (
        <div className="mi-talk">
          {talk.map((m, i) => (
            <p key={m.text} className={m.from === 'user' ? 'is-mine' : ''} style={{ animationDelay: `${0.7 + i * 1.25}s` }}>
              {m.text}
            </p>
          ))}
        </div>
      )}
      {ways.map((w, i) => (
        <div key={w.title} className={`mi-way${at >= 2 ? ' is-on' : ''}`} style={{ left: WAYS[i], top: `var(--y${i}, 372px)`, transitionDelay: at >= 2 ? `${1.5 + i * 0.35}s` : '0s' }}>
          <span>
            <LineIcon name={w.icon} size={52} stroke={1.7} />
          </span>
          <b>{w.title}</b>
        </div>
      ))}
      <div className="nt-words" aria-live="polite">
        <p key={at}>{steps[at].text}</p>
      </div>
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
      <p className="mi-note">{String(config.note ?? '')}</p>
    </div>
  );
}
