import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { asset } from '../../data';
import { setShot, useShot } from '../../hooks/shot';
import { prefersReducedMotion } from '../../hooks/useMotion';
import type { ScreenProps } from './index';

interface Shot {
  src: string;
  alt: string;
}
interface Config {
  shots?: Shot[];
  /** Goes from picture to picture by itself, on any station. */
  auto?: boolean;
}

/**
 * Real product screenshots inside the phone. A picture taller than the screen scrolls by itself, and a tap moves on.
 * { "screen": "shots", "shots": [{ "src": "assets/screenshots/x.webp", "alt": "..." }] }
 * With "button" (and "icon") on every picture, buttons beside the phone change them too.
 */
export function Shots(props: ScreenProps<Config>) {
  // Another station brings another set, which starts again from its first picture.
  return <Player key={props.config.shots?.[0]?.src} {...props} />;
}

function Player({ config, interactive }: ScreenProps<Config>) {
  const shots = config.shots ?? [];
  const at = Math.min(useShot(), Math.max(0, shots.length - 1));
  const [ready, setReady] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const pan = useRef<gsap.core.Tween | null>(null);
  const many = shots.length > 1;
  const next = () => setShot((at + 1) % shots.length);

  useLayoutEffect(() => setShot(0), []);

  useEffect(() => {
    if (ready !== at) return;
    const el = box.current!;
    el.scrollTop = 0;
    const hidden = el.scrollHeight - el.clientHeight;
    const seconds = hidden > 12 ? Math.max(1.6, hidden / 150) : 0;
    if (seconds && !prefersReducedMotion()) pan.current = gsap.to(el, { scrollTop: hidden, duration: seconds, delay: 1.3, ease: 'power1.inOut' });
    const timer = many && (!interactive || config.auto) ? window.setTimeout(next, (3 + (seconds ? seconds + 1 : 0)) * 1000) : 0;
    return () => {
      pan.current?.kill();
      window.clearTimeout(timer);
    };
    // `next` only depends on `at` and the number of pictures.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, at, many, interactive, config.auto]);

  const shot = shots[at];
  if (!shot) return null;
  return (
    <div className="shots">
      <div className="shots-view" ref={box} key={shot.src} onPointerDown={() => pan.current?.kill()} onWheel={() => pan.current?.kill()} onClick={many ? next : undefined}>
        <img src={asset(shot.src)} alt={shot.alt} draggable={false} onLoad={() => setReady(at)} />
      </div>
      {many && (
        <div className="shots-dots">
          {shots.map((s, i) => (
            <button key={s.src} className={i === at ? 'is-on' : ''} aria-label={s.alt} aria-current={i === at} onClick={() => setShot(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
