import gsap from 'gsap';
import type { Product, Slot } from '../data/types';
import { cubicsToPath, hash, Sampler, SOURCE, tentacle, type Pt } from './curves';
import { setIconRate } from './icons';

const NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;

/** Half the width of a name under its circle, as in scripts/check-content.mjs */
const nameHalf = (title: string) => Math.min(290, title.length * 17.2) / 2;

/**
 * How far each circle may wander on its own: up to `most`, or half the free space next to its
 * nearest neighbour, so that a crowded category stays readable and a sparse one really moves.
 */
export function roam(products: Product[], slots: Slot[], most = 56, least = 9): number[] {
  const boxes = products.map((p, i) => {
    const s = slots[i];
    const half = Math.max(s.r, nameHalf(p.title));
    return { l: s.x - half, r: s.x + half, t: s.y - s.r, b: s.y + s.r + (p.title.length * 17.2 > 290 ? 94 : 58) };
  });
  return boxes.map((a, i) => {
    let room = Math.min(a.l - 40, 1880 - a.r, 1000 - a.b + 8);
    boxes.forEach((b, j) => {
      if (i !== j) room = Math.min(room, Math.hypot(Math.max(0, b.l - a.r, a.l - b.r), Math.max(0, b.t - a.b, a.t - b.b)) / 2 - 8);
    });
    return Math.max(least, Math.min(most, room - SWELL));
  });
}
/** The whole group also rides one slow swell, which never changes the distances inside it. */
const SWELL = 10;

const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
};

interface Pulse {
  t: number;
  speed: number;
  dot: SVGGElement;
}

interface Node {
  product: Product;
  slot: Slot;
  el: HTMLElement;
  ring: HTMLElement;
  icon: HTMLElement;
  group: SVGGElement;
  lines: SVGPathElement[];
  comet: SVGPathElement;
  cometGlow: SVGPathElement;
  pulses: Pulse[];
  /** Light that runs through the whole stream and flashes the circle when it lands. */
  beam: { t: number; speed: number; wait: number };
  sampler: Sampler;
  /** Independent motion: two sine waves per axis with unrelated periods. */
  motion: { ax: number; ay: number; px: number; py: number; phx: number; phy: number; ph2: number };
  pos: Pt;
  // Animated by timelines
  appear: number;
  draw: number;
  suck: number;
  float: number;
  hover: number;
  dim: number;
  lift: number;
  flash: number;
}

export interface CarouselItem {
  el: HTMLElement;
  icon: HTMLElement;
}

interface Hooks {
  /** Swap the rendered products. Must commit synchronously. */
  onSwap: (index: number) => void;
  onIndex: (index: number) => void;
}

/**
 * Drives the home screen. React renders the circles and the category icons; every position,
 * stream and pulse is computed here once per frame, outside React.
 */
export class Octopus {
  /** Fractional index of the category at the front of the carousel. */
  offset = 0;
  private nodes: Node[] = [];
  private items: CarouselItem[] = [];
  private index = 0;
  private queued: number | null = null;
  private tl: gsap.core.Timeline | null = null;
  private flow = 1;
  private source = { power: 1 };
  private sourceEl: SVGGElement;
  private streams: SVGGElement;
  private running = false;
  private time = 0;
  private hoverId: string | null = null;
  private highlightTimer = 0;
  attract = false;

  constructor(
    private frame: HTMLElement,
    svgRoot: SVGSVGElement,
    private count: number,
    private hooks: Hooks,
    private calm: boolean,
  ) {
    this.streams = svg('g', {});
    this.sourceEl = svg('g', {});
    this.sourceEl.append(
      svg('ellipse', { rx: 150, ry: 46, fill: 'url(#src-wide)' }),
      svg('ellipse', { rx: 48, ry: 24, fill: 'url(#src-mid)' }),
      svg('ellipse', { rx: 9, ry: 5, fill: '#fff' }),
    );
    svgRoot.append(this.streams, this.sourceEl);
  }

  setCarousel(items: CarouselItem[]): void {
    this.items = items;
    this.placeCarousel();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    gsap.ticker.add(this.tick);
  }

  stop(): void {
    this.running = false;
    gsap.ticker.remove(this.tick);
  }

  destroy(): void {
    this.stop();
    this.tl?.kill();
    gsap.killTweensOf(this);
    this.clearNodes();
    this.streams.remove();
    this.sourceEl.remove();
  }

  get busy(): boolean {
    return !!this.tl?.isActive();
  }

  get current(): number {
    return this.index;
  }

