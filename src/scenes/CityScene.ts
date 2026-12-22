import gsap from 'gsap';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import clalitLogo from '../assets/clalit-logo.png?inline';
import { hash } from '../animations/curves';
import type { Settings } from '../data/types';
import { Stage3D } from './Stage3D';

export type BuildingStyle = 'clinic' | 'pharmacy' | 'lab';
export interface ScreenPoint {
  x: number;
  y: number;
}
export type Placement = 'near' | 'middle' | 'far';

const PITCH = 30;
const ROAD = 7.4;
const BLOCK = PITCH - ROAD;
const HOME = new THREE.Vector3(30, 0, 30);

interface Slot {
  center: [number, number];
  /** Rotation of the building so that its front faces the street of its route. */
  turn: number;
  route: [number, number][];
  pin: number;
}
const SLOTS: Record<Placement, Slot> = {
  near: { center: [-15, 15], turn: 0, route: [[30, 30], [0, 30], [-15, 30], [-15, 25]], pin: 8.5 },
  middle: { center: [15, -45], turn: 0, route: [[30, 30], [30, 0], [0, 0], [0, -30], [15, -30], [15, -36]], pin: 11.5 },
  far: { center: [-15, -15], turn: 0, route: [[30, 30], [0, 30], [0, 0], [-15, 0], [-15, -5]], pin: 11 },
};

