import { useEffect, useState } from 'react';

export interface Stage {
  scale: number;
  width: number;
  height: number;
}

const measure = (): Stage => {
  const { innerWidth: w, innerHeight: h } = window;
  const scale = Math.min(w / 1920, h / 1080);
  return { scale, width: w / scale, height: h / scale };
};

/**
 * The interface is laid out on a 1920x1080 frame and scaled as a whole. On other aspect ratios
 * the stage grows past the frame, so corners stay in the corners and there are no black bars.
 */
export function useStage(): Stage {
  const [stage, setStage] = useState(measure);
  useEffect(() => {
    const onResize = () => setStage(measure());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return stage;
}
