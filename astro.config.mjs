// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://innovacode-io.github.io',
  output: 'static',
  // English at /, Brazilian Portuguese at /pt-br/ (docs/i18n.md). Mirrors src/i18n/ui.ts.
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'pt-br'],
    routing: { prefixDefaultLocale: false },
  },
  // Writes sitemap-index.xml and sitemap-0.xml (404 is left out); robots.txt points at the index.
  // i18n adds xhtml:link hreflang alternates between / and /pt-br/.
  integrations: [
    sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en', 'pt-br': 'pt-BR' } } }),
  ],
  // Never inline CSS: style-src 'self' allows no <style> elements (docs/seo-analytics.md).
  build: { inlineStylesheets: 'never' },
  vite: {
    plugins: [tailwindcss()],
    // Never inline processed scripts: the intro boot snippet is the only inline script (CSP hash).
    build: { assetsInlineLimit: 0 },
  },
});
