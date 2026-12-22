import { hash } from './curves';

/** The quiet shapes behind the gallery: medicine and digital, drawn once and then only moved. */
type Kind = 'plus' | 'ring' | 'hexagon' | 'capsule' | 'pixels' | 'bubble' | 'pulse' | 'molecule';

const KINDS: Kind[] = ['plus', 'hexagon', 'ring', 'capsule', 'pixels', 'bubble', 'pulse', 'molecule'];
const TINTS = ['90,190,255', '0,232,255', '255,95,205', '120,150,255'];
const SIZE = 160;

function outline(c: CanvasRenderingContext2D, kind: Kind): void {
  c.beginPath();
  if (kind === 'plus') {
    const a = 14;
    const b = 42;
    const points = [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]];
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  } else if (kind === 'ring') {
    c.arc(0, 0, 42, 0.5, 5.6);
    c.moveTo(25, 0);
    c.arc(0, 0, 25, 0, 6.3);
  } else if (kind === 'hexagon') {
    for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * 1.0472) * 44, Math.sin(i * 1.0472) * 44);
    c.closePath();
  } else if (kind === 'capsule') {
    c.roundRect(-46, -19, 92, 38, 19);
    c.moveTo(0, -19);
    c.lineTo(0, 19);
  } else if (kind === 'bubble') {
    c.roundRect(-44, -34, 88, 58, 18);
    c.moveTo(-20, 24);
    c.lineTo(-24, 42);
    c.lineTo(-2, 24);
  } else if (kind === 'pulse') {
    [[-60, 0], [-26, 0], [-15, -14], [-3, 34], [12, -40], [22, 0], [60, 0]].forEach(([x, y]) => c.lineTo(x, y));
  } else if (kind === 'molecule') {
    const atoms = [[0, 0, 13], [38, -24, 8], [-36, -20, 9], [6, 42, 8]];
    atoms.slice(1).forEach(([x, y]) => {
      c.moveTo(x * 0.34, y * 0.34);
      c.lineTo(x * 0.8, y * 0.8);
    });
    atoms.forEach(([x, y, r]) => {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, 6.3);
    });
  } else {
    [[-34, 10, 24], [-4, -18, 20], [22, -40, 15], [22, 6, 12]].forEach(([x, y, s]) => c.roundRect(x, y, s, s, 4));
  }
}

function sprite(kind: Kind, tint: string): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  const c = el.getContext('2d')!;
  c.translate(SIZE / 2, SIZE / 2);
  c.lineJoin = c.lineCap = 'round';
  outline(c, kind);
  if (kind !== 'pulse' && kind !== 'ring') {
    c.fillStyle = `rgba(${tint},.16)`;
    c.fill();
  }
  // A wide faint line under a thin one reads as a glow and costs nothing later.
  c.strokeStyle = `rgba(${tint},.22)`;
  c.lineWidth = 10;
  c.stroke();
  c.strokeStyle = `rgba(${tint},1)`;
  c.lineWidth = 2.6;
  c.stroke();
  return el;
}

interface Floater {
  art: HTMLCanvasElement;
  x: number;
  y: number;
  /** 0 is far and small, 1 is near, large and faster. */
  z: number;
  vx: number;
  vy: number;
  spin: number;
  phase: number;
}

interface Streak {
  wait: number;
  t: number;
  y: number;
  tilt: number;
  side: 1 | -1;
  tint: string;
}

const wrap = (v: number, lo: number, hi: number) => lo + ((((v - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));

export class Floaters {
  private list: Floater[];
  private streaks: Streak[];

  constructor(low: boolean) {
    this.list = Array.from({ length: low ? 11 : 20 }, (_, i) => {
      const h = (k: number) => hash(i * 13.7 + k);
      const z = h(1);
      return {
        art: sprite(KINDS[i % KINDS.length], TINTS[Math.floor(h(2) * TINTS.length)]),
        // Spread over a loose grid, so that they never start as one clump.
        x: ((i * 0.381966) % 1) + (h(3) - 0.5) * 0.06,
        y: (i + h(4)) / (low ? 11 : 20),
        z,
        vx: (h(5) < 0.5 ? -1 : 1) * (0.006 + h(6) * 0.009) * (0.5 + z),
        vy: -(0.006 + h(7) * 0.012) * (0.5 + z),
        spin: (h(8) - 0.5) * 0.34,
        phase: h(9) * 6.28,
      };
    }).sort((a, b) => a.z - b.z);
    this.streaks = [0, 1].map((i) => ({ wait: 1.5 + i * 4, t: 0, y: 0.3 + i * 0.4, tilt: 0.1, side: i ? 1 : -1, tint: TINTS[i + 1] }));
  }

  /** `turn` is how far the carousel has turned, `calm` goes to 1 behind a product page. */
  draw(c: CanvasRenderingContext2D, w: number, h: number, k: number, t: number, dt: number, turn: number, calm: number): void {
    const strength = 1 - calm * 0.55;
    for (const f of this.list) {
      const sway = Math.sin(t * 0.32 + f.phase) * 0.022;
      const x = wrap(f.x + f.vx * t + sway + turn * (0.05 + f.z * 0.16), -0.09, 1.09);
      const y = wrap(f.y + f.vy * t + Math.cos(t * 0.27 + f.phase) * 0.02, -0.12, 1.12);
      const size = (0.5 + f.z * 0.95) * SIZE * k * (1 + Math.sin(t * 0.8 + f.phase) * 0.06);
      c.globalAlpha = (0.13 + f.z * 0.17 + Math.sin(t * 0.55 + f.phase * 2) * 0.05) * strength;
      c.save();
      c.translate(x * w, y * h);
      c.rotate(f.phase + f.spin * t);
      c.drawImage(f.art, -size / 2, -size / 2, size, size);
      c.restore();
    }
    c.globalAlpha = 1;
    for (const s of this.streaks) this.streak(c, s, w, h, k, dt, strength);
  }

  /** Now and then a thin light crosses the whole screen. */
  private streak(c: CanvasRenderingContext2D, s: Streak, w: number, h: number, k: number, dt: number, strength: number): void {
    if (s.wait > 0) {
      s.wait -= dt;
      return;
    }
    s.t += dt / 2.6;
    if (s.t >= 1) {
      Object.assign(s, { t: 0, wait: 3 + Math.random() * 6, y: 0.18 + Math.random() * 0.68, tilt: (Math.random() - 0.5) * 0.36, side: Math.random() < 0.5 ? 1 : -1, tint: TINTS[Math.floor(Math.random() * 3)] });
      return;
    }
    const at = (p: number) => [w * (0.5 + s.side * (p * 1.5 - 0.75)), h * (s.y + s.tilt * (p - 0.5))];
    const [x, y] = at(s.t);
    const [tx, ty] = at(s.t - 0.2);
    const light = c.createLinearGradient(tx, ty, x, y);
    light.addColorStop(0, `rgba(${s.tint},0)`);
    light.addColorStop(1, `rgba(${s.tint},${(0.55 * strength).toFixed(3)})`);
    c.strokeStyle = light;
    c.lineWidth = 2.4 * k;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(tx, ty);
    c.lineTo(x, y);
    c.stroke();
  }
}
