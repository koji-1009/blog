import { defineConfig } from 'cf/config';

// Assets-only Worker: no entrypoint. The directory is an argument of the deploy command
// (`cf deploy ./dist`), not a setting here.
export default defineConfig({
  worker: {
    name: 'blog',
    compatibilityDate: '2026-09-24',
    assets: {
      notFoundHandling: '404-page',
    },
  },
});
