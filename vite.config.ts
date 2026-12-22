import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const MIME: Record<string, string> = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4' };

const dataUri = (path: string): string => {
  const file = join(import.meta.dirname, 'public', path);
  return existsSync(file) ? `data:${MIME[extname(path)]};base64,${readFileSync(file).toString('base64')}` : path;
};

/** Puts the logo, the screenshots and the film inside the kiosk page, so that one file is really all it takes. */
const inlinePictures = (): Plugin => ({
  name: 'inline-pictures',
  enforce: 'pre',
  transform(code, id) {
    if (!/\/src\/.+\.(json|tsx)$/.test(id)) return;
    return code.replace(/(["'])(assets\/[\w/-]+\.(?:webp|png|jpe?g|mp4))\1/g, (_, quote: string, path: string) => quote + dataUri(path) + quote);
  },
  transformIndexHtml: (html) =>
    html
      .replace(/\s*<link rel="(preload|manifest|apple-touch-icon)"[^>]*>|\s*<link rel="icon"[^>]*192x192[^>]*>/g, '')
      .replace(/\.\/(assets\/icons\/[\w-]+\.png)/g, (_, path: string) => dataUri(path)),
});

// `vite build`               -> dist/   static site, relative paths (works on GitHub Pages)
// `vite build --mode pages`  -> docs/   the same site, committed: GitHub Pages serves this folder from main
// `vite build --mode kiosk`  -> kiosk/  one index.html that opens with a double click, no server
export default defineConfig(({ mode }) => {
  const kiosk = mode === 'kiosk';
  return {
    base: './',
    plugins: [react(), ...(kiosk ? [inlinePictures(), viteSingleFile()] : [])],
    build: {
      outDir: kiosk ? 'kiosk' : mode === 'pages' ? 'docs' : 'dist',
      emptyOutDir: true,
      chunkSizeWarningLimit: 900,
    },
  };
});
