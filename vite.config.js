import { defineConfig } from 'vite';

// GitHub Pages serves a project site from /<repo>/.
export default defineConfig({
  base: '/tap-to-unwrap/',
  // Pictures stay as separate files, so a visit only downloads the ones it shows.
  build: { assetsInlineLimit: 0 },
});
