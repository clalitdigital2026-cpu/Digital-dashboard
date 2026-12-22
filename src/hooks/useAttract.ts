import { useCallback, useEffect, useRef, useState } from 'react';

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;

let playing = 0;
/** Templates call this around playback; attract mode never starts while something plays. */
export const holdAttract = (): (() => void) => {
  playing++;
  let released = false;
  return () => {
    if (!released) playing--;
    released = true;
  };
};

export function useAttract(seconds: number): [boolean, () => void] {
  const [attract, setAttract] = useState(false);
  const last = useRef(performance.now());
  const pointer = useRef<[number, number] | null>(null);

  const wake = useCallback(() => {
    last.current = performance.now();
    setAttract(false);
  }, []);

  useEffect(() => {
    const onEvent = (e: Event) => {
      if (e instanceof PointerEvent && e.type === 'pointermove') {
        // Some kiosk screens report tiny moves on their own.
        const p = pointer.current;
        if (p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 4) return;
        pointer.current = [e.clientX, e.clientY];
      }
      wake();
    };
    EVENTS.forEach((n) => window.addEventListener(n, onEvent, { passive: true }));
    const timer = window.setInterval(() => {
      if (playing > 0) last.current = performance.now();
      else if (performance.now() - last.current > seconds * 1000) setAttract(true);
    }, 500);
    return () => {
      EVENTS.forEach((n) => window.removeEventListener(n, onEvent));
      window.clearInterval(timer);
    };
  }, [seconds, wake]);

  return [attract, wake];
}
