import { Sparkles } from 'lucide-react';
import { LineIcon } from '../../icons/line';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Skill {
  icon: string;
  title: string;
  /** What the agent starts from and what the AI hands back. */
  from: string[];
  to: string[];
}

/** The agent's desk: rough words on one side, a finished answer on the other. */
export function Assist({ config }: SceneProps) {
  const skills = config.skills as Skill[];
  const [at, pick] = useCycle(skills.length, 6);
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
          {skill.from.map((t, n) => (
            <p key={t} style={{ animationDelay: `${0.2 + n * 0.35}s` }}>
              {t}
            </p>
          ))}
        </div>
        <div className="sc-magic">
          <i />
          <i />
          <Sparkles size={84} strokeWidth={1.3} />
        </div>
        <div className="sc-to">
          {skill.to.map((t, n) => (
            <p key={t} style={{ animationDelay: `${1.7 + n * 0.45}s` }}>
              {t}
            </p>
          ))}
        </div>
      </div>
      <p className="sc-note">{String(config.note ?? '')}</p>
    </div>
  );
}