/* ------------------------------------------------------------------ textures */

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 4 floors by 4 bays. One texture for the wall, one for the lit windows. */
function facade(seed: number, wall: string): THREE.MeshStandardMaterial {
  const S = 512;
  const cell = S / 4;
  const windows: { x: number; y: number; w: number; h: number; lit: number; wide: boolean }[] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const h = hash(seed * 31 + r * 7 + c);
      const wide = hash(seed * 17 + c) > 0.6;
      const w = wide ? 82 : 50;
      windows.push({ x: c * cell + (cell - w) / 2, y: r * cell + 34, w, h: 62, lit: h > 0.56 ? 0.55 + hash(h * 99) * 0.45 : 0, wide });
    }
  const map = canvasTexture(S, S, (g) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(${hash(i + seed) > 0.5 ? '255,255,255' : '0,0,0'},.025)`;
      g.fillRect(hash(i * 3) * S, hash(i * 5) * S, 40, 14);
    }
    g.fillStyle = 'rgba(0,0,0,.16)';
    for (let r = 0; r < 4; r++) g.fillRect(0, r * cell, S, 5);
    for (const w of windows) {
      g.fillStyle = '#dfe6f5';
      g.fillRect(w.x - 5, w.y - 5, w.w + 10, w.h + 12);
      g.fillStyle = w.lit ? '#8a6a3c' : '#16233f';
      g.fillRect(w.x, w.y, w.w, w.h);
      g.fillStyle = 'rgba(230,238,255,.8)';
      g.fillRect(w.x + w.w / 2 - 2, w.y, 4, w.h);
    }
  });
  const emissiveMap = canvasTexture(S, S, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, S, S);
    for (const w of windows) {
      if (!w.lit) continue;
      const grad = g.createLinearGradient(0, w.y, 0, w.y + w.h);
      grad.addColorStop(0, `rgba(255,214,140,${w.lit})`);
      grad.addColorStop(1, `rgba(255,160,70,${w.lit * 0.75})`);
      g.fillStyle = grad;
      g.fillRect(w.x, w.y, w.w, w.h);
      g.fillStyle = 'rgba(40,20,0,.65)';
      g.fillRect(w.x + w.w / 2 - 2, w.y, 4, w.h);
      if (hash(w.x + w.y) > 0.5) {
        g.fillStyle = 'rgba(120,60,20,.45)';
        g.fillRect(w.x, w.y, w.w * 0.3, w.h);
      }
    }
  });
  map.wrapS = map.wrapT = emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.9, roughness: 0.85 });
}

/** A box without a bottom whose side texture keeps 3 units per floor. */
function towerSides(w: number, h: number, d: number, seed: number): THREE.BufferGeometry {
  const parts = ([[w, 0, 0, d / 2], [w, Math.PI, 0, -d / 2], [d, Math.PI / 2, w / 2, 0], [d, -Math.PI / 2, -w / 2, 0]] as const).map(
    ([len, turn, x, z], i) => {
      const g = new THREE.PlaneGeometry(len, h);
      const uv = g.attributes.uv;
      const bays = Math.max(1, Math.round(len / 3.2)) / 4;
      const du = Math.floor(hash(seed + i) * 4) / 4;
      const dv = Math.floor(hash(seed + i + 9) * 4) / 4;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * bays + du, (uv.getY(k) * h) / 12 + dv);
      return g.rotateY(turn).translate(x, h / 2, z);
    },
  );
  return mergeGeometries(parts)!;
}

const radial = (inner: string, outer: string) =>
  canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, inner);
    r.addColorStop(0.35, outer.replace('A', '.32'));
    r.addColorStop(1, outer.replace('A', '0'));
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

/* ------------------------------------------------------------------ scene */

export class CityScene {
  private stage: Stage3D;
  private framed = false;
  private mover = { az: Math.PI / 4, el: 0.6, dist: 200, tx: 6, ty: 0, tz: -10, shift: 0, lift: 0 };
  private aim = { x: 0, y: 0 };
  private look = { x: 0, y: 0 };
  private spin = 0;
  private spinTarget = 0;
  private cars: { mesh: THREE.Object3D; axis: 'x' | 'z'; line: number; dir: number; speed: number; at: number }[] = [];
  private rings: THREE.Mesh[] = [];
  private route: { group: THREE.Group; parts: THREE.Mesh[]; curve: THREE.Vector3[]; runner: THREE.Sprite } | null = null;
  private grow = { v: 0 };
  private anchors = new Map<string, THREE.Vector3>();
  private spot: THREE.PointLight;
  private v = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    quality: Settings['quality'],
    places: { id: string; style: BuildingStyle; placement: Placement }[],
    private project: (points: Map<string, ScreenPoint>) => void,
    private calm: boolean,
  ) {
    this.stage = new Stage3D(canvas, 26, quality, this.frame, () => this.applyShift());
    const { scene, renderer } = this.stage;
    renderer.shadowMap.enabled = quality !== 'low';
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMappingExposure = 1.15;
    scene.fog = new THREE.Fog(0x06153c, 230, 350);
    scene.add(new THREE.HemisphereLight(0xa9bbe6, 0x1b2340, 1.35));
    const moon = new THREE.DirectionalLight(0xc7d3f7, 1.75);
    moon.position.set(-46, 78, 34);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 1, far: 230 });
    moon.shadow.bias = -0.0006;
    moon.shadow.normalBias = 0.5;
    scene.add(moon);
    this.spot = new THREE.PointLight(0xff4fc6, 0, 42, 1.4);
    scene.add(this.spot);

    this.buildGround();
    this.buildTown(places);
    this.buildCars();
    this.buildHome();
    this.anchors.set('home', HOME.clone().setY(1));

    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    this.stage.start();
  }

  private buildGround(): void {
    const { scene } = this.stage;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ color: 0x1c2540, roughness: 0.72, metalness: 0.15 }));
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    scene.add(road);

    const walks: THREE.BufferGeometry[] = [];
    const lawns: THREE.BufferGeometry[] = [];
    for (let i = -5; i < 5; i++)
      for (let j = -5; j < 5; j++) {
        const x = (i + 0.5) * PITCH;
        const z = (j + 0.5) * PITCH;
        walks.push(box(BLOCK, 0.32, BLOCK, x, 0, z));
        lawns.push(box(BLOCK - 5, 0.1, BLOCK - 5, x, 0.32, z));
      }
    const walk = new THREE.Mesh(mergeGeometries(walks)!, new THREE.MeshStandardMaterial({ color: 0x59658a, roughness: 0.9 }));
    const lawn = new THREE.Mesh(mergeGeometries(lawns)!, new THREE.MeshStandardMaterial({ color: 0x2c4a37, roughness: 1 }));
    walk.receiveShadow = lawn.receiveShadow = true;
    scene.add(walk, lawn);

    const paint: THREE.BufferGeometry[] = [];
    const flat = (w: number, d: number, x: number, z: number) => paint.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.03, z));
    for (let i = -4; i <= 4; i++)
      for (let j = -5; j < 5; j++) {
        const line = i * PITCH;
        const mid = (j + 0.5) * PITCH;
        for (let k = -2; k <= 2; k++) {
          flat(0.22, 2, line, mid + k * 3.7);
          flat(2, 0.22, mid + k * 3.7, line);
        }
        for (let s = -3; s <= 3; s++) {
          flat(0.55, 2.4, line + s, j * PITCH + ROAD / 2 + 1.7);
          flat(2.4, 0.55, j * PITCH + ROAD / 2 + 1.7, line + s);
        }
      }
    scene.add(new THREE.Mesh(mergeGeometries(paint)!, new THREE.MeshBasicMaterial({ color: 0xa9b8dc, transparent: true, opacity: 0.62 })));
  }

  private buildTown(places: { id: string; style: BuildingStyle; placement: Placement }[]): void {
    const { scene } = this.stage;
    const walls = ['#b9bccb', '#9ca3b8', '#c9c8cf', '#8e97b0'];
    const sides: THREE.BufferGeometry[][] = walls.map(() => []);
    const roofs: THREE.BufferGeometry[] = [];
    const trims: THREE.BufferGeometry[] = [];
    const trees: [number, number, number][] = [];
    const taken = new Set(places.map((p) => SLOTS[p.placement].center.join()));

    const tower = (x: number, z: number, w: number, d: number, floors: number, seed: number) => {
      const h = floors * 3;
      sides[Math.floor(hash(seed * 5) * walls.length)].push(towerSides(w, h, d, seed).translate(x, 0.35, z));
      const top = h + 0.35;
      roofs.push(box(w, 0.25, d, x, top, z));
      trims.push(
        box(w + 0.5, 0.9, 0.45, x, top, z + d / 2),
        box(w + 0.5, 0.9, 0.45, x, top, z - d / 2),
        box(0.45, 0.9, d + 0.5, x + w / 2, top, z),
        box(0.45, 0.9, d + 0.5, x - w / 2, top, z),
      );
      roofs.push(box(w * 0.32, 2.1, d * 0.34, x - w * 0.16, top + 0.2, z - d * 0.12));
      if (hash(seed + 4) > 0.4) trims.push(box(1.3, 1, 1.1, x + w * 0.24, top + 0.2, z + d * 0.2), box(1.1, 0.8, 1.1, x + w * 0.24, top + 0.2, z - d * 0.15));
      // balconies on the two sides the camera sees
      for (let f = 1; f < floors; f++) {
        if (hash(seed * 3 + f) < 0.3) continue;
        const bay = (hash(seed + 21) - 0.5) * (w - 5);
        trims.push(box(3, 0.22, 1.3, x + bay, f * 3 + 0.4, z + d / 2 + 0.6), box(3, 0.95, 0.12, x + bay, f * 3 + 0.5, z + d / 2 + 1.2));
        const bay2 = (hash(seed + 33) - 0.5) * (d - 5);
        trims.push(box(1.3, 0.22, 3, x + w / 2 + 0.6, f * 3 + 0.4, z + bay2), box(0.12, 0.95, 3, x + w / 2 + 1.2, f * 3 + 0.5, z + bay2));
      }
    };

    for (let i = -5; i < 5; i++)
      for (let j = -5; j < 5; j++) {
        const x = (i + 0.5) * PITCH;
        const z = (j + 0.5) * PITCH;
        const seed = (i + 7) * 13 + (j + 9) * 29;
        const h = (k: number) => hash(seed + k * 7.7);
        const edge = BLOCK / 2 - 1.7;
        // street trees
        for (let k = 0; k < 8; k++) {
          const along = -edge + ((k % 4) + 0.5) * ((edge * 2) / 4) + (h(k + 40) - 0.5) * 2;
          if (h(k) > 0.62) continue;
          trees.push(k < 4 ? [x + along, z + edge, 0.62 + h(k + 60) * 0.35] : [x + edge, z + along, 0.62 + h(k + 60) * 0.35]);
        }
        if (taken.has([x, z].join())) {
          [[-8, -8], [8, -8], [-8.5, 6.5], [8.5, 6.5]].forEach(([a, b], k) => trees.push([x + a, z + b, 0.75 + h(k + 70) * 0.35]));
          continue;
        }
        // Low houses near the camera and around the routes, taller ones in the distance.
        const depth = -(x + z) / PITCH;
        const near = depth < -0.5;
        const park = h(1) < 0.13 || (x === 15 && z === 15);
        if (park) {
          for (let k = 0; k < 13; k++) trees.push([x + (h(k + 80) - 0.5) * 16, z + (h(k + 95) - 0.5) * 16, 0.7 + h(k + 110) * 0.55]);
          continue;
        }
        const tall = depth > 4.5 ? 5 + Math.floor(h(3) * 6) : near ? 1 + Math.floor(h(3) * 1.7) : 2 + Math.floor(h(3) * 3);
        if (h(2) > 0.5) {
          tower(x - 0.5, z - 0.5, 14 + h(4) * 2, 11 + h(5) * 4, tall, seed);
        } else {
          tower(x - 5, z - 1, 8.4, 13 + h(5) * 3, tall, seed);
          tower(x + 5, z - 2.5, 8.2, 10 + h(6) * 3, Math.max(2, tall - 1), seed + 3);
        }
      }

    const add = (g: THREE.BufferGeometry[], m: THREE.Material) => {
      if (!g.length) return;
      const mesh = new THREE.Mesh(mergeGeometries(g)!, m);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    };
    sides.forEach((g, i) => add(g, facade(i + 1, walls[i])));
    add(roofs, new THREE.MeshStandardMaterial({ color: 0x596584, roughness: 0.95 }));
    add(trims, new THREE.MeshStandardMaterial({ color: 0x9fabc9, roughness: 0.85 }));

    this.buildTrees(trees);
    this.buildLamps();
    places.forEach((p) => {
      const slot = SLOTS[p.placement];
      const b = this.landmark(p.style);
      b.position.set(slot.center[0], 0.35, slot.center[1]);
      b.rotation.y = slot.turn;
      scene.add(b);
      this.anchors.set(p.id, new THREE.Vector3(slot.center[0], slot.pin, slot.center[1]));
    });
  }

  private buildTrees(list: [number, number, number][]): void {
    const blob = (r: number, x: number, y: number, z: number, seed: number) => {
      const g = mergeVertices(new THREE.IcosahedronGeometry(r, 3).deleteAttribute('uv').deleteAttribute('normal'));
      const p = g.attributes.position;
      const colors = new Float32Array(p.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const k = 1 + (hash(Math.round(p.getX(i) * 90) + Math.round(p.getY(i) * 70) * 3 + Math.round(p.getZ(i) * 50) * 7 + seed) - 0.5) * 0.2;
        const light = 0.5 + 0.5 * (p.getY(i) / r);
        c.setRGB(0.05 + light * 0.15, 0.13 + light * 0.25, 0.07 + light * 0.05).multiplyScalar(0.7 + k * 0.35);
        colors.set([c.r, c.g, c.b], i * 3);
        p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * 0.9 + y, p.getZ(i) * k + z);
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      g.computeVertexNormals();
      return g;
    };
    const crown = mergeGeometries([blob(1.75, 0, 4.2, 0, 1), blob(1.25, 1.1, 3.4, 0.5, 2), blob(1.25, -0.9, 3.5, 0.7, 3), blob(1.15, 0.1, 3.4, -1, 4)])!;
    const crowns = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: 0x16240a, emissiveIntensity: 0.5 }), list.length);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.26, 3, 6).translate(0, 1.5, 0), new THREE.MeshStandardMaterial({ color: 0x4a3a3a }), list.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    list.forEach(([x, z, s], i) => {
      m.compose(new THREE.Vector3(x, 0.35, z), q.setFromAxisAngle(up, hash(i) * 6.28), new THREE.Vector3(s, s * (0.9 + hash(i + 5) * 0.25), s));
      crowns.setMatrixAt(i, m);
      trunks.setMatrixAt(i, m);
      crowns.setColorAt(i, new THREE.Color().setHSL(0.2 + hash(i + 2) * 0.14, 0.4, 0.75 + hash(i + 3) * 0.25));
    });
    crowns.castShadow = true;
    crowns.receiveShadow = true;
    this.stage.scene.add(crowns, trunks);
  }

  private buildLamps(): void {
    const spots: [number, number][] = [];
    for (let i = -3; i <= 3; i++)
      for (let j = -4; j < 3; j++) {
        const o = ROAD / 2 + 0.7;
        spots.push([i * PITCH + o, (j + 0.5) * PITCH + 5], [(j + 0.5) * PITCH - 5, i * PITCH + o]);
      }
    const pole = mergeGeometries([new THREE.CylinderGeometry(0.08, 0.12, 5, 6).translate(0, 2.5, 0), box(1.2, 0.1, 0.1, -0.5, 5, 0)])!;
    const poles = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ color: 0x5b6a92 }), spots.length);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.27, 10, 8).translate(-1, 4.95, 0), new THREE.MeshBasicMaterial({ color: 0xffe2ae, fog: false }), spots.length);
    const glowMap = radial('rgba(255,214,150,.8)', 'rgba(255,170,80,A)');
    const pools = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2).translate(-1, 0.12, 0),
      new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }),
      spots.length,
    );
    const m = new THREE.Matrix4();
    spots.forEach(([x, z], i) => {
      m.makeTranslation(x, 0.3, z);
      poles.setMatrixAt(i, m);
      heads.setMatrixAt(i, m);
      pools.setMatrixAt(i, m);
    });
    this.stage.scene.add(poles, heads, pools);
    const halo = new THREE.SpriteMaterial({ map: glowMap.clone(), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.75 });
    spots.forEach(([x, z]) => {
      const s = new THREE.Sprite(halo);
      s.position.set(x - 1, 5.25, z);
      s.scale.setScalar(3.4);
      this.stage.scene.add(s);
    });
  }

  /** The three service buildings, front towards +z. */
  private landmark(style: BuildingStyle): THREE.Group {
    const g = new THREE.Group();
    const std = (color: number, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...more });
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const size = { clinic: [18, 7.4, 11], pharmacy: [12, 5, 9], lab: [14, 7, 10] }[style] as [number, number, number];
    const [w, h, d] = size;
    const white = std(0xe9eefb, { emissive: 0x5a6a9a, emissiveIntensity: 0.42 });
    mesh(box(w, h, d), white);
    mesh(box(w + 0.7, 0.8, d + 0.7, 0, h), std(0xc4cde4));
    mesh(box(w * 0.36, 1.7, d * 0.4, -w * 0.14, h + 0.6, -d * 0.1), std(0x9aa8cc));

    const glass = canvasTexture(1024, 256, (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#fff0cc');
      grad.addColorStop(1, '#ffb765');
      c.fillStyle = grad;
      c.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 26; i++) {
        c.fillStyle = `rgba(90,50,20,${0.12 + hash(i) * 0.25})`;
        c.fillRect(hash(i + 3) * 1000, 120 + hash(i + 8) * 90, 20 + hash(i + 1) * 60, 140);
      }
      c.fillStyle = '#33405f';
      for (let i = 0; i <= 10; i++) c.fillRect(i * 102 - 4, 0, 8, 256);
      c.fillRect(0, 0, 1024, 10);
      c.fillRect(0, 84, 1024, 6);
    });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, h * 0.42), new THREE.MeshBasicMaterial({ map: glass }));
    front.position.set(0, h * 0.22, d / 2 + 0.06);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.7, h * 0.36), front.material);
    side.rotation.y = Math.PI / 2;
    side.position.set(w / 2 + 0.06, h * 0.22, 0);
    g.add(front, side);

    const sign = (tw: number, th: number, draw: (c: CanvasRenderingContext2D, t: THREE.CanvasTexture) => void) => {
      const el = document.createElement('canvas');
      el.width = tw;
      el.height = th;
      const t = new THREE.CanvasTexture(el);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      draw(el.getContext('2d')!, t);
      return new THREE.MeshBasicMaterial({ map: t, transparent: true });
    };
    const cross = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(x - r * 0.36, y - r, r * 0.72, r * 2);
      c.fillRect(x - r, y - r * 0.36, r * 2, r * 0.72);
    };
    const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, color: string) => {
      c.font = `800 ${px}px "Heebo Variable", Arial`;
      c.fillStyle = color;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      c.fillText(s, x, y);
    };

    if (style === 'clinic') {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.8, w * 0.8 * 0.2),
        sign(1280, 256, (c, t) => {
          cross(c, 190, 128, 92, '#12a05a');
          const img = new Image();
          img.onload = () => {
            c.drawImage(img, 440, 40, 640, 180);
            t.needsUpdate = true;
          };
          img.src = clalitLogo;
        }),
      );
      board.position.set(0, h * 0.72, d / 2 + 0.08);
      g.add(board);
      mesh(box(w * 0.4, 0.35, 2.4, 0, h * 0.45, d / 2 + 1.1), std(0xd8e0f2));
    } else if (style === 'pharmacy') {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.86, w * 0.86 * 0.16),
        sign(1024, 164, (c) => {
          text(c, 'בית מרקחת', 440, 88, 118, '#0c6b45');
          cross(c, 890, 82, 58, '#12a05a');
        }),
      );
      board.position.set(0, h * 0.79, d / 2 + 0.08);
      g.add(board);
      const stripes = canvasTexture(512, 64, (c) => {
        for (let i = 0; i < 16; i++) {
          c.fillStyle = i % 2 ? '#ffffff' : '#d3264f';
          c.fillRect(i * 32, 0, 32, 64);
        }
      });
      const awning = mesh(new THREE.PlaneGeometry(w * 0.94, 2.3), new THREE.MeshStandardMaterial({ map: stripes, emissiveMap: stripes, emissive: 0xffffff, emissiveIntensity: 0.32, side: THREE.DoubleSide }));
      awning.rotation.x = -0.95;
      awning.position.set(0, h * 0.55, d / 2 + 0.95);
    } else {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.74, w * 0.74 * 0.2),
        sign(1024, 205, (c) => {
          text(c, 'מעבדה', 420, 108, 150, '#0b4fa8');
          c.strokeStyle = '#0098c9';
          c.lineWidth = 15;
          c.lineJoin = 'round';
          c.beginPath();
          c.moveTo(812, 24);
          c.lineTo(868, 24);
          c.moveTo(824, 24);
          c.lineTo(824, 84);
          c.lineTo(776, 178);
          c.lineTo(904, 178);
          c.lineTo(856, 84);
          c.lineTo(856, 24);
          c.stroke();
        }),
      );
      board.position.set(0, h * 0.72, d / 2 + 0.08);
      g.add(board);
      [-3, 0, 3].forEach((x) => mesh(new THREE.CylinderGeometry(0.7, 0.7, 2, 14).translate(x, h + 1.7, 1), std(0x8fd9ee, { metalness: 0.4, roughness: 0.3 })));
    }
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 1.5, 11).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: radial('rgba(255,225,170,.9)', 'rgba(255,190,110,A)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    glow.position.set(0, 0.16, d / 2 + 2);
    g.add(glow);
    return g;
  }

  private buildCars(): void {
    const colors = [0xf2f5ff, 0x3f6fd8, 0xd8dced, 0x8a94b8, 0xe04668, 0xf2f5ff, 0x2c3c66];
    const lamp = radial('rgba(255,250,225,1)', 'rgba(255,230,170,A)');
    const lines: ['x' | 'z', number, number][] = [['x', 0, 1], ['x', 0, -1], ['z', 0, 1], ['z', 30, -1], ['x', 30, 1], ['x', -30, -1], ['z', -30, 1]];
    lines.forEach(([axis, line, dir], i) => {
      const g = new THREE.Group();
      const paint = new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.35, metalness: 0.3 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x18233f, roughness: 0.2 });
      const shape = (len: number, tall: number, wide: number, y: number, x: number, m: THREE.Material) => {
        const s = new THREE.Shape();
        const r = 0.28;
        s.moveTo(-len / 2 + r, 0).lineTo(len / 2 - r * 0.6, 0).quadraticCurveTo(len / 2, 0, len / 2, r).lineTo(len / 2 - r * 0.8, tall - r * 0.3);
        s.quadraticCurveTo(len / 2 - r, tall, len / 2 - r * 1.7, tall).lineTo(-len / 2 + r * 1.7, tall).quadraticCurveTo(-len / 2 + r, tall, -len / 2 + r * 0.8, tall - r * 0.3).lineTo(-len / 2, r);
        const geo = new THREE.ExtrudeGeometry(s, { depth: wide, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 });
        g.add(new THREE.Mesh(geo.translate(x, y, -wide / 2), m));
      };
      shape(4.1, 0.85, 1.7, 0.35, 0, paint);
      shape(2.4, 0.72, 1.5, 1.18, -0.2, dark);
      shape(1.7, 0.1, 1.45, 1.86, -0.2, paint);
      const tail = new THREE.Mesh(box(0.06, 0.2, 1.5, -2.08, 0.8), new THREE.MeshBasicMaterial({ color: 0xff3a55 }));
      const head = new THREE.Mesh(box(0.06, 0.2, 1.5, 2.08, 0.72), new THREE.MeshBasicMaterial({ color: 0xfff6dc }));
      const beam = new THREE.Mesh(
        new THREE.PlaneGeometry(7, 4).rotateX(-Math.PI / 2).translate(5.2, 0.08, 0),
        new THREE.MeshBasicMaterial({ map: lamp, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      g.add(tail, head, beam);
      g.rotation.y = axis === 'x' ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      this.cars.push({ mesh: g, axis, line: line + (axis === 'x' ? dir : -dir) * 1.8, dir, speed: 6 + hash(i) * 4, at: (hash(i + 4) - 0.5) * 150 });
      this.stage.scene.add(g);
    });
  }

  private buildHome(): void {
    const mat = (o: number) => new THREE.MeshBasicMaterial({ color: 0x22f5e6, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const torus = new THREE.Mesh(new THREE.TorusGeometry(2, 0.34, 12, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb8fff6, fog: false }));
    torus.position.copy(HOME).setY(0.5);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: radial('rgba(80,255,240,.95)', 'rgba(0,232,255,A)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    glow.position.copy(HOME).setY(0.4);
    this.stage.scene.add(torus, glow);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2), mat(0.8));
      ring.position.copy(HOME).setY(0.42 + i * 0.01);
      this.rings.push(ring);
      this.stage.scene.add(ring);
    }
  }

  /** Straight streets with rounded corners. */
  private pathFor(points: [number, number][]): THREE.Vector3[] {
    const p = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const path = new THREE.CurvePath<THREE.Vector3>();
    let from = p[0];
    for (let i = 1; i < p.length; i++) {
      if (i === p.length - 1) {
        path.add(new THREE.LineCurve3(from, p[i]));
        break;
      }
      const r = Math.min(7.5, p[i].distanceTo(p[i - 1]) * 0.45, p[i].distanceTo(p[i + 1]) * 0.45);
      const a = p[i].clone().add(p[i - 1].clone().sub(p[i]).setLength(r));
      const b = p[i].clone().add(p[i + 1].clone().sub(p[i]).setLength(r));
      path.add(new THREE.LineCurve3(from, a));
      path.add(new THREE.QuadraticBezierCurve3(a, p[i], b));
      from = b;
    }
    return path.getSpacedPoints(260);
  }

  private ribbon(points: THREE.Vector3[], width: number, y: number): THREE.BufferGeometry {
    const n = points.length;
    const pos = new Float32Array(n * 6);
    const uv = new Float32Array(n * 4);
    const index: number[] = [];
    const t = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      t.subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]).normalize();
      const nx = (-t.z * width) / 2;
      const nz = (t.x * width) / 2;
      pos.set([points[i].x + nx, y, points[i].z + nz, points[i].x - nx, y, points[i].z - nz], i * 6);
      uv.set([0, 0.5, 1, 0.5], i * 4);
      if (i < n - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    return g;
  }

  private clearRoute(): void {
    if (!this.route) return;
    this.stage.scene.remove(this.route.group);
    this.route.parts.forEach((m) => {
      m.geometry.dispose();
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      mat.dispose();
    });
    this.route.runner.material.map?.dispose();
    this.route.runner.material.dispose();
    this.route = null;
  }

  /** Draws the way to a place while the camera follows it. */
  select(placement: Placement | null): void {
    gsap.killTweensOf([this.grow, this.spot]);
    gsap.killTweensOf(this.mover, 'tx,tz');
    this.clearRoute();
    this.spinTarget = 0;
    if (!placement) {
      gsap.to(this.mover, { tx: 6, tz: -10, duration: 1.6, ease: 'power2.inOut' });
      this.spot.intensity = 0;
      return;
    }
    const slot = SLOTS[placement];
    const curve = this.pathFor(slot.route);
    const group = new THREE.Group();
    const layer = (width: number, y: number, inner: string, outer: string, opacity: number) => {
      const map = radial(inner, outer);
      const m = new THREE.Mesh(
        this.ribbon(curve, width, y),
        new THREE.MeshBasicMaterial({ map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
      );
      group.add(m);
      return m;
    };
    const solid = (width: number, y: number, color: number) => {
      const m = new THREE.Mesh(this.ribbon(curve, width, y), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false, toneMapped: false }));
      group.add(m);
      return m;
    };
    const parts = [layer(11, 0.4, 'rgba(255,60,190,.85)', 'rgba(255,40,184,A)', 0.8), solid(1.5, 0.44, 0xff36bd), solid(0.5, 0.48, 0xffd9f4)];
    const runner = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial('rgba(255,255,255,1)', 'rgba(255,121,220,A)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    runner.scale.setScalar(5);
    group.add(runner);
    this.route = { group, parts, curve, runner };
    this.stage.scene.add(group);

    const [cx, cz] = slot.center;
    this.spot.position.set(cx + 5, 7, cz + 10);
    this.spot.intensity = 0;
    this.grow.v = 0;
    const quick = this.calm ? 0.01 : 1;
    gsap.to(this.grow, { v: 1, duration: 1.9 * quick, ease: 'power2.inOut', delay: 0.25 * quick });
    gsap.to(this.spot, { intensity: 150, duration: 0.7, delay: 1.8 * quick });
    gsap.to(this.mover, {
      tx: cx * 0.16 + 6,
      tz: cz * 0.16 - 4,
      duration: 2.5 * quick,
      ease: 'power2.inOut',
    });
  }

  /** The scene sits left of centre while text is on the right, and in the middle for the demo. */
  setComposition(split: boolean): void {
    // The first framing is immediate, so the buildings never slide out from under the text.
    const seconds = this.calm || !this.framed ? 0 : 1.2;
    this.framed = true;
    gsap.to(this.mover, { dist: split ? 262 : 190, shift: split ? 0.12 : 0.008, lift: split ? -0.015 : -0.036, duration: seconds, ease: 'power3.inOut', onUpdate: () => this.applyShift() });
    this.applyShift();
  }

  private applyShift(): void {
    if (!this.stage) return;
    const { width, height } = this.stage.renderer.domElement;
    this.stage.camera.setViewOffset(width, height, this.mover.shift * width, this.mover.lift * height, width, height);
  }

  pointer(x: number, y: number): void {
    this.aim = { x, y };
  }

  turn(delta: number): void {
    this.spinTarget = Math.max(-0.5, Math.min(0.5, this.spinTarget + delta));
  }

  private frame = (dt: number, t: number): void => {
    const live = this.calm ? 0 : 1;
    for (const c of this.cars) {
      c.at += c.dir * c.speed * dt * live;
      if (Math.abs(c.at) > 105) c.at = -c.dir * 105;
      c.mesh.position.set(c.axis === 'x' ? c.at : c.line, 0, c.axis === 'x' ? c.line : c.at);
    }
    this.rings.forEach((r, i) => {
      const k = (t * 0.32 * live + i / 3) % 1;
      r.scale.setScalar(2.4 + k * 8);
      (r.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
    });
    if (this.route) {
      const { parts, curve, runner } = this.route;
      const segments = curve.length - 1;
      const n = Math.round(this.grow.v * segments);
      parts.forEach((m) => m.geometry.setDrawRange(0, n * 6));
      const done = this.grow.v >= 1;
      const at = done ? ((t * 0.3) % 1) * segments : n;
      runner.position.copy(curve[Math.min(segments, Math.floor(at))]).setY(1);
      runner.scale.setScalar(done ? 4.4 : 8);
    }

    const m = this.mover;
    this.look.x += (this.aim.x - this.look.x) * Math.min(1, dt * 2.4);
    this.look.y += (this.aim.y - this.look.y) * Math.min(1, dt * 2.4);
    this.spin += (this.spinTarget - this.spin) * Math.min(1, dt * 5);
    const az = m.az + this.spin + this.look.x * 0.045 * live + Math.sin(t * 0.13) * 0.035 * live;
    const el = m.el - this.look.y * 0.02 * live;
    const cam = this.stage.camera;
    cam.position.set(m.tx + Math.sin(az) * Math.cos(el) * m.dist, m.ty + Math.sin(el) * m.dist, m.tz + Math.cos(az) * Math.cos(el) * m.dist);
    cam.lookAt(m.tx, m.ty, m.tz);
    cam.updateMatrixWorld();

    const out = new Map<string, ScreenPoint>();
    this.anchors.forEach((p, id) => {
      this.v.copy(p).project(cam);
      out.set(id, { x: (this.v.x * 0.5 + 0.5) * 1920, y: (-this.v.y * 0.5 + 0.5) * 1080 });
    });
    this.project(out);
  };

  dispose(): void {
    gsap.killTweensOf([this.grow, this.mover, this.spot]);
    this.clearRoute();
    this.stage.dispose();
  }
}
