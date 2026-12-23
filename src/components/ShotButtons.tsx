import { useState } from 'react';
import { setShot, useShot } from '../hooks/shot';
import { LineIcon } from '../icons/line';

interface Shot {
  src: string;
  icon?: string;
  button?: string;
}

/** One button for each picture on the phone, for whoever does not guess that the phone itself can be tapped. */
export function ShotButtons({ shots }: { shots: Shot[] }) {
  const at = useShot();
  const [used, setUsed] = useState(false);
  return (
    <div className={`shot-buttons${used ? '' : ' is-new'}`} data-in>
      <p>לחצו כדי להחליף את המסך</p>
      {shots.map((s, i) => (
        <button
          key={s.src}
          className={i === at ? 'is-on' : ''}
          aria-pressed={i === at}
          onClick={() => {
            setUsed(true);
            setShot(i);
          }}
        >
          <i>
            <LineIcon name={s.icon ?? 'smartphone'} size={42} stroke={2} />
          </i>
          {s.button}
        </button>
      ))}
    </div>
  );
}
