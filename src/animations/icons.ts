/**
 * Icons are layered SVGs whose parts loop in CSS. Changing the playback rate instead of the
 * duration keeps every part where it is, so idle, hover and active flow into each other.
 */
export function setIconRate(icon: HTMLElement | null, rate: number): void {
  icon?.getAnimations({ subtree: true }).forEach((a) => a.updatePlaybackRate(rate));
}
