import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { asset } from '../data';
import type { Product } from '../data/types';
import { holdAttract } from '../hooks/useAttract';
import { prefersReducedMotion } from '../hooks/useMotion';
import { LineIcon } from '../icons/line';
import { ProductIcon } from '../icons/products';
import type { TemplateProps } from './index';

interface MediaItem {
  type: 'video' | 'image' | 'reel';
  src?: string;
  poster?: string;
  caption?: string;
  /** A tall picture that fills the frame and moves by itself. Lists where to pause, as parts of its height, e.g. [0.4]. */
  scroll?: number[];
}

/** Keeps the booth out of attract mode for as long as something plays. */
function useHold(active: boolean) {
  useEffect(() => (active ? holdAttract() : undefined), [active]);
}

const SCENE_SECONDS = 2.6;

/** A short motion piece built from the product's own texts, until the real video arrives. */
function Reel({ product }: { product: Product }) {
  const scenes = 2 + product.highlights.length;
  const total = scenes * SCENE_SECONDS;
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  useHold(playing);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - time * 1000;
    let raf = 0;
    const loop = () => {
      const t = (performance.now() - start) / 1000;
      if (t >= total) {
        setTime(0);
        setPlaying(false);
        return;
      }
      setTime(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // `time` is only the resume point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total]);

  const scene = Math.floor(time / SCENE_SECONDS);
  const idle = !playing && time === 0;
  const highlight = product.highlights[scene - 1];
  return (
    <button className={`reel${playing ? ' is-playing' : ''}`} onClick={() => setPlaying(!playing)} aria-label={playing ? 'השהיה' : 'הפעלת הסרטון'}>
      <span className="reel-lights">
        <i />
        <i />
        <i />
      </span>
      <span className="reel-scene" key={idle ? 'idle' : scene}>
        {idle || scene === 0 ? (
          <>
            <ProductIcon name={product.icon} />
            {!idle && <strong>{product.title}</strong>}
          </>
        ) : highlight ? (
          <>
            <LineIcon name={highlight.icon} size={190} stroke={1.1} />
            <strong>{highlight.label}</strong>
          </>
        ) : (
          <strong className="reel-end">{product.subtitle}</strong>
        )}
      </span>
      {!playing && (
        <span className="play">
          <Play size={64} fill="currentColor" />
        </span>
      )}
      {playing && (
        <span className="pause">
          <Pause size={34} fill="currentColor" />
        </span>
      )}
      <span className="reel-bar">
        <i style={{ transform: `scaleX(${time / total})` }} />
      </span>
    </button>
  );
}

function Video({ item }: { item: MediaItem }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useHold(playing);
  if (failed) return <p className="media-missing">הסרטון לא נמצא. בדקו את הנתיב {item.src}</p>;
  return (
    <button className="media-video" onClick={() => (playing ? ref.current?.pause() : void ref.current?.play())} aria-label={playing ? 'השהיה' : 'הפעלת הסרטון'}>
      <video
        ref={ref}
        src={asset(item.src!)}
        poster={item.poster && asset(item.poster)}
        playsInline
        preload={item.poster ? 'none' : 'metadata'}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      {!playing && (
        <span className="play">
          <Play size={64} fill="currentColor" />
        </span>
      )}
    </button>
  );
}

const SCROLL_SPEED = 85;
const REST_SECONDS = 4;

/** A tall page that travels slowly from pause to pause. A visitor can drag it, and later it goes on from there. */
function LongShot({ item }: { item: MediaItem }) {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const el = box.current!;
    const picture = img.current!;
    const end = Math.max(0, picture.offsetHeight - el.clientHeight);
    const stops = [...(item.scroll ?? []).map((part) => Math.min(end, part * picture.offsetHeight)), end];
    let at = 0;
    let drag: { y: number; from: number; time: number; speed: number } | null = null;
    let tween: gsap.core.Tween | null = null;
    let timer = 0;

    const show = (y: number) => {
      at = Math.min(end, Math.max(0, y));
      picture.style.transform = `translate3d(0, ${-at}px, 0)`;
      bar.current!.style.top = `${end ? (at / end) * 100 : 0}%`;
    };
    const travel = (to: number, duration: number, ease: string, then?: () => void) => {
      const now = { y: at };
      tween = gsap.to(now, { y: to, duration, ease, onUpdate: () => show(now.y), onComplete: then });
    };
    const play = (wait: number) => {
      window.clearTimeout(timer);
      if (!end || prefersReducedMotion()) return;
      timer = window.setTimeout(() => {
        const next = stops.find((s) => s > at + 6);
        if (next === undefined) travel(0, 2.6, 'power2.inOut', () => play(REST_SECONDS / 2));
        else travel(next, Math.max(1.5, (next - at) / SCROLL_SPEED), 'sine.inOut', () => play(REST_SECONDS));
      }, wait * 1000);
    };
    const stop = () => {
      tween?.kill();
      window.clearTimeout(timer);
    };

    const down = (e: PointerEvent) => {
      if (drag) return;
      stop();
      drag = { y: e.clientY, from: at, time: e.timeStamp, speed: 0 };
      el.setPointerCapture(e.pointerId);
      setHeld(true);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      // The page is scaled to the screen, so a finger covers more of the picture than its own pixels.
      const scale = el.getBoundingClientRect().height / el.offsetHeight || 1;
      const before = at;
      show(drag.from - (e.clientY - drag.y) / scale);
      const dt = e.timeStamp - drag.time;
      if (dt > 0) drag.speed = drag.speed * 0.5 + ((at - before) / dt) * 0.5;
      drag.time = e.timeStamp;
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      const glide = e.timeStamp - drag.time < 80 ? drag.speed * 260 : 0;
      drag = null;
      setHeld(false);
      if (Math.abs(glide) > 20) travel(Math.min(end, Math.max(0, at + glide)), 0.7, 'power3.out', () => play(REST_SECONDS));
      else play(REST_SECONDS);
    };
    const wheel = (e: WheelEvent) => {
      stop();
      show(at + e.deltaY);
      play(REST_SECONDS);
    };
    const key = (e: KeyboardEvent) => {
      const by = { ArrowDown: 160, ArrowUp: -160 }[e.key];
      if (!by) return;
      e.preventDefault();
      stop();
      show(at + by);
      play(REST_SECONDS);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: true });
    el.addEventListener('keydown', key);
    show(0);
    play(REST_SECONDS / 2);
    return () => {
      stop();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('keydown', key);
    };
  }, [ready, item]);

  return (
    <div className={`long-shot${held ? ' is-held' : ''}`} ref={box} tabIndex={0} role="group" aria-label={`${item.caption ?? ''}. אפשר לגרור למעלה ולמטה`}>
      <img ref={img} src={asset(item.src!)} alt={item.caption ?? ''} draggable={false} onLoad={() => setReady(true)} />
      <span className="long-shot-bar">
        <i ref={bar} />
      </span>
    </div>
  );
}

