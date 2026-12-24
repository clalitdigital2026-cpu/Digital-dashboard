import { useSyncExternalStore } from 'react';

/**
 * A guided demonstration in the phone, shared by the button that starts it, the light that leads to the phone
 * and the screen that plays it.
 * off: no such screen is open. wait: ready. fly: the light is on its way. run: playing. done: ended, may start again.
 */
export type Demo = 'off' | 'wait' | 'fly' | 'run' | 'done';

let state: Demo = 'off';
/** Which demonstration plays, on a screen that has more than one. */
let kind = '';
const listeners = new Set<() => void>();

export const setDemo = (next: Demo): void => {
  if (next === state) return;
  state = next;
  listeners.forEach((l) => l());
};

export const startDemo = (which = ''): void => {
  if (state === 'fly' && which === kind) return;
  kind = which;
  state = 'fly';
  listeners.forEach((l) => l());
};

/** What the visitor chose on another station, for the demonstration that is about to open. */
let asked = '';
export const askDemo = (value: string): void => void (asked = value);
export const takeAsked = (): string => {
  const value = asked;
  asked = '';
  return value;
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useDemo = (): Demo => useSyncExternalStore(subscribe, () => state);
export const useDemoKind = (): string => useSyncExternalStore(subscribe, () => kind);
