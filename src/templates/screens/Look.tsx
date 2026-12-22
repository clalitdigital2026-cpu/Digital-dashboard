import { useLayoutEffect, useRef, useState } from 'react';

/** The bot's screen is laid out 375 wide and enlarged to the phone, see clalit-bot.css. */
const SCALE = 1.072;

interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: number;
}

/** One soft highlight over the bot. It glides to the part to look at now, and the rest of the screen dims a little. */
export function Look({ at, room = 6, round = 0 }: { at: string; room?: number; round?: number }) {
  const ring = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);

  useLayoutEffect(() => {
    const root = ring.current?.parentElement?.querySelector<HTMLElement>('.cb');
    const el = at ? root?.querySelector<HTMLElement>(at) : null;
    if (!root || !el) return;
    // Offsets, not client rects: the phone is tilted and keeps moving.
    let x = 0;
    let y = 0;
    for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    const height = (el.offsetHeight + room * 2) * SCALE;
    setSpot({
      left: (x - room) * SCALE,
      top: (y - room) * SCALE,
      width: (el.offsetWidth + room * 2) * SCALE,
      height,
      borderRadius: round || height / 2,
    });
  }, [at, room, round]);

  return <div className={`look${at && spot ? ' is-on' : ''}`} ref={ring} style={spot ?? undefined} aria-hidden="true" />;
}