  /** Binds freshly rendered circles to their slots. */
  mount(products: Product[], slots: Slot[], elements: Map<string, HTMLElement>): void {
    this.clearNodes();
    this.hoverId = null;
    const shown = products.slice(0, slots.length);
    const room = roam(shown, slots);
    shown.forEach((product, i) => {
      const el = elements.get(product.id);
      if (!el) return;
      const slot = slots[i];
      const seed = hash(i + product.id.length * 3.7 + slot.x);
      const h = (k: number) => hash(seed * 91 + k);
      const group = svg('g', {});
      const lines = ['s-halo', 's-haze', 's-glow', 's-line', 's-core'].map((c) => svg('path', { class: c, pathLength: 1 }));
      const cometGlow = svg('path', { class: 's-comet-glow', pathLength: 1 });
      const comet = svg('path', { class: 's-comet', pathLength: 1 });
      const pulses = [0, 1].map((k): Pulse => {
        const dot = svg('g', {});
        dot.append(svg('circle', { r: 15, fill: 'url(#dot-glow)' }), svg('circle', { r: 4.2, fill: '#fff' }));
        return { t: (k + 0.35 + h(k + 5) * 0.4) / 2, speed: 0.055 + h(k + 9) * 0.05, dot };
      });
      group.append(...lines, cometGlow, comet, ...pulses.map((p) => p.dot));
      this.streams.append(group);
      const calm = this.calm ? 0.12 : 1;
      this.nodes.push({
        product,
        slot,
        el,
        ring: el.querySelector<HTMLElement>('.bubble-flash')!,
        icon: el.querySelector<HTMLElement>('.icon')!,
        group,
        lines,
        comet,
        cometGlow,
        pulses,
        beam: { t: -1, speed: 0.55 + h(1) * 0.3, wait: 0.6 + h(2) * 4 },
        sampler: new Sampler(),
        motion: {
          ax: room[i] * (0.82 + h(3) * 0.18) * calm,
          ay: room[i] * (0.8 + h(4) * 0.2) * calm,
          px: 7.5 + h(5) * 3.5,
          py: 5.6 + h(6) * 3,
          phx: h(7) * TAU,
          phy: h(8) * TAU,
          ph2: h(10) * TAU,
        },
        pos: { x: slot.x, y: slot.y },
        appear: 0,
        draw: 0,
        suck: 0,
        float: 0,
        hover: 0,
        dim: 0,
        lift: 0,
        flash: 0,
      });
    });
    this.nodes.forEach((n) => setIconRate(n.icon, 1));
    this.render(0);
  }

  private clearNodes(): void {
    this.nodes.forEach((n) => {
      gsap.killTweensOf(n);
      n.group.remove();
    });
    this.nodes = [];
  }

  /* ---------------------------------------------------------------- transitions */

  /** Adds "streams grow, products spring out, floating begins" to a timeline. */
  private addEntrance(tl: gsap.core.Timeline, at: number): void {
    tl.call(() => void (this.flow = 1), undefined, at);
    tl.fromTo(this.source, { power: 0 }, { power: 2.2, duration: 0.22, ease: 'power2.out' }, at);
    tl.to(this.source, { power: 1, duration: 0.6, ease: 'power2.inOut' }, at + 0.22);
    this.nodes.forEach((n, i) => {
      const t = at + 0.05 + i * 0.055;
      tl.to(n, { draw: 1, duration: 0.46, ease: 'power2.inOut' }, t);
      tl.to(n, { appear: 1, duration: 0.55, ease: 'back.out(1.5)' }, t + 0.27);
      tl.set(n, { flash: 1 }, t + 0.4);
      tl.to(n, { float: 1, duration: 1.4, ease: 'sine.inOut' }, t + 0.4);
    });
  }

  intro(index: number): void {
    this.index = index;
    this.offset = index;
    this.tl?.kill();
    this.tl = gsap.timeline();
    this.addEntrance(this.tl, 0.25);
  }

  /** Shortest way round to a category. A request made mid-transition runs right after it. */
  goTo(index: number): void {
    const target = ((index % this.count) + this.count) % this.count;
    if (this.locked) {
      this.queued = target;
      this.tl?.timeScale(1.7);
      return;
    }
    if (target === this.index) {
      this.settle();
      return;
    }
    let delta = target - (((this.offset % this.count) + this.count) % this.count);
    if (delta > this.count / 2) delta -= this.count;
    if (delta < -this.count / 2) delta += this.count;
    this.transition(target, this.offset + delta);
  }

  step(direction: 1 | -1): void {
    this.goTo((this.queued ?? this.index) + direction);
  }

  private locked = false;

