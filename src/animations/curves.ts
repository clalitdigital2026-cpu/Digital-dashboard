export type Pt = { x: number; y: number };
/** Four points of a cubic Bézier. */
export type Cubic = [Pt, Pt, Pt, Pt];

export const SOURCE: Pt = { x: 960, y: 278 };

export function cubicAt([a, b, c, d]: Cubic, t: number): Pt {
  const u = 1 - t;
  const k0 = u * u * u;
  const k1 = 3 * u * u * t;
  const k2 = 3 * u * t * t;
  const k3 = t * t * t;
  return {
    x: k0 * a.x + k1 * b.x + k2 * c.x + k3 * d.x,
    y: k0 * a.y + k1 * b.y + k2 * c.y + k3 * d.y,
  };
}

/**
 * One tentacle: two joined cubics from the source, through `via`, into the top of a circle.
 * `sway` (roughly -1..1) bends the curve without moving its ends.
 */
export function tentacle(s: Pt, via: Pt, end: Pt, sway = 0, sway2 = 0): [Cubic, Cubic] {
  const dx = end.x - s.x;
  const dy = end.y - s.y;
  const steep = Math.min(1, Math.abs(dy) / (Math.abs(dx) + 1));
  const m = { x: via.x + sway * 9, y: via.y + sway2 * 9 };
  // One tangent direction at `via`, scaled per side, keeps the joint smooth and free of kinks.
  const tl = Math.hypot(dx * 0.8, dy * steep) || 1;
  const ux = (dx * 0.8) / tl;
  const uy = (dy * steep) / tl;
  const first = Math.hypot(m.x - s.x, m.y - s.y) * 0.4;
  const last = Math.hypot(end.x - m.x, end.y - m.y);
  return [
    [
      s,
      { x: s.x + (m.x - s.x) * 0.22 + sway2 * 6, y: s.y + 30 + (m.y - s.y) * 0.32 },
      { x: m.x - ux * first + sway * 8, y: m.y - uy * first },
      m,
    ],
    [
      m,
      { x: m.x + ux * last * 0.36 - sway * 6, y: m.y + uy * last * 0.36 },
      { x: end.x + sway2 * 7, y: end.y - Math.min(130, last * 0.42) },
      end,
    ],
  ];
}

const f = (n: number) => n.toFixed(1);
export const cubicsToPath = (cs: Cubic[]): string =>
  `M${f(cs[0][0].x)} ${f(cs[0][0].y)}` +
  cs.map(([, b, c, d]) => `C${f(b.x)} ${f(b.y)} ${f(c.x)} ${f(c.y)} ${f(d.x)} ${f(d.y)}`).join('');

/** Arc-length table so that light travels at an even speed. */
export class Sampler {
  private pts: Pt[] = [];
  private len: number[] = [];
  total = 0;

  constructor(private perCubic = 22) {}

  update(cs: Cubic[]): this {
    const { pts, len, perCubic } = this;
    let n = 0;
    let acc = 0;
    cs.forEach((c, ci) => {
      for (let i = ci === 0 ? 0 : 1; i <= perCubic; i++) {
        const p = cubicAt(c, i / perCubic);
        if (n > 0) acc += Math.hypot(p.x - pts[n - 1].x, p.y - pts[n - 1].y);
        pts[n] = p;
        len[n] = acc;
        n++;
      }
    });
    pts.length = n;
    len.length = n;
    this.total = acc;
    return this;
  }

  at(t: number): Pt {
    const { pts, len } = this;
    const target = Math.min(1, Math.max(0, t)) * this.total;
    let lo = 0;
    let hi = len.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (len[mid] <= target) lo = mid;
      else hi = mid;
    }
    const span = len[hi] - len[lo] || 1;
    const k = (target - len[lo]) / span;
    return {
      x: pts[lo].x + (pts[hi].x - pts[lo].x) * k,
      y: pts[lo].y + (pts[hi].y - pts[lo].y) * k,
    };
  }

  /** Arc-length position (0..1) of the end of cubic number `i`. */
  jointAt(i: number): number {
    return this.len[Math.min(this.len.length - 1, i * this.perCubic)] / (this.total || 1);
  }
}

/** Smooth curve through a list of points (centripetal enough for our gentle rails). */
export function spline(points: Pt[]): Cubic[] {
  const out: Cubic[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    out.push([
      p1,
      { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
      { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
      p2,
    ]);
  }
  return out;
}

/** Deterministic pseudo random, so that a composition looks the same on every load. */
export const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
