// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/config.ts';

export default defineConfig({
  site: SITE_URL,
  base: '/',
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      // The 404 page is not content.
      filter: (page) => !/\/404\/?$/.test(new URL(page).pathname),
    }),
  ],
  build: {
    // All CSS is small (~10 KB): inline it, so nothing blocks the first render.
    inlineStylesheets: 'always',
  },
});