  private transition(target: number, offset: number): void {
    this.locked = true;
    this.setHover(null);
    this.tl?.kill();
    const tl = gsap.timeline();
    this.tl = tl;
    this.hooks.onIndex(target);

    // 1: light turns back towards the category
    tl.call(() => void (this.flow = -7), undefined, 0);
    tl.to(this.source, { power: 1.8, duration: 0.3, ease: 'power2.in' }, 0.1);
    // 2: circles are drawn in along their own stream
    this.nodes.forEach((n, i) => {
      const t = 0.06 + i * 0.03;
      tl.to(n, { suck: 1, duration: 0.42, ease: 'power2.in' }, t);
      tl.to(n, { draw: 0, duration: 0.34, ease: 'power2.in' }, t + 0.13);
    });
    // 3: the carousel turns
    tl.to(this, { offset, duration: 0.72, ease: 'power3.inOut' }, 0.16);
    tl.to(this.source, { power: 0, duration: 0.14 }, 0.44);
    // 4-6: new source, new streams, new products
    tl.call(
      () => {
        this.index = target;
        this.hooks.onSwap(target);
        const next = gsap.timeline({
          onComplete: () => void this.placeCarousel(),
        });
        this.addEntrance(next, 0);
        next.call(() => this.release(), undefined, 0.8);
        next.timeScale(tl.timeScale());
        this.tl = next;
      },
      undefined,
      0.62,
    );
  }

  private release(): void {
    this.offset = this.index;
    this.locked = false;
    const q = this.queued;
    this.queued = null;
    if (q !== null && q !== this.index) this.goTo(q);
  }

  /** Follows the finger while dragging the carousel. */
  drag(delta: number): void {
    if (this.locked) return;
    gsap.killTweensOf(this, 'offset');
    this.offset = this.index + Math.max(-0.45, Math.min(0.45, delta));
  }

  settle(): void {
    if (!this.locked) gsap.to(this, { offset: this.index, duration: 0.5, ease: 'power3.out' });
  }

  /* ---------------------------------------------------------------- product interaction */

