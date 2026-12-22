import { useEffect, useRef, useState } from 'react';
import { Check, Mic, MicOff, Phone, User, Video } from 'lucide-react';
import { asset } from '../../data';
import { holdAttract } from '../../hooks/useAttract';
import { LineIcon } from '../../icons/line';
import { ProductIcon } from '../../icons/products';
import type { ScreenProps } from './index';
import { Done, Screen } from './parts';

export function Call({ config }: ScreenProps<{ doctor: string; role: string; captions: string[] }>) {
  const [sec, setSec] = useState(0);
  const [mute, setMute] = useState(false);
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!on) return;
    const t = window.setInterval(() => setSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [on]);
  const caption = config.captions[Math.floor(sec / 4) % config.captions.length];
  return (
    <div className={`call${on ? '' : ' is-off'}`}>
      <div className="call-top">
        <b>{config.doctor}</b>
        <small>
          {on ? `${config.role}, 0${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : 'השיחה הסתיימה'}
        </small>
      </div>
      <div className="call-figure">
        <i />
        <i />
        <i />
        <span>
          <ProductIcon name="video-doctor" />
        </span>
      </div>
      <div className="call-self">
        <User size={52} strokeWidth={1.5} />
      </div>
      {on && (
        <p className="call-caption" key={caption}>
          {caption}
        </p>
      )}
      <div className="call-keys">
        <button onClick={() => setMute(!mute)} aria-label="השתקה" className={mute ? 'is-on' : ''}>
          {mute ? <MicOff size={32} /> : <Mic size={32} />}
        </button>
        <button
          className={on ? 'hang' : 'dial'}
          aria-label={on ? 'סיום שיחה' : 'שיחה חדשה'}
          onClick={() => {
            setOn(!on);
            setSec(0);
          }}
        >
          <Phone size={34} />
        </button>
        <button aria-label="מצלמה">
          <Video size={32} />
        </button>
      </div>
    </div>
  );
}

const SAMPLE = 'M30 86C52 20 78 22 66 74S96 92 112 52s28-24 18 18 26 22 44-10 26-18 22 8 22 14 52-10';

export function Consent({ config, interactive }: ScreenProps<{ title: string; points: string[] }>) {
  const [strokes, setStrokes] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const box = useRef<SVGSVGElement>(null);
  const pen = useRef(false);
  /* The device is rotated in 3D, so the browser converts the pointer for us through offsetX/Y. */
  const at = (e: React.PointerEvent) => {
    const { offsetX, offsetY } = e.nativeEvent;
    return `${offsetX.toFixed(0)} ${offsetY.toFixed(0)}`;
  };
  if (done) {
    return (
      <Screen title={config.title} icon={<LineIcon name="pen" size={36} />}>
        <Done
          title="ההסכמה נשמרה"
          text="עותק חתום נמצא בתיק האישי"
          onAgain={() => {
            setDone(false);
            setStrokes([]);
          }}
        />
      </Screen>
    );
  }
  const signed = strokes.length > 0 || !interactive;
  return (
    <Screen title={config.title} icon={<LineIcon name="pen" size={36} />}>
      <ul className="consent">
        {config.points.map((p, i) => (
          <li key={p} style={{ animationDelay: `${300 + i * 350}ms` }}>
            <Check size={24} strokeWidth={3} /> {p}
          </li>
        ))}
      </ul>
      <p className="app-label">חתימה</p>
      <svg
        ref={box}
        className="sign"
        onPointerDown={(e) => {
          e.stopPropagation();
          pen.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = at(e);
          setStrokes((s) => [...s, `M${p}`]);
        }}
        onPointerMove={(e) => {
          if (!pen.current) return;
          const p = at(e);
          setStrokes((s) => [...s.slice(0, -1), `${s[s.length - 1]}L${p}`]);
        }}
        onPointerUp={() => (pen.current = false)}
      >
        {strokes.length === 0 && !interactive && <path className="sample" pathLength={1} d={SAMPLE} />}
        {strokes.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
      {strokes.length === 0 && interactive && <span className="sign-hint">חתמו כאן באצבע</span>}
      <button className="app-cta" disabled={!signed} onClick={() => setDone(true)}>
        אישור וחתימה
      </button>
    </Screen>
  );
}

export function Access({ interactive }: ScreenProps) {
  const [set, setSet] = useState({ big: false, contrast: false, calm: false });
  useEffect(() => {
    if (interactive) return;
    const order = [
      { big: true, contrast: false, calm: false },
      { big: true, contrast: true, calm: false },
      { big: false, contrast: true, calm: false },
      { big: false, contrast: false, calm: false },
    ];
    let i = 0;
    const t = window.setInterval(() => setSet(order[i++ % order.length]), 2400);
    return () => window.clearInterval(t);
  }, [interactive]);
  const row = (key: keyof typeof set, label: string, icon: string) => (
    <button className="switch-row" role="switch" aria-checked={set[key]} onClick={() => setSet({ ...set, [key]: !set[key] })}>
      <LineIcon name={icon} size={32} />
      <b>{label}</b>
      <span className={`switch${set[key] ? ' is-on' : ''}`} />
    </button>
  );
  return (
    <div className={`access${set.big ? ' is-big' : ''}${set.contrast ? ' is-contrast' : ''}${set.calm ? ' is-calm' : ''}`}>
      <Screen title="נגישות" icon={<LineIcon name="accessibility" size={36} />}>
        <div className="access-sample">
          <b>התור הבא שלכם</b>
          <p>יום שני, 10:00, מרפאת הדרים</p>
        </div>
        {row('big', 'טקסט גדול', 'languages')}
        {row('contrast', 'ניגודיות גבוהה', 'contrast')}
        {row('calm', 'גוונים רגועים', 'heart')}
      </Screen>
    </div>
  );
}

/** Real screenshots or a recording: { "screen": "media", "src": "assets/screenshots/x.png" } */
export function CustomMedia({ config, product }: ScreenProps<{ src?: string }>) {
  const src = config.src ?? product.videos[0] ?? product.images[0];
  const release = useRef<(() => void) | null>(null);
  useEffect(() => () => release.current?.(), []);
  if (!src) {
    return (
      <div className="custom-empty">
        <ProductIcon name={product.icon} />
        <p>כאן יוצג צילום מסך של המוצר</p>
      </div>
    );
  }
  return /\.(mp4|webm|mov)$/i.test(src) ? (
    <video
      className="custom-media"
      src={asset(src)}
      autoPlay
      muted
      loop
      playsInline
      onEnded={() => release.current?.()}
      onPlay={() => {
        release.current ??= holdAttract();
        // A looping screen recording must not keep the booth awake for ever.
        window.setTimeout(() => {
          release.current?.();
        }, 60000);
      }}
    />
  ) : (
    <img className="custom-media" src={asset(src)} alt={product.title} draggable={false} />
  );
}
