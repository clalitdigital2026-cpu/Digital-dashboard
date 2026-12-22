import gsap from 'gsap';
import * as THREE from 'three';
import type { Settings } from '../data/types';
import { lite } from '../hooks/device';

/**
 * What every 3D scene needs: a transparent renderer sized to real screen pixels, resolution that
 * steps down when the machine cannot keep up, and full clean-up when the page closes.
 */
export class Stage3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private ratio: number;
  private slow = 0;
  private frames = 0;
  private alive = true;
  private observer: ResizeObserver;
  time = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    fov: number,
    private quality: Settings['quality'],
    private onFrame: (dt: number, time: number) => void,
    private onResize?: (width: number, height: number) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.camera = new THREE.PerspectiveCamera(fov, 16 / 9, 1, 600);
    this.ratio = quality === 'low' ? 0.6 : 1;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(document.documentElement);
    this.resize();
  }

  start(): void {
    gsap.ticker.add(this.tick);
  }

  private resize(): void {
    // getBoundingClientRect includes the stage scale, so this is the size on the actual screen.
    const box = this.canvas.getBoundingClientRect();
    if (!box.width) return;
    let w = box.width * window.devicePixelRatio;
    // A 4K wall does not need 8 million shaded pixels per frame for a soft night scene.
    if (this.quality !== 'high') w = Math.min(w, 2200);
    w = lite ? Math.min(w, 1100) : Math.round(w * this.ratio);
    const h = Math.round((w * this.canvas.offsetHeight) / this.canvas.offsetWidth);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.onResize?.(w, h);
  }

  private tick = (_: number, dms: number): void => {
    if (!this.alive) return;
    const dt = Math.min(0.05, dms / 1000);
    this.time += dt;
    this.onFrame(dt, this.time);
    this.renderer.render(this.scene, this.camera);
    if (this.quality !== 'auto') return;
    this.frames++;
    if (this.frames < 40) return; // shader compilation is not a sign of a slow machine
    this.slow = dms > 21 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 50 && this.ratio > 0.5) {
      this.ratio *= 0.82;
      this.slow = 0;
      this.frames = 0;
      this.resize();
    }
  };

  dispose(): void {
    this.alive = false;
    gsap.ticker.remove(this.tick);
    this.observer.disconnect();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const materials = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      materials.forEach((mat) => {
        Object.values(mat).forEach((v) => v instanceof THREE.Texture && v.dispose());
        mat.dispose();
      });
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (o instanceof THREE.DirectionalLight) o.shadow.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
