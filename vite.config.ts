import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `vite build`               -> dist/   static site, relative paths (works on GitHub Pages)
// `vite build --mode kiosk`  -> kiosk/  one index.html that opens with a double click, no server
export default defineConfig(({ mode }) => {
  const kiosk = mode === 'kiosk';
  return {
    base: './',
    plugins: [react(), ...(kiosk ? [viteSingleFile()] : [])],
    build: {
      outDir: kiosk ? 'kiosk' : 'dist',
      emptyOutDir: true,
      chunkSizeWarningLimit: 900,
    },
  };
});
