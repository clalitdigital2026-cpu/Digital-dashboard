import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Octopus } from '../animations/octopus';
import { hash } from '../animations/curves';
import { categories, layoutFor, productsOf } from '../data';
import type { Slot } from '../data/types';
import { lite } from '../hooks/device';
import { prefersReducedMotion } from '../hooks/useMotion';
import { CategoryIcon } from '../icons/categories';
import { ProductIcon } from '../icons/products';
import { EventMark, FullscreenButton, Logo } from './Brand';

export interface GalleryHandle {
  open: (id: string, onMid: () => void) => boolean;
  returnFrom: (id: string | null) => void;
  positionOf: (id: string) => { x: number; y: number; r: number } | null;
  step: (direction: 1 | -1) => void;
}

interface Props {
  initialIndex: number;
  hidden: boolean;
  /** How far the circles move apart sideways, 1 on the 16:9 frame. */
  spread: number;
  attract: boolean;
  onIndex: (index: number) => void;
  onOpen: (id: string) => void;
  onSettings: () => void;
}

const spreadSlots = (slots: Slot[], k: number): Slot[] =>
  k === 1 ? slots : slots.map((s) => ({ x: 960 + (s.x - 960) * k, y: s.y, r: Math.round(s.r * 1.14), via: [960 + (s.via[0] - 960) * k, s.via[1]] }));

