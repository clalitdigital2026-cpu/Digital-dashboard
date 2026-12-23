import { useSyncExternalStore } from 'react';

/** Which picture is on the phone, shared by the phone itself and the buttons beside it. */
let at = 0;
const listeners = new Set<() => void>();

export const setShot = (next: number): void => {
  if (next === at) return;
  at = next;
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useShot = (): number => useSyncExternalStore(subscribe, () => at);
