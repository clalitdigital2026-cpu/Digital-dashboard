import { asset } from '../../data';
import { LineIcon } from '../../icons/line';
import type { SceneProps } from './index';

interface Chip {
  icon: string;
  label: string;
}

/** A site on a big screen and on a phone, with what it brings together floating around. */
export function Devices({ product, config }: SceneProps) {
  const chips = (config.chips as Chip[]) ?? [];
  return (
    <div className={`sc sc-devices is-${String(config.tone ?? 'clalit')}`}>
      <div className="sc-back-light" />
      <div className="sc-browser">
        <span>
          <i />
          <i />
          <i />
        </span>
        <img src={asset(String(config.desktop))} alt={`${product.title}, במחשב`} draggable={false} />
      </div>
      <div className="sc-mobile">
        <img src={asset(String(config.mobile))} alt={`${product.title}, בטלפון`} draggable={false} />
      </div>
      {config.cards === true && (
        <div className="sc-cards" aria-hidden="true">
          <i>פלטינום</i>
          <i>זהב</i>
        </div>
      )}
      <ul className="sc-chips">
        {chips.map((c) => (
          <li key={c.label}>
            <LineIcon name={c.icon} size={44} stroke={1.6} />
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
