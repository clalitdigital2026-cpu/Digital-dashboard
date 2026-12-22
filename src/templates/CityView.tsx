import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { prefersReducedMotion } from '../hooks/useMotion';
import { LineIcon } from '../icons/line';
import { CityScene, type BuildingStyle, type Placement } from '../scenes/CityScene';
import type { TemplateProps } from './index';

interface Place {
  id: string;
  service: string;
  icon: string;
  style: BuildingStyle;
  name: string;
  distance: number;
  info: string;
}

const PLACEMENTS: Placement[] = ['near', 'middle', 'far'];

/** Template B. A live 3D neighbourhood: choose a service and the way there is drawn. */
export default function CityView({ config, layout, quality }: TemplateProps) {
  const places = useMemo(() => ((config.places as Place[]) ?? []).slice(0, 3), [config.places]);
  /** The closest place gets the closest building. */
  const placementOf = useMemo(() => {
    const order = [...places].sort((a, b) => a.distance - b.distance);
    return new Map(order.map((p, i) => [p.id, PLACEMENTS[i]]));
  }, [places]);

  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CityScene | null>(null);
  const pins = useRef(new Map<string, HTMLElement>());
  const [picked, setPicked] = useState(places[0]?.id ?? '');
  const [touched, setTouched] = useState(false);
  const [failed, setFailed] = useState(false);
  const drag = useRef<number | null>(null);
  const split = layout === 'split';
  const splitNow = useRef(split);
  splitNow.current = split;

  useEffect(() => {
    let s: CityScene;
    try {
      s = new CityScene(
        canvas.current!,
        quality,
        places.map((p) => ({ id: p.id, style: p.style, placement: placementOf.get(p.id)! })),
        (points) =>
          points.forEach((p, id) => {
            const el = pins.current.get(id);
            if (!el) return;
            el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
            // Next to the text there is no room on the right of a pin.
            el.classList.toggle('is-flipped', splitNow.current && p.x > 640);
          }),
        prefersReducedMotion(),
      );
    } catch {
      setFailed(true); // no WebGL on this machine
      return;
    }
    scene.current = s;
    const onMove = (e: PointerEvent) => {
      s.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      if (drag.current !== null) {
        s.turn((drag.current - e.clientX) * 0.0022);
        drag.current = e.clientX;
      }
    };
    const onUp = () => (drag.current = null);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      s.dispose();
      scene.current = null;
    };
  }, [places, placementOf, quality]);

  useEffect(() => scene.current?.setComposition(split), [split]);
  useEffect(() => scene.current?.select(placementOf.get(picked) ?? null), [picked, placementOf]);

  /* the overview tours the places until someone chooses */
  useEffect(() => {
    if (touched || !split) return;
    const t = window.setInterval(() => {
      setPicked((id) => places[(places.findIndex((p) => p.id === id) + 1) % places.length].id);
    }, 7000);
    return () => window.clearInterval(t);
  }, [touched, split, places]);

  const pick = (id: string) => {
    setTouched(true);
    setPicked(id);
  };
  const bind = (id: string) => (el: HTMLElement | null) => {
    if (el) pins.current.set(id, el);
    else pins.current.delete(id);
  };

  return (
    <div className={`city${split ? ' is-split' : ''}`}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          drag.current = e.clientX;
        }}
      />
      {failed && <p className="city-failed">הדפדפן הזה אינו תומך בתצוגה תלת־ממדית. פתחו את המערכת בכרום מעודכן.</p>}
      {!failed && (
        <div className="pins">
          <div className="pin pin--home" ref={bind('home')}>
            <span>המיקום שלי</span>
          </div>
          {places.map((p) => (
            <div key={p.id} className={`pin${p.id === picked ? ' is-on' : ''}`} ref={bind(p.id)}>
              <button onClick={() => pick(p.id)} aria-label={p.name}>
                <svg viewBox="0 0 100 130" aria-hidden="true">
                  <path d="M50 126C22 92 6 72 6 49a44 44 0 0 1 88 0c0 23-16 43-44 77Z" />
                </svg>
                <LineIcon name={p.icon} size={44} />
              </button>
              {p.id === picked && (
                <div className="callout">
                  <b>{p.name}</b>
                  <span>
                    <MapPin size={24} fill="#ff79dc" stroke="#2a0b46" /> {p.distance} מ׳, {p.info}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {!split && (
        <div className="services">
          {places.map((p) => (
            <button key={p.id} className={p.id === picked ? 'is-on' : ''} onClick={() => pick(p.id)}>
              <LineIcon name={p.icon} size={46} />
              {p.service}
            </button>
          ))}
          <small>המקומות והמרחקים להמחשה</small>
        </div>
      )}
    </div>
  );
}