/** Full-width video and pictures. */
export function MediaView({ product, config }: TemplateProps) {
  const real: MediaItem[] = [
    ...product.videos.map((src) => ({ type: 'video' as const, src })),
    ...product.images.map((src) => ({ type: 'image' as const, src })),
  ];
  const items = real.length ? real : ((config.items as MediaItem[]) ?? [{ type: 'reel' }]);
  const [at, setAt] = useState(0);
  const item = items[Math.min(at, items.length - 1)];
  return (
    <div className="media">
      <div className="media-glow" />
      <div className="media-frame" key={at}>
        {item.type === 'video' && item.src ? (
          <Video item={item} />
        ) : item.scroll && item.src ? (
          <LongShot item={item} />
        ) : item.type === 'image' && item.src ? (
          <img className="is-shot" src={asset(item.src)} alt={item.caption ?? product.title} draggable={false} />
        ) : (
          <Reel product={product} />
        )}
      </div>
      <div className="media-under">
        {items.length > 1 && (
          <button className="round-button" onClick={() => setAt((at - 1 + items.length) % items.length)} aria-label="הקודם">
            <ChevronRight size={32} />
          </button>
        )}
        <p>{item.caption}</p>
        {items.length > 1 && (
          <button className="round-button" onClick={() => setAt((at + 1) % items.length)} aria-label="הבא">
            <ChevronLeft size={32} />
          </button>
        )}
      </div>
    </div>
  );
}
