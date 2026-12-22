import { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { asset } from '../data';

export const Logo = ({ small = false }: { small?: boolean }) => (
  <img
    className={`logo${small ? ' logo--small' : ''}`}
    src={asset('assets/logos/digital-logo.webp')}
    width={900}
    height={466}
    alt="דיגיטל"
    draggable={false}
  />
);

export function FullscreenButton() {
  // An iPhone has no full screen for web pages.
  const supported = !!document.documentElement.requestFullscreen;
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggle = () => {
    const change = full ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change?.catch(() => {
      /* blocked by the browser; F11 still works */
    });
  };
  if (!supported) return null;
  return (
    <button className="fullscreen" onClick={toggle} aria-label={full ? 'יציאה ממסך מלא' : 'מסך מלא'}>
      {full ? <Minimize size={36} strokeWidth={2} /> : <Maximize size={36} strokeWidth={2} />}
    </button>
  );
}

/** The DIGITECH27 mark. Holding it for two seconds opens the booth settings on a touch screen. */
export function EventMark({ onHold }: { onHold?: () => void }) {
  const timer = useRef(0);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  return (
    <span
      className="event-mark"
      dir="ltr"
      onPointerDown={() => {
        cancel();
        if (onHold) timer.current = window.setTimeout(onHold, 2000);
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
    >
      DIGITECH27
    </span>
  );
}
