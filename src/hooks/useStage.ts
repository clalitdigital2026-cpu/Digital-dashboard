import { useEffect, useLayoutEffect, useState } from 'react';
import { frameHeight, lite, pageSize, watchSize } from './device';

export interface Stage {
  scale: number;
  width: number;
  height: number;
}

const measure = (): Stage => {
  const { w, h } = pageSize();
  const scale = Math.min(w / 1920, h / frameHeight(w, h));
  return { scale, width: w / scale, height: h / scale };
};

/**
 * The interface is laid out on a 1920x1080 frame and scaled as a whole. On other aspect ratios
 * the stage grows past the frame, so corners stay in the corners and there are no black bars.
 */
export function useStage(): Stage {
  const [stage, setStage] = useState(measure);
  useEffect(
    () =>
      watchSize(() =>
        setStage((old) => {
          const now = measure();
          return Math.abs(now.width - old.width) + Math.abs(now.height - old.height) + Math.abs(now.scale - old.scale) * 1000 < 1 ? old : now;
        }),
      ),
    [],
  );
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('phone-wide', lite && stage.width > 2150);
    document.documentElement.classList.toggle('phone-tall', lite && stage.height > stage.width);
  }, [stage]);
  return stage;
}
