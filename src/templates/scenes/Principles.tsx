import type { ReactNode } from 'react';
import { Keyboard, Volume2 } from 'lucide-react';
import { LineIcon } from '../../icons/line';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Principle {
  icon: string;
  title: string;
  text: string;
  demo: keyof typeof demos;
}

/** One small page, shown the way each principle changes it. */
const demos = {
  perceive: (
    <div className="sc-see">
      <p>התור שלך מחר בשעה 10:00</p>
      <span>
        <Volume2 size={72} strokeWidth={1.7} />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <i key={n} style={{ animationDelay: `${-n * 0.23}s` }} />
        ))}
      </span>
    </div>
  ),
  operate: (
    <div className="sc-keys">
      <div>
        {['קביעת תור', 'תוצאות בדיקה', 'שיחה עם רופא'].map((t) => (
          <b key={t}>{t}</b>
        ))}
        <i />
      </div>
      <span>
        <Keyboard size={64} strokeWidth={1.6} />
        <kbd>Tab</kbd>
      </span>
    </div>
  ),
  understand: (
    <div className="sc-clear">
      <div className="is-bad">
        <b>שגיאה 0x31</b>
      </div>
      <LineIcon name="idea" size={72} stroke={1.6} />
      <div className="is-good">
        <b>חסר מספר טלפון</b>
        <p>אפשר להוסיף אותו כאן</p>
      </div>
    </div>
  ),
  robust: (
    <div className="sc-code">
      <code dir="ltr">
        &lt;button <em>aria-label</em>=&quot;קביעת תור&quot;&gt;
      </code>
      <p>
        <Volume2 size={54} strokeWidth={1.8} />
        ״כפתור, קביעת תור״
      </p>
    </div>
  ),
} satisfies Record<string, ReactNode>;

/** The four principles of accessible content, each one acted out. */
export function Principles({ config }: SceneProps) {
  const list = config.principles as Principle[];
  const [at, pick] = useCycle(list.length, 5);
  const now = list[at];
  return (
    <div className="sc sc-principles">
      <div className="sc-tabs" role="tablist">
        {list.map((p, n) => (
          <button key={p.title} role="tab" aria-selected={n === at} className={n === at ? 'is-on' : ''} onClick={() => pick(n)}>
            <LineIcon name={p.icon} size={40} stroke={1.7} />
            {p.title}
          </button>
        ))}
      </div>
      <div className="sc-page" key={at}>
        <h3>{now.text}</h3>
        {demos[now.demo]}
      </div>
      <p className="sc-note">{String(config.note ?? '')}</p>
    </div>
  );
}
