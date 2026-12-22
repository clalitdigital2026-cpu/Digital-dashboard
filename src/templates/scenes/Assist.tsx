import { ChevronLeft, Sparkles } from 'lucide-react';
import { LineIcon } from '../../icons/line';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Skill {
  icon: string;
  title: string;
  /** What goes in, what the AI does with it and what comes out, each with its own caption. */
  fromLabel: string;
  from: string[];
  doing: string;
  toLabel: string;
  to: string[];
}

/** Arrows that run to the left, the way the words travel. */
const Arrows = ({ late = false }: { late?: boolean }) => (
  <span className={`sc-arrows${late ? ' is-late' : ''}`} aria-hidden="true">
    {[0, 1, 2].map((n) => (
      <ChevronLeft key={n} size={58} strokeWidth={2.6} />
    ))}
  </span>
);

/** The agent's desk, read from right to left: rough words, the AI, a finished answer. */
export function Assist({ config }: SceneProps) {
  const skills = config.skills as Skill[];
  const [at, pick] = useCycle(skills.length, 7.5);
  const skill = skills[at];
  return (
    <div className="sc sc-assist">
      <div className="sc-tabs" role="tablist">
        {skills.map((s, n) => (
          <button key={s.title} role="tab" aria-selected={n === at} className={n === at ? 'is-on' : ''} onClick={() => pick(n)}>
            <LineIcon name={s.icon} size={42} stroke={1.6} />
            {s.title}
          </button>
        ))}
      </div>
      <div className="sc-desk" key={at}>
        <div className="sc-from">
          <h3>{skill.fromLabel}</h3>
          {skill.from.map((t, n) => (
            <p key={t} style={{ animationDelay: `${0.2 + n * 0.35}s` }}>
              {t}
            </p>
          ))}
        </div>
        <Arrows />
        <div className="sc-magic">
          <i />
          <i />
          <Sparkles size={76} strokeWidth={1.3} />
          <b>{skill.doing}</b>
        </div>
        <Arrows late />
        <div className="sc-to">
          <h3>{skill.toLabel}</h3>
          {skill.to.map((t, n) => (
            <p key={t} style={{ animationDelay: `${2.7 + n * 0.45}s` }}>
              {t}
            </p>
          ))}
        </div>
      </div>
      <p className="sc-note">{String(config.note ?? '')}</p>
    </div>
  );
}
