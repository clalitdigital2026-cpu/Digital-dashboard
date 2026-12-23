/** Drawings of the night the systems moved. Everything is drawn on the 1920x1080 frame and extends past its sides. */

export const SEA = 704;
/** Time flows right to left, like the text, and so does the journey. */
export const EUROPE = { x: 1650, y: 484 };
export const ISRAEL = { x: 690, y: 484 };

export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const smooth = (v: number, a: number, b: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** The same "random" numbers on every visit. */
export const rnd = (i: number): number => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

type Ctx = CanvasRenderingContext2D;

export const layer = (w: number, h: number, draw: (c: Ctx) => void): HTMLCanvasElement => {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  return el;
};

/** A soft round light, drawn once and stamped many times. */
export const glow = (color: string): HTMLCanvasElement =>
  layer(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.12, `rgba(${color},.95)`);
    g.addColorStop(0.4, `rgba(${color},.28)`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

/** One soft fold of the northern lights: bright at the hem, fading upwards. */
export const curtain = (hem: string, top: string): HTMLCanvasElement =>
  layer(64, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, `rgba(${top},0)`);
    g.addColorStop(0.45, `rgba(${top},.45)`);
    g.addColorStop(0.86, `rgba(${hem},.9)`);
    g.addColorStop(1, `rgba(${hem},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 256);
    const side = c.createLinearGradient(0, 0, 64, 0);
    side.addColorStop(0, 'rgba(0,0,0,0)');
    side.addColorStop(0.5, '#000');
    side.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = side;
    c.fillRect(0, 0, 64, 256);
  });

/** A lightning bolt between two points. A new `seed` is a new bolt. */
export function bolt(c: Ctx, a: { x: number; y: number }, b: { x: number; y: number }, seed: number, rough: number): void {
  c.beginPath();
  c.moveTo(a.x, a.y);
  for (let i = 1; i < 14; i++) {
    const k = i / 14;
    c.lineTo(a.x + (b.x - a.x) * k + (rnd(seed + i) - 0.5) * rough * 0.5, a.y + (b.y - a.y) * k + (rnd(seed + i + 50) - 0.5) * rough);
  }
  c.lineTo(b.x, b.y);
}

const cloudPath = (c: Ctx): void => {
  c.beginPath();
  c.moveTo(-112, 62);
  c.bezierCurveTo(-176, 62, -180, -18, -118, -24);
  c.bezierCurveTo(-116, -84, -42, -104, -10, -62);
  c.bezierCurveTo(26, -104, 104, -76, 100, -20);
  c.bezierCurveTo(168, -22, 174, 62, 108, 62);
  c.closePath();
};

/** Places of the small server lights inside the cloud, from the bottom up. */
export const LIGHTS = (() => {
  const c = document.createElement('canvas').getContext('2d')!;
  cloudPath(c);
  const out: { x: number; y: number; seed: number }[] = [];
  for (let y = 46; y > -90; y -= 17) for (let x = -150; x <= 150; x += 15) if (c.isPointInPath(x, y) && c.isPointInPath(x + 11, y) && c.isPointInPath(x - 11, y - 8)) out.push({ x, y, seed: rnd(x * 3 + y * 7) });
  return out;
})();

/** `on` is how much of it is lit, `body` how solid it looks. */
export function cloud(c: Ctx, at: { x: number; y: number }, rgb: string, on: number, body: number, t: number, flicker: number): void {
  c.save();
  c.globalAlpha = 1;
  c.translate(at.x, at.y + Math.sin(t * 0.8 + at.x) * 5);
  c.scale(1.2, 1.2);
  cloudPath(c);
  c.fillStyle = `rgba(8,14,58,${0.82 * body})`;
  c.fill();
  c.lineWidth = 12;
  c.strokeStyle = `rgba(${rgb},${0.16 * body * (0.4 + on)})`;
  c.stroke();
  c.lineWidth = 3.4;
  c.strokeStyle = `rgba(${rgb},${0.3 + 0.7 * body * clamp(on * 1.4)})`;
  if (on < 0.05) c.setLineDash([10, 12]);
  c.stroke();
  LIGHTS.forEach((l, i) => {
    const lit = i / LIGHTS.length < on && (flicker <= 0 || rnd(Math.floor(t * 18) + i) > flicker);
    const beat = 0.65 + 0.35 * Math.sin(t * (2 + l.seed * 5) + l.seed * 20);
    c.fillStyle = lit ? `rgba(${rgb},${beat})` : 'rgba(120,140,210,.16)';
    c.fillRect(l.x - 4.5, l.y - 3, 9, 6);
  });
  c.restore();
}

type Tower = [x: number, w: number, h: number, top?: 'spire' | 'gable' | 'round' | 'slant' | 'dome'];
const OLD_TOWN: Tower[] = [
  [1440, 54, 46, 'gable'], [1492, 48, 70, 'gable'], [1538, 42, 112, 'spire'], [1580, 66, 58, 'gable'], [1646, 50, 84, 'gable'], [1696, 34, 142, 'spire'], [1730, 34, 142, 'spire'],
  [1764, 78, 74, 'gable'], [1842, 54, 60, 'gable'], [1896, 46, 100, 'dome'], [1942, 80, 64, 'gable'], [2022, 60, 82, 'gable'], [2082, 44, 124, 'spire'], [2126, 90, 60, 'gable'], [2216, 80, 44, 'gable'], [2296, 90, 60, 'gable'],
];
const COAST: Tower[] = [
  [-420, 90, 50], [-330, 60, 96], [-270, 74, 60], [-196, 50, 120, 'slant'], [-146, 90, 66], [-56, 60, 90], [4, 80, 54], [84, 50, 110, 'slant'], [134, 80, 64], [214, 60, 92], [274, 86, 58], [360, 52, 108], [412, 64, 70],
  [476, 46, 124, 'slant'], [522, 60, 78], [582, 58, 168, 'round'], [640, 54, 150], [694, 58, 186, 'slant'], [752, 66, 92], [818, 44, 132], [862, 70, 66], [932, 48, 84, 'dome'], [980, 62, 44], [1042, 50, 28],
];

/** Silhouette and windows are separate layers, so the lights of a city can go out. */
function town(c: Ctx, towers: Tower[], ox: number, windows: boolean): void {
  towers.forEach(([x0, w, h, top], n) => {
    const x = x0 + ox;
    const y = SEA - h;
    if (windows) {
      for (let wy = y + 12; wy < SEA - 8; wy += 13)
        for (let wx = x + 8; wx < x + w - 8; wx += 11) {
          const r = rnd(n * 91 + wx * 1.3 + wy * 7.7);
          // Quiet behind the names of the stations.
          if (r < (x0 < 430 ? 0.93 : 0.46)) continue;
          c.fillStyle = r > 0.9 ? 'rgba(130,240,255,.95)' : `rgba(255,${200 + r * 30},130,${0.4 + r * 0.55})`;
          c.fillRect(wx, wy, 4, 6);
        }
      return;
    }
    c.beginPath();
    c.moveTo(x, SEA);
    if (top === 'gable') c.lineTo(x, y), c.lineTo(x + w / 2, y - w * 0.42), c.lineTo(x + w, y);
    else if (top === 'spire') c.lineTo(x, y), c.lineTo(x + w / 2, y - 62), c.lineTo(x + w, y);
    else if (top === 'slant') c.lineTo(x, y), c.lineTo(x + w, y - 24);
    else if (top === 'round') c.lineTo(x, y), c.ellipse(x + w / 2, y, w / 2, 12, 0, Math.PI, 0);
    else if (top === 'dome') c.lineTo(x, y), c.arc(x + w / 2, y, w / 2, Math.PI, 0);
    else c.lineTo(x, y), c.lineTo(x + w, y);
    c.lineTo(x + w, SEA);
    c.fill();
  });
}

const palm = (c: Ctx, x: number, h: number): void => {
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x, SEA);
  c.quadraticCurveTo(x + 5, SEA - h / 2, x - 3, SEA - h);
  c.stroke();
  c.lineWidth = 3.4;
  [-2.9, -2.4, -1.9, -1.25, -0.75, -0.25].forEach((a) => {
    c.beginPath();
    c.moveTo(x - 3, SEA - h);
    c.quadraticCurveTo(x - 3 + Math.cos(a) * 14, SEA - h + Math.sin(a) * 18, x - 3 + Math.cos(a) * 26, SEA - h + Math.sin(a) * 10 + 9);
    c.stroke();
  });
};

export const skyline = (w: number, ox: number): HTMLCanvasElement =>
  layer(w, SEA, (c) => {
    c.fillStyle = '#050823';
    c.strokeStyle = '#050823';
    town(c, OLD_TOWN, ox, false);
    town(c, COAST, ox, false);
    [1000, 1036, 1092, 1112, 744].forEach((x, i) => palm(c, x + ox, 46 + (i % 3) * 10));
  });
export const windowsOf = (w: number, ox: number, side: 'europe' | 'israel'): HTMLCanvasElement => layer(w, SEA, (c) => town(c, side === 'europe' ? OLD_TOWN : COAST, ox, true));

/** The band of the galaxy, at half size: it is soft anyway. */
export const galaxy = (w: number): HTMLCanvasElement =>
  layer(Math.ceil(w / 2), SEA / 2, (c) => {
    const tints = ['120,90,255', '255,70,190', '70,150,255', '190,110,255'].map(glow);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 170; i++) {
      const k = rnd(i + 3);
      const off = (rnd(i + 31) + rnd(i + 77) - 1) * 130;
      const r = 26 + rnd(i + 131) * 92;
      c.globalAlpha = 0.03 + rnd(i + 170) * 0.075;
      c.drawImage(tints[i % 4], k * (w / 2) - r + off * 0.3, 20 + k * 250 + off - r, r * 2, r * 2);
    }
    c.fillStyle = '#fff';
    for (let i = 0; i < 900; i++) {
      const k = rnd(i + 1000);
      const off = (rnd(i + 2100) + rnd(i + 3300) + rnd(i + 4400) - 1.5) * 95;
      c.globalAlpha = 0.15 + rnd(i + 5000) * 0.6;
      c.fillRect(k * (w / 2) + off * 0.3, 20 + k * 250 + off, 0.9, 0.9);
    }
  });

/** The line between the two clouds. `lift` raises it, for lights that fly higher than the cable. */
export const route = (k: number, lift = 0): { x: number; y: number } => {
  const a = { x: EUROPE.x - 158, y: EUROPE.y + 10 };
  const b = { x: ISRAEL.x + 158, y: ISRAEL.y + 10 };
  const top = 290 - lift;
  const u = 1 - k;
  return { x: u * u * a.x + 2 * u * k * ((a.x + b.x) / 2) + k * k * b.x, y: u * u * a.y + 2 * u * k * top + k * k * b.y };
};
