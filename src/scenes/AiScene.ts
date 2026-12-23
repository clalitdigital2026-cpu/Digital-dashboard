import gsap from 'gsap';
import * as THREE from 'three';
import { hash } from '../animations/curves';
import type { Settings } from '../data/types';
import { Stage3D } from './Stage3D';

export type AiShape = 'brain' | 'sphere' | 'helix' | 'lens' | 'network';

type P3 = [number, number, number];

/** Centre of one node in the layered network. */
const netNode = (layer: number, node: number): P3 => [(layer - 2) * 0.46, (node - 2) * 0.4 + (layer % 2) * 0.12, Math.sin(node * 2 + layer) * 0.35];

/** Point clouds, about 2 units tall. Same renderer, different idea for each product. */
function cloud(shape: AiShape, n: number): P3[] {
  const out: P3[] = [];
  const r = (k: number) => hash(k * 1.37 + 3.1);
  for (let i = 0; i < n; i++) {
    const u = r(i) * 2 - 1;
    const a = r(i + 5000) * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const [x, y, z] = [s * Math.cos(a), u, s * Math.sin(a)];
    if (shape === 'brain') {
      const inner = r(i + 9000) < 0.16 ? 0.4 + r(i + 7000) * 0.5 : 1;
      if (i % 11 === 0) {
        // cerebellum and stem
        const k = r(i + 300);
        if (k < 0.7) out.push([x * 0.42, -0.62 + y * 0.24, -0.62 + z * 0.32]);
        else out.push([x * 0.13, -0.72 - r(i + 80) * 0.42, -0.26 + z * 0.12]);
        continue;
      }
      // folds: ridges that follow the surface
      const fold = 1 + 0.055 * Math.sin(y * 11 + Math.sin(z * 6) * 2.1) + 0.045 * Math.sin(z * 13 + x * 7);
      const side = i % 2 ? 1 : -1;
      const lx = Math.abs(x) * 0.68 * fold * inner;
      out.push([side * (0.045 + lx), (y > 0 ? y * 0.78 : y * 0.52) * fold * inner + 0.06, z * 1.06 * fold * inner]);
    } else if (shape === 'helix') {
      const k = i / n;
      const strand = i % 5;
      const t = k * Math.PI * 5.4;
      const h = k * 2.3 - 1.15;
      if (strand < 2) out.push([Math.cos(t + strand * Math.PI) * 0.62 + (r(i) - 0.5) * 0.06, h, Math.sin(t + strand * Math.PI) * 0.62 + (r(i + 1) - 0.5) * 0.06]);
      else if (strand === 2) {
        const q = Math.round(k * 24) / 24;
        const tt = q * Math.PI * 5.4;
        const m = r(i + 11) * 2 - 1;
        out.push([Math.cos(tt) * 0.62 * m, q * 2.3 - 1.15, Math.sin(tt) * 0.62 * m]);
      } else out.push([x * (1 + r(i + 8)) * 0.8, h, z * (1 + r(i + 9)) * 0.8]);
    } else if (shape === 'lens') {
      const ring = i % 3;
      if (ring === 0) out.push([Math.cos(a) * 0.8 - 0.12, Math.sin(a) * 0.8 + 0.16, (r(i + 4) - 0.5) * 0.16]);
      else if (ring === 1) {
        const q = Math.sqrt(r(i + 12)) * 0.74;
        out.push([Math.cos(a) * q - 0.12, Math.sin(a) * q + 0.16, (1 - q * q * 1.7) * 0.26 * (i % 2 ? 1 : -1)]);
      } else {
        const q = r(i + 21);
        out.push([0.47 + q * 0.6 + (r(i + 1) - 0.5) * 0.13, -0.43 - q * 0.6 + (r(i + 2) - 0.5) * 0.13, (r(i + 3) - 0.5) * 0.14]);
      }
    } else if (shape === 'network') {
      const layer = i % 5;
      const node = Math.floor(r(i + 40) * 5);
      const c = netNode(layer, node);
      out.push([c[0] + x * 0.075, c[1] + y * 0.075, c[2] + z * 0.075]);
    } else {
      const band = i % 4 === 0;
      if (band) out.push([Math.cos(a) * 1.18, Math.sin(a) * 0.32, Math.sin(a) * 1.18]);
      else out.push([x * 0.84, y * 0.84, z * 0.84]);
    }
  }
  return out;
}