  setHover(id: string | null): void {
    if (id === this.hoverId || (id && this.locked)) return;
    this.hoverId = id;
    this.nodes.forEach((n) => {
      const on = n.product.id === id;
      gsap.to(n, {
        hover: on ? 1 : 0,
        dim: id && !on ? 1 : 0,
        duration: 0.4,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      setIconRate(n.icon, on ? 2.4 : 1);
      if (on) n.beam = { ...n.beam, t: 0, wait: 0 };
    });
  }

  /** Chosen circle comes towards the viewer, everything else recedes. Returns when the page can open. */
  open(id: string, onMid: () => void): boolean {
    if (this.locked) return false;
    const chosen = this.nodes.find((n) => n.product.id === id);
    if (!chosen) return false;
    this.locked = true;
    this.hoverId = null;
    this.tl?.kill();
    const tl = gsap.timeline();
    this.tl = tl;
    setIconRate(chosen.icon, 4);
    chosen.el.classList.add('is-active');
    this.nodes.forEach((n) => {
      gsap.killTweensOf(n);
      const on = n === chosen;
      Object.assign(n, { appear: 1, draw: 1, float: n.float });
      tl.to(n, { hover: on ? 1 : 0, dim: on ? 0 : 2.4, duration: 0.35, ease: 'power2.out' }, 0);
      if (!on) tl.to(n, { draw: 0, duration: 0.4, ease: 'power2.in' }, 0.05);
    });
    chosen.beam = { t: 0, speed: 2.4, wait: 0 };
    tl.set(chosen, { flash: 1.6 }, 0.32);
    tl.to(chosen, { lift: 1, duration: 0.75, ease: 'power2.in' }, 0.12);
    tl.to(this.frame, { scale: 1.14, duration: 0.85, ease: 'power2.in' }, 0);
    tl.to(this.frame, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 0.58);
    tl.call(onMid, undefined, 0.68);
    tl.call(() => this.stop(), undefined, 0.92);
    return true;
  }

  /** Where the chosen circle is on the 1920x1080 frame, for the portal that opens over it. */
  positionOf(id: string): (Pt & { r: number }) | null {
    const n = this.nodes.find((x) => x.product.id === id);
    return n ? { ...n.pos, r: n.slot.r } : null;
  }

  /** The opening move, reversed. */
  returnFrom(id: string | null): void {
    this.tl?.kill();
    this.locked = true;
    this.start();
    this.flow = 1;
    this.source.power = 1;
    const tl = gsap.timeline();
    this.tl = tl;
    tl.fromTo(
      this.frame,
      { scale: 1.14, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity' },
      0,
    );
    this.nodes.forEach((n, i) => {
      gsap.killTweensOf(n);
      n.el.classList.remove('is-active');
      setIconRate(n.icon, 1);
      const on = n.product.id === id;
      Object.assign(n, { suck: 0, appear: 1, float: 1, hover: 0, flash: 0, draw: on ? 1 : 0, lift: on ? 1 : 0, dim: on ? 0 : 2.4 });
      tl.to(n, { lift: 0, duration: 0.8, ease: 'power3.out' }, 0);
      tl.to(n, { draw: 1, duration: 0.6, ease: 'power2.out' }, 0.1 + i * 0.04);
      tl.to(n, { dim: 0, duration: 0.6, ease: 'power2.out' }, 0.2 + i * 0.05);
    });
    tl.call(
      () => {
        this.locked = false;
        this.release();
      },
      undefined,
      0.75,
    );
  }

  /* ---------------------------------------------------------------- per frame */

  private tick = (_time: number, deltaMs: number): void => {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.time += dt;
    if (this.attract) this.spotlight(dt);
    this.render(dt);
  };

  /** In attract mode one product at a time gets a soft highlight. */
  private spotlight(dt: number): void {
    this.highlightTimer -= dt;
    if (this.highlightTimer > 0 || this.locked || !this.nodes.length) return;
    this.highlightTimer = 5;
    const n = this.nodes[Math.floor(Math.random() * this.nodes.length)];
    n.beam = { ...n.beam, t: 0, wait: 0 };
    setIconRate(n.icon, 2);
    gsap.to(n, {
      hover: 0.75,
      duration: 0.9,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: 1,
      repeatDelay: 1.2,
      onComplete: () => setIconRate(n.icon, 1),
    });
  }

  private render(dt: number): void {
    const t = this.time;
    this.placeCarousel();
    const breath = 1 + Math.sin(t * 1.9) * 0.07;
    const p = Math.max(0, this.source.power);
    this.sourceEl.setAttribute('transform', `translate(${SOURCE.x} ${SOURCE.y}) scale(${(p * breath).toFixed(3)})`);
    this.sourceEl.setAttribute('opacity', Math.min(1, p).toFixed(3));
    for (const n of this.nodes) this.renderNode(n, t, dt);
  }

  private renderNode(n: Node, t: number, dt: number): void {
    const { slot, motion: m, sampler } = n;
    const w = TAU * t;
    const fx = (Math.sin(w / m.px + m.phx) * 0.75 + Math.sin(w / (m.px * 1.73) + m.ph2) * 0.25) * m.ax;
    const fy = (Math.sin(w / m.py + m.phy) * 0.78 + Math.sin(w / (m.py * 1.61) + m.ph2) * 0.22) * m.ay;
    const swell = this.calm ? 0 : SWELL;
    const x = slot.x + (fx + Math.sin(w / 13) * swell) * n.float;
    const y = slot.y + (fy + Math.sin(w / 9.4 + 1) * swell * 0.7) * n.float;
    const breathe = 1 + Math.sin(w / (m.py * 1.3) + m.phx) * (this.calm ? 0.004 : 0.032) * n.float;
    const scale = breathe * (1 + n.hover * 0.08) * Math.max(0, n.appear) * (1 - Math.min(1, n.dim) * 0.02);
    n.pos = { x, y };

    const anchor = { x: SOURCE.x + (x - SOURCE.x) * 0.012, y: SOURCE.y };
    const curves = tentacle(
      anchor,
      { x: slot.via[0] + fx * 0.4, y: slot.via[1] + fy * 0.3 },
      { x, y: y - slot.r * scale },
      Math.sin(w / 7.3 + m.phx) * (this.calm ? 0.1 : 1),
      Math.sin(w / 5.9 + m.phy) * (this.calm ? 0.1 : 1),
    );
    sampler.update(curves);

    /* stream */
    const d = cubicsToPath(curves);
    const draw = Math.max(0, Math.min(1, n.draw));
    const dash = draw >= 0.999 ? 'none' : `${draw.toFixed(4)} 2`;
    const light = 1 - Math.min(1, n.dim) * 0.45 - Math.max(0, n.dim - 1) * 0.3;
    n.group.style.opacity = draw <= 0.002 ? '0' : Math.max(0, light).toFixed(3);
    for (const line of n.lines) {
      line.setAttribute('d', d);
      line.setAttribute('stroke-dasharray', dash);
    }
    n.lines[2].style.strokeOpacity = (0.26 + n.hover * 0.4).toFixed(3);
    n.lines[1].style.strokeOpacity = (0.075 + n.hover * 0.12).toFixed(3);

    /* slow lights */
    for (const pulse of n.pulses) {
      pulse.t += pulse.speed * dt * this.flow;
      if (pulse.t > 1) {
        pulse.t -= 1;
        n.flash = Math.max(n.flash, 0.55);
      } else if (pulse.t < 0) pulse.t = this.flow < 0 ? 0 : pulse.t + 1;
      const q = sampler.at(pulse.t);
      const edge = Math.min(1, pulse.t * 9, (1 - pulse.t) * 14);
      const visible = pulse.t < draw ? edge : 0;
      pulse.dot.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${(0.7 + 0.3 * edge).toFixed(2)})`);
      pulse.dot.setAttribute('opacity', visible.toFixed(2));
    }

    /* fast beam */
    const b = n.beam;
    if (b.t < 0) {
      b.wait -= dt * (this.flow > 0 ? 1 : 0);
      if (b.wait <= 0 && draw > 0.98) b.t = 0;
    } else {
      b.t += (b.speed + n.hover * 0.8) * dt;
      if (b.t >= 1.12) {
        b.t = n.hover > 0.5 ? 0 : -1;
        b.wait = 3 + Math.random() * 5;
        b.speed = 0.5 + Math.random() * 0.35;
      } else if (b.t >= 1 && b.t - (b.speed + 0.8) * dt < 1) n.flash = 1;
    }
    const on = b.t >= 0 && draw > 0.98 && this.flow > 0;
    for (const c of [n.comet, n.cometGlow]) {
      c.style.opacity = on ? '1' : '0';
      if (!on) continue;
      const tail = 0.12;
      const head = Math.min(1, b.t);
      const start = Math.max(0, b.t - tail);
      c.setAttribute('d', d);
      c.setAttribute('stroke-dasharray', `0 ${start.toFixed(4)} ${Math.max(0, head - start).toFixed(4)} 2`);
    }

    /* circle */
    let cx = x;
    let cy = y;
    let s = scale;
    let opacity = Math.min(1, Math.max(0, n.appear) * 1.4) * (1 - Math.min(1, n.dim) * 0.4 - Math.max(0, n.dim - 1) * 0.42);
    let blur = 0;
    if (n.suck > 0) {
      const q = sampler.at(1 - n.suck);
      const k = Math.min(1, n.suck * 2.2);
      cx = q.x;
      cy = q.y + slot.r * scale * (1 - k);
      s = scale * (1 - n.suck * 0.9);
      opacity *= 1 - n.suck * n.suck;
      blur = n.suck * 5;
    }
    if (n.dim > 1) s *= 1 - (n.dim - 1) * 0.1;
    if (n.lift > 0) {
      cx += (960 - cx) * n.lift * 0.35;
      cy += (540 - cy) * n.lift * 0.35;
      s *= 1 + n.lift * 0.9;
    }
    n.el.style.transform = `translate3d(${(cx - slot.r).toFixed(2)}px,${(cy - slot.r).toFixed(2)}px,0) scale(${s.toFixed(4)})`;
    n.el.style.opacity = opacity.toFixed(3);
    n.el.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : '';
    n.flash = Math.max(0, n.flash - dt * 1.6);
    n.ring.style.opacity = Math.min(1, n.flash * n.flash + n.hover * 0.75).toFixed(3);
  }

  /** Six categories on an ellipse seen from slightly above. Next is on the left, as Hebrew reads. */
  private placeCarousel(): void {
    const n = this.count;
    this.items.forEach((item, i) => {
      let d = (((i - this.offset) % n) + n) % n;
      if (d > n / 2) d -= n;
      const a = (d / n) * TAU;
      const depth = (Math.cos(a) + 1) / 2; // 1 at the front
      const focus = Math.max(0, 1 - Math.abs(d));
      const eased = focus * focus * (3 - 2 * focus);
      const x = 960 - Math.sin(a) * 655;
      const y = 236 - eased * 58;
      const s = 0.46 + eased * 0.54;
      const visible = Math.max(0, 1 - Math.max(0, Math.abs(d) - 1) * 2.2);
      item.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`;
      item.el.style.opacity = (visible * (0.62 + eased * 0.38)).toFixed(3);
      item.el.style.zIndex = String(Math.round(depth * 10));
      item.el.style.visibility = visible > 0.01 ? 'inherit' : 'hidden';
      item.el.style.setProperty('--focus', eased.toFixed(3));
    });
  }
}
