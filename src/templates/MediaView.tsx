import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { asset } from '../data';
import type { Product } from '../data/types';
import { holdAttract } from '../hooks/useAttract';
import { LineIcon } from '../icons/line';
import { ProductIcon } from '../icons/products';
import type { TemplateProps } from './index';

interface MediaItem {
  type: 'video' | 'image' | 'reel';
  src?: string;
  poster?: string;
  caption?: string;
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