/** Pure light on a transparent canvas: colour is added and the canvas stays see-through. */
const GLOW = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;

const COLOR = `
  vec3 tint(float k) {
    vec3 a = vec3(0.0, 0.82, 1.0);
    vec3 b = vec3(0.57, 0.27, 1.0);
    vec3 c = vec3(1.0, 0.2, 0.74);
    return k < 0.5 ? mix(a, b, k * 2.0) : mix(b, c, k * 2.0 - 1.0);
  }`;

export class AiScene {
  private stage: Stage3D;
  private group = new THREE.Group();
  private uniforms = {
    uTime: { value: 0 },
    uForm: { value: 0 },
    uEnergy: { value: 0.25 },
    uSize: { value: 6 },
  };
  private feed: { points: THREE.Points; from: P3[]; to: P3[]; t: Float32Array; speed: Float32Array } | null = null;
  private feedRate = { v: 0.35 };
  private view = { shift: 0, lift: 0 };
  private aim = { x: 0, y: 0 };
  private look = { x: 0, y: 0 };

  constructor(canvas: HTMLCanvasElement, quality: Settings['quality'], shape: AiShape, private calm: boolean) {
    this.stage = new Stage3D(canvas, 30, quality, this.frame, (_, h) => {
      this.uniforms.uSize.value = h / 130;
      this.applyShift();
    });
    this.stage.renderer.toneMapping = THREE.NoToneMapping;
    this.stage.camera.position.set(0, 0.1, 6.4);
    this.stage.scene.add(this.group);

    const points = cloud(shape, quality === 'low' ? 1600 : 3400);
    this.buildPoints(points);
    this.buildLinks(points, shape);
    this.buildFeed(points);
    gsap.to(this.uniforms.uForm, { value: 1, duration: calm ? 0.01 : 2, ease: 'power3.out' });
    this.stage.start();
  }

  private buildPoints(points: P3[]): void {
    const g = new THREE.BufferGeometry();
    const n = points.length;
    const seed = new Float32Array(n);
    const start = new Float32Array(n * 3);
    points.forEach((_, i) => {
      seed[i] = hash(i + 0.5);
      start.set([(hash(i + 1.1) - 0.5) * 9, (hash(i + 2.2) - 0.5) * 6, (hash(i + 3.3) - 0.5) * 6], i * 3);
    });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
    g.setAttribute('start', new THREE.BufferAttribute(start, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      ...GLOW,
      vertexShader: `
        attribute vec3 start; attribute float seed;
        uniform float uTime, uForm, uEnergy, uSize;
        varying float vK; varying float vA;
        void main() {
          float f = clamp(uForm * 1.6 - seed * 0.6, 0.0, 1.0);
          f = f * f * (3.0 - 2.0 * f);
          vec3 p = mix(start, position, f);
          p += normalize(position + 0.001) * sin(uTime * 1.6 + seed * 40.0) * 0.012;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float wave = pow(0.5 + 0.5 * sin(uTime * (1.5 + uEnergy * 3.0) - position.y * 3.0 - position.z * 2.0 + seed * 1.5), 6.0);
          vK = clamp(0.5 + position.x * 0.42 + position.y * 0.3 + (seed - 0.5) * 0.3, 0.0, 1.0);
          vA = (0.5 + 0.45 * seed + wave * (0.35 + uEnergy)) * (0.35 + 0.65 * f);
          vA *= smoothstep(8.6, 5.2, -mv.z);
          gl_PointSize = uSize * (0.75 + seed * 0.9 + wave * 1.1 * (0.5 + uEnergy)) * 6.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying float vK; varying float vA; ${COLOR}
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float core = smoothstep(0.42, 0.0, d);
          float halo = pow(max(0.0, 1.0 - d), 2.0);
          vec3 c = tint(vK);
          gl_FragColor = vec4(c * halo * 0.9 + vec3(1.0) * core * 0.75, 1.0) * vA;
        }`,
    });
    this.group.add(new THREE.Points(g, m));
  }

