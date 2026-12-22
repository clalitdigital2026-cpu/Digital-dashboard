import { useEffect, useRef, useState } from 'react';
import { CalendarCheck, CheckCheck, FileText, MapPin, RotateCcw } from 'lucide-react';
import type { ScreenProps } from './index';
import { AppBar } from './parts';

interface Step {
  from: 'bot' | 'user';
  text?: string;
  kind?: 'text' | 'doc' | 'card' | 'map';
  options?: string[];
}
interface Line {
  from: 'bot' | 'user';
  text: string;
  kind: NonNullable<Step['kind']>;
}
type Config = { theme?: 'whatsapp' | 'clalit'; name?: string; script?: Step[] };

const KIND_ICON = { doc: FileText, card: CalendarCheck, map: MapPin };

export function Chat({ config, interactive }: ScreenProps<Config>) {
  const script = config.script ?? [];
  const [step, setStep] = useState(0);
  const [lines, setLines] = useState<Line[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const now = script[step];
  const waiting = now?.from === 'user';
  const wa = config.theme === 'whatsapp';

  const say = (text: string) => {
    setLines((l) => [...l, { from: 'user', text, kind: 'text' }]);
    setStep((s) => s + 1);
  };

  useEffect(() => {
    if (!now) return;
    if (now.from === 'bot') {
      const t = window.setTimeout(
        () => {
          setLines((l) => [...l, { from: 'bot', text: now.text ?? '', kind: now.kind ?? 'text' }]);
          setStep((s) => s + 1);
        },
        step === 0 ? 700 : 1250,
      );
      return () => window.clearTimeout(t);
    }
    if (interactive) return;
    // On the overview the conversation continues by itself if nobody answers.
    const t = window.setTimeout(() => say(now.options?.[0] ?? ''), 2600);
    return () => window.clearTimeout(t);
  }, [step, now, interactive]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [lines, waiting]);

  return (
    <div className={`chat${wa ? ' is-wa' : ''}`}>
      {!wa && <AppBar />}
      <div className="chat-head">
        <span>{(config.name ?? 'כ').slice(0, 1)}</span>
        <div>
          <b>{config.name}</b>
          <small>{now?.from === 'bot' ? 'כותבים עכשיו' : 'זמינים עכשיו'}</small>
        </div>
      </div>
      <div className="chat-list" ref={list}>
        {lines.map((l, i) => {
          const Icon = l.kind === 'text' ? null : KIND_ICON[l.kind];
          return (
            <div key={i} className={`msg msg--${l.from}${Icon ? ` msg--${l.kind}` : ''}`}>
              {l.kind === 'map' && <i className="msg-map" />}
              {Icon && <Icon size={28} />}
              <span>{l.text}</span>
              {l.from === 'user' && <CheckCheck className="ticks" size={20} />}
            </div>
          );
        })}
        {now?.from === 'bot' && (
          <div className="msg msg--bot msg--typing">
            <i />
            <i />
            <i />
          </div>
        )}
      </div>
      <div className="chat-replies">
        {waiting &&
          now.options?.map((o) => (
            <button key={o} onClick={() => say(o)}>
              {o}
            </button>
          ))}
        {!now && (
          <button
            className="is-quiet"
            onClick={() => {
              setLines([]);
              setStep(0);
            }}
          >
            <RotateCcw size={20} /> שיחה חדשה
          </button>
        )}
      </div>
    </div>
  );
}
