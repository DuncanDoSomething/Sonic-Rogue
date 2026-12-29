import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { wiki } from './wiki/plugin.mjs';

// `npm run dev`          -> lokale dev-server met hot reload, en de wiki op /wiki/
// `npm run build`        -> normale build in dist/, met de wiki in dist/wiki/
// `npm run build:single` -> alles (code + sprites) in één HTML-bestand
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [wiki()],
  build: { assetsInlineLimit: mode === 'single' ? 100_000_000 : 4096, chunkSizeWarningLimit: 2000 },
}));
