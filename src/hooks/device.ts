/**
 * Phones and tablets keep every layer in memory at three times its size, and iOS closes a page that takes
 * too much. They get a lighter build of the same screens. Exhibition screens, also touch ones, never do.
 * `?lite=1` or `?lite=0` in the address overrides the choice.
 */
const forced = new URLSearchParams(location.search).get('lite');
export const lite: boolean =
  forced !== null
    ? forced === '1'
    : window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 1100 && window.devicePixelRatio >= 2;

/**
 * Lets the browser itself shrink the 1920x1080 page instead of a CSS transform. Layers are then stored at the
 * size they are seen, not at the size they are laid out. If a browser ignores this, useStage scales as usual.
 */
function fitViewport(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (!meta) return;
  let last = 0;
  const fit = () => {
    const wide = window.innerWidth / window.innerHeight;
    const width = wide > 16 / 9 ? Math.round(1080 * wide) : 1920;
    if (Math.abs(width - last) < 24) return;
    last = width;
    meta.content = `width=${width}, minimum-scale=0.1, user-scalable=no`;
  };
  fit();
  window.addEventListener('resize', fit);
}

if (lite) {
  document.documentElement.classList.add('lite');
  fitViewport();
}