export const Gallery = forwardRef<GalleryHandle, Props>(function Gallery(
  { initialIndex, hidden, spread, attract, onIndex, onOpen, onSettings },
  ref,
) {
  const frame = useRef<HTMLDivElement>(null);
  const streams = useRef<SVGSVGElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const bubbles = useRef(new Map<string, HTMLElement>());
  const engine = useRef<Octopus | null>(null);
  const [active, setActive] = useState(initialIndex);
  const [shown, setShown] = useState(initialIndex);
  const drag = useRef<{ x: number; y: number; on: boolean; swallow: boolean } | null>(null);
  const callbacks = useRef({ onIndex, onOpen });
  callbacks.current = { onIndex, onOpen };

  const shownCategory = categories[shown];
  const products = productsOf(shownCategory.id);
  const slots = spreadSlots(layoutFor(shownCategory), spread);

  const mount = (index: number) => {
    const c = categories[index];
    engine.current?.mount(productsOf(c.id), spreadSlots(layoutFor(c), spread), bubbles.current);
  };

  useLayoutEffect(() => {
    const e = new Octopus(
      frame.current!,
      streams.current!,
      categories.length,
      {
        onIndex: (i) => {
          setActive(i);
          callbacks.current.onIndex(i);
        },
        onSwap: (i) => {
          flushSync(() => setShown(i));
          mount(i);
        },
      },
      prefersReducedMotion(),
    );
    engine.current = e;
    e.setCarousel(items.current.filter((el) => el !== null).map((el) => ({ el, icon: el.querySelector('.icon')! })));
    mount(initialIndex);
    e.intro(initialIndex);
    if (!hidden) e.start();
    return () => e.destroy();
    // The engine lives as long as the page; later changes go through its methods.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (engine.current) engine.current.attract = attract;
  }, [attract]);

  useImperativeHandle(ref, () => ({
    open: (id, onMid) => engine.current?.open(id, onMid) ?? false,
    returnFrom: (id) => engine.current?.returnFrom(id),
    positionOf: (id) => engine.current?.positionOf(id) ?? null,
    step: (direction) => engine.current?.step(direction),
  }));

  /* horizontal drag or swipe anywhere on the screen */
  const scaleX = () => frame.current!.getBoundingClientRect().width / 1920;
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, on: false, swallow: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !(e.buttons & 1)) return;
    const dx = (e.clientX - d.x) / scaleX();
    const dy = (e.clientY - d.y) / scaleX();
    if (!d.on && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) {
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      engine.current?.setHover(null);
    }
    if (d.on) engine.current?.drag(dx / 900);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d?.on) {
      drag.current = null;
      return;
    }
    d.swallow = true;
    const dx = (e.clientX - d.x) / scaleX();
    if (Math.abs(dx) > 90) engine.current?.step(dx > 0 ? 1 : -1);
    else engine.current?.settle();
    // The click that follows a drag must not open a product.
    window.setTimeout(() => (drag.current = null), 0);
  };
  const guard = (action: () => void) => () => {
    if (!drag.current?.swallow) action();
  };

  return (
    <section
      className={`gallery${attract ? ' is-attract' : ''}`}
      style={{ visibility: hidden ? 'hidden' : 'visible', display: hidden && lite ? 'none' : undefined }}
      aria-hidden={hidden}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
        engine.current?.settle();
      }}
    >
      <header className="home-title">
        <EventMark onHold={onSettings} />
        <h1>גלריית הדיגיטל</h1>
      </header>
      <Logo />

      <div className="frame" ref={frame}>
        <svg className="orbit" viewBox="0 0 1920 1080" aria-hidden="true">
          <defs>
            <linearGradient id="orbit-line">
              <stop offset="0" stopColor="#2C7BD8" stopOpacity=".55" />
              <stop offset=".5" stopColor="#2C7BD8" stopOpacity=".12" />
              <stop offset="1" stopColor="#2C7BD8" stopOpacity=".55" />
            </linearGradient>
          </defs>
          <ellipse cx="960" cy="252" rx="845" ry="47" fill="none" stroke="url(#orbit-line)" strokeWidth="1.6" />
        </svg>

        <svg className="streams" viewBox="0 0 1920 1080" ref={streams} aria-hidden="true" />

        <nav className="carousel" aria-label="קטגוריות">
          {categories.map((c, i) => (
            <button
              key={c.id}
              className="category"
              ref={(el) => {
                items.current[i] = el;
              }}
              aria-current={i === active}
              onClick={guard(() => engine.current?.goTo(i))}
            >
              <span className="halo" />
              <span className="category-art">
                <CategoryIcon name={c.icon} delay={i * 1.7} />
              </span>
              <span className="hover-ring">
                <i />
                <i />
              </span>
              <span className="category-name">{c.title}</span>
            </button>
          ))}
        </nav>

        <div className="bubbles" key={shownCategory.id}>
          {products.slice(0, slots.length).map((p, i) => (
            <button
              key={p.id}
              className="bubble"
              style={{ width: slots[i].r * 2, height: slots[i].r * 2, opacity: 0 }}
              ref={(el) => {
                if (el) bubbles.current.set(p.id, el);
                else bubbles.current.delete(p.id);
              }}
              onPointerEnter={(e) => e.pointerType === 'mouse' && engine.current?.setHover(p.id)}
              onPointerLeave={() => engine.current?.setHover(null)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && engine.current?.setHover(p.id)}
              onBlur={() => engine.current?.setHover(null)}
              onClick={guard(() => callbacks.current.onOpen(p.id))}
            >
              <span className="bubble-aura" />
              <span className="bubble-glass" />
              <span className="bubble-flash" />
              <ProductIcon name={p.icon} delay={hash(i + p.id.length) * 6} />
              <span className="bubble-name">{p.title}</span>
            </button>
          ))}
        </div>

        <button className="arrow arrow--prev" aria-label="הקטגוריה הקודמת" onClick={guard(() => engine.current?.step(-1))}>
          <ChevronRight size={30} />
        </button>
        <button className="arrow arrow--next" aria-label="הקטגוריה הבאה" onClick={guard(() => engine.current?.step(1))}>
          <ChevronLeft size={30} />
        </button>
      </div>

      <footer className="home-footer">
        <span className="division">
          חטיבת מערכות מידע ודיגיטל <i /> <b>כללית</b>
        </span>
        <div className="dots">
          {categories.map((c, i) => (
            <button
              key={c.id}
              className={i === active ? 'is-on' : ''}
              aria-label={c.title}
              onClick={guard(() => engine.current?.goTo(i))}
            />
          ))}
        </div>
        <FullscreenButton />
      </footer>
      <p className="attract-line" aria-hidden={!attract}>
        געו במסך כדי לגלות עוד
      </p>
    </section>
  );
});
