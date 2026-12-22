import { useEffect, useState } from 'react';

/** Walks through `count` states by itself until someone picks one, then rests on it for a while. */
export function useCycle(count: number, seconds: number): [number, (i: number) => void] {
  const [state, setState] = useState({ at: 0, picked: false });
  useEffect(() => {
    if (count < 2) return;
    const t = window.setTimeout(() => setState((s) => ({ at: (s.at + 1) % count, picked: false })), seconds * (state.picked ? 2.5 : 1) * 1000);
    return () => window.clearTimeout(t);
  }, [state, count, seconds]);
  return [state.at, (at) => setState({ at, picked: true })];
}