  private buildLinks(points: P3[], shape: AiShape): void {
    const pos: number[] = [];
    const along: number[] = [];
    const seed: number[] = [];
    if (shape === 'network') {
      for (let l = 0; l < 4; l++)
        for (let a = 0; a < 5; a++)
          for (let b = 0; b < 5; b++) {
            if (Math.abs(a - b) > 2) continue;
            pos.push(...netNode(l, a), ...netNode(l + 1, b));
            along.push(0, 1);
            const s = hash(l * 25 + a * 5 + b);
            seed.push(s, s);
          }
    }
    const reach = shape === 'network' ? 0.1 : 0.21;
    const taken = Math.min(points.length, 2600);
    for (let i = 0; i < taken; i++) {
      let made = 0;
      for (let k = 1; k < 260 && made < 2; k++) {
        const j = (i + k * 7 + 1) % taken;
        const a = points[i];
        const b = points[j];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (d < reach && d > reach * 0.35) {
          pos.push(...a, ...b);
          along.push(0, 1);
          const s = hash(i + k);
          seed.push(s, s);
          made++;
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
    g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      ...GLOW,
      vertexShader: `
        attribute float along; attribute float seed;
        varying float vAlong; varying float vSeed; varying float vK; varying float vDepth;
        void main() {
          vAlong = along; vSeed = seed;
          vK = clamp(0.5 + position.x * 0.42 + position.y * 0.3, 0.0, 1.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = smoothstep(8.6, 5.2, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uTime, uForm, uEnergy;
        varying float vAlong; varying float vSeed; varying float vK; varying float vDepth; ${COLOR}
        void main() {
          float t = fract(uTime * (0.25 + vSeed * 0.35 + uEnergy * 0.7) + vSeed * 9.0) * 3.0 - 1.0;
          float signal = smoothstep(0.35, 0.0, abs(vAlong - t)) * step(0.45 - uEnergy * 0.35, vSeed);
          float show = smoothstep(0.75, 1.0, uForm) * vDepth;
          gl_FragColor = vec4(tint(vK) * 0.34 + vec3(1.0, 0.75, 0.95) * signal * 0.95, 1.0) * show;
        }`,
    });
    this.group.add(new THREE.LineSegments(g, m));
  }

  /** Bits of information that travel from the four sources into the shape. */
  private buildFeed(points: P3[]): void {
    const n = 90;
    const corners: P3[] = [[1.15, 1.3, 0.3], [1.15, -1.3, 0.3], [-1.05, 1.3, 0.3], [-1.05, -1.3, 0.3]];
    const from: P3[] = [];
    const to: P3[] = [];
    const t = new Float32Array(n);
    const speed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const c = corners[i % 4];
      from.push([c[0] + (hash(i) - 0.5) * 0.25, c[1] + (hash(i + 9) - 0.5) * 0.18, c[2]]);
      to.push(points[Math.floor(hash(i + 31) * points.length)]);
      t[i] = hash(i + 77);
      speed[i] = 0.14 + hash(i + 55) * 0.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('fade', new THREE.BufferAttribute(new Float32Array(n), 1));
    const m = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      ...GLOW,
      vertexShader: `
        attribute float fade; uniform float uSize; varying float vF;
        void main() { vF = fade; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = uSize * 1.7 * 6.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        varying float vF;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.3, 0.78) * pow(max(0.0, 1.0 - d), 2.0) + smoothstep(0.35, 0.0, d), 1.0) * vF; }`,
    });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    this.stage.scene.add(p);
    this.feed = { points: p, from, to, t, speed };
  }

  /** idle: breathing. think: sources stream in and signals speed up. answer: one calm bright pulse. */
  mood(mood: 'idle' | 'think' | 'answer'): void {
    const energy = { idle: 0.25, think: 1, answer: 0.45 }[mood];
    const rate = { idle: 0.35, think: 1.9, answer: 0.2 }[mood];
    gsap.to(this.uniforms.uEnergy, { value: energy, duration: 0.8, ease: 'power2.out' });
    gsap.to(this.feedRate, { v: rate, duration: 0.6 });
    if (mood === 'answer' && !this.calm) gsap.fromTo(this.group.scale, { x: 1.09, y: 1.09, z: 1.09 }, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1, 0.5)' });
  }

  /** Horizontal and vertical offset of the shape from the middle of the frame, as a share of it. */
  /** `zoom` makes the whole cloud smaller without moving it into the depth where it fades. */
  setComposition(x: number, y: number, distance: number, zoom = 1): void {
    const { camera } = this.stage;
    gsap.to(camera, { zoom, duration: this.calm ? 0.01 : 1.1, ease: 'power3.inOut', onUpdate: () => camera.updateProjectionMatrix() });
    gsap.to(this.stage.camera.position, { z: distance, duration: this.calm ? 0.01 : 1.1, ease: 'power3.inOut' });
    gsap.to(this.view, { shift: -x, lift: -y, duration: this.calm ? 0.01 : 1.1, ease: 'power3.inOut', onUpdate: () => this.applyShift() });
  }

  private applyShift(): void {
    if (!this.stage) return;
    const { width, height } = this.stage.renderer.domElement;
    this.stage.camera.setViewOffset(width, height, this.view.shift * width, this.view.lift * height, width, height);
  }

  pointer(x: number, y: number): void {
    this.aim = { x, y };
  }

  private frame = (dt: number, t: number): void => {
    const live = this.calm ? 0.08 : 1;
    this.uniforms.uTime.value = t * live;
    this.look.x += (this.aim.x - this.look.x) * Math.min(1, dt * 2.5);
    this.look.y += (this.aim.y - this.look.y) * Math.min(1, dt * 2.5);
    this.group.rotation.y = -0.75 + Math.sin(t * 0.22 * live) * 0.55 + this.look.x * 0.3;
    this.group.rotation.x = 0.1 + this.look.y * 0.12;
    this.group.position.y = Math.sin(t * 0.8 * live) * 0.035;
    const f = this.feed;
    if (!f) return;
    const pos = f.points.geometry.attributes.position as THREE.BufferAttribute;
    const fade = f.points.geometry.attributes.fade as THREE.BufferAttribute;
    for (let i = 0; i < f.t.length; i++) {
      f.t[i] = (f.t[i] + f.speed[i] * dt * this.feedRate.v * live) % 1;
      const k = f.t[i];
      const e = k * k * (3 - 2 * k);
      const a = f.from[i];
      const b = f.to[i];
      const bend = Math.sin(k * Math.PI) * 0.34 * (a[1] > 0 ? 1 : -1);
      pos.setXYZ(i, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + bend, a[2] + (b[2] - a[2]) * e);
      fade.setX(i, Math.min(1, k * 6, (1 - k) * 5) * Math.min(1, this.uniforms.uForm.value));
    }
    pos.needsUpdate = fade.needsUpdate = true;
  };

  dispose(): void {
    gsap.killTweensOf([this.uniforms.uForm, this.uniforms.uEnergy, this.feedRate, this.view, this.group.scale, this.stage.camera, this.stage.camera.position]);
    this.stage.dispose();
  }
}
