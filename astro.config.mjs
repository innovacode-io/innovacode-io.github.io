// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://innovacode-io.github.io',
  output: 'static',
  // Writes sitemap-index.xml and sitemap-0.xml (404 is left out); robots.txt points at the index.
  integrations: [sitemap()],
  // Never inline CSS: style-src 'self' allows no <style> elements (docs/seo-analytics.md).
  build: { inlineStylesheets: 'never' },
  vite: {
    plugins: [tailwindcss()],
    // Never inline processed scripts: the intro boot snippet is the only inline script (CSP hash).
    build: { assetsInlineLimit: 0 },
  },
});
