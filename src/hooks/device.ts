/**
 * Phones and tablets keep every layer in memory at three times its size, and iOS closes a page that takes
 * too much. They get a lighter build of the same screens. Exhibition screens, also touch ones, never do.
 * The largest tablet is 1032 wide; a 4K touch screen at 200% reports 1080 and must stay at full quality.
 * `?lite=1` or `?lite=0` in the address overrides the choice.
 */
const forced = new URLSearchParams(location.search).get('lite');
export const lite: boolean =
  forced !== null
    ? forced === '1'
    : window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 1040 && window.devicePixelRatio >= 2;

/** The part of the 1080 frame that is shown. A phone on its side gives up the empty edges for larger content. */
export const frameHeight = (w: number, h: number): number => (lite && w / h > 1.9 ? 1000 : 1080);

/**
 * Calls back whenever the page changes size. On iOS a rotation, a bar that slides away and a new viewport width
 * each arrive through a different event, sometimes before the new size can be read, so all of them are watched.
 */
export function watchSize(callback: () => void): () => void {
  let timers: number[] = [];
  const later = () => {
    timers.forEach(window.clearTimeout);
    callback();
    timers = lite ? [80, 300, 900].map((ms) => window.setTimeout(callback, ms)) : [];
  };
  const observer = new ResizeObserver(callback);
  observer.observe(document.documentElement);
  window.addEventListener('resize', later);
  window.addEventListener('orientationchange', later);
  window.addEventListener('pageshow', later);
  window.visualViewport?.addEventListener('resize', later);
  return () => {
    timers.forEach(window.clearTimeout);
    observer.disconnect();
    window.removeEventListener('resize', later);
    window.removeEventListener('orientationchange', later);
    window.removeEventListener('pageshow', later);
    window.visualViewport?.removeEventListener('resize', later);
  };
}

/** Size of the page itself. innerWidth can still hold the size from before a rotation. */
export const pageSize = (): { w: number; h: number } => {
  const { clientWidth, clientHeight } = document.documentElement;
  return { w: clientWidth || window.innerWidth, h: clientHeight || window.innerHeight };
};

/**
 * Lets the browser itself shrink the 1920x1080 page instead of a CSS transform. Layers are then stored at the
 * size they are seen, not at the size they are laid out. If a browser ignores this, useStage scales as usual.
 */
function fitViewport(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (!meta) return;
  let last = 0;
  watchSize(() => {
    const { w, h } = pageSize();
    const base = frameHeight(w, h);
    const width = Math.round(Math.max(1920, (base * w) / h));
    if (Math.abs(width - last) < 24) return;
    last = width;
    meta.content = `width=${width}, minimum-scale=0.1, user-scalable=no`;
  });
}

if (lite) {
  document.documentElement.classList.add('lite');
  fitViewport();
}
