import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { lite } from '../hooks/device';
import { prefersReducedMotion } from '../hooks/useMotion';
import { PhoneScreen } from './screens';
import type { TemplateProps } from './index';

/** A phone in the visitor's hand shows a flat device: each slice of the 3D one is a full layer in memory. */
const LAYERS = lite ? 0 : 14;

/** Template A. A CSS 3D device: Hebrew stays sharp and the screen inside is real, tappable UI. */
export function PhoneView({ product, section, config }: TemplateProps) {
  const device = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lite || prefersReducedMotion()) return;
    const el = device.current!;
    const aim = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let t = 0;
    const onMove = (e: PointerEvent) => {
      aim.x = (e.clientX / window.innerWidth) * 2 - 1;
      aim.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const tick = (_: number, dms: number) => {
      const dt = Math.min(0.05, dms / 1000);
      t += dt;
      now.x += (aim.x - now.x) * Math.min(1, dt * 3.2);
      now.y += (aim.y - now.y) * Math.min(1, dt * 3.2);
      const rx = 5 - now.y * 4 + Math.sin(t * 0.7) * 1;
      const ry = 21 + now.x * 7 + Math.sin(t * 0.53 + 1) * 1.8;
      const y = Math.sin(t * 0.9) * 9;
      el.style.transform = `translate3d(${(now.x * 10).toFixed(2)}px, ${y.toFixed(2)}px, 0) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateZ(-4.5deg)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="phone-stage">
      <div className="phone-floor" />
      <div className="phone-back-light" />
      <div className="phone" ref={device}>
        {Array.from({ length: LAYERS }, (_, i) => (
          <i key={i} className="phone-slab" style={{ transform: `translateZ(${-i * 3}px)` }} />
        ))}
        {!lite && (
          <>
            <span className="phone-key" style={{ top: 178, height: 46 }} />
            <span className="phone-key" style={{ top: 254, height: 82 }} />
            <span className="phone-key" style={{ top: 352, height: 82 }} />
          </>
        )}
        <div className="phone-face">
          <div className="phone-screen">
            <PhoneScreen config={config} product={product} interactive={section.id !== 'overview'} />
          </div>
          <span className="phone-island" />
          <span className="phone-gloss" />
        </div>
      </div>
    </div>
  );
}
