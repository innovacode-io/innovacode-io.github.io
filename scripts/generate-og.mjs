// Generates public/og.png (1200x630 Open Graph image) from src/assets/logo.svg on the Terminal Noir
// background. Renders an HTML page in Playwright's Chromium (a dev dependency) and screenshots it.
// Usage: npm run og (needs `npx playwright install chromium` once). Commit the PNG (< 200 KB).
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const root = join(import.meta.dirname, '..');
const out = join(root, 'public', 'og.png');

const logo = (await readFile(join(root, 'src', 'assets', 'logo.svg'), 'utf8'))
  .replace(/\s(role|aria-label)="[^"]*"/g, '')
  .replaceAll('currentColor', '#e8edf0')
  .replaceAll('var(--color-accent)', '#19c2c2');

const font = (
  await readFile(
    join(
      root,
      'node_modules',
      '@fontsource',
      'jetbrains-mono',
      'files',
      'jetbrains-mono-latin-400-normal.woff2',
    ),
  )
).toString('base64');

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: 'JetBrains Mono'; src: url(data:font/woff2;base64,${font}) format('woff2'); }
html, body { margin: 0; width: 1200px; height: 630px; }
body {
  background-color: #07090b;
  background-image: linear-gradient(#11181d 1px, transparent 1px),
    linear-gradient(90deg, #11181d 1px, transparent 1px);
  background-size: 64px 64px;
  display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 44px;
  font-family: 'JetBrains Mono', monospace; color: #8a979f;
}
svg { width: 960px; height: auto; }
p { margin: 0; font-size: 30px; letter-spacing: 0.01em; }
p span { color: #19c2c2; }
</style></head>
<body>${logo}<p><span>✓</span> AI engineering · forward deployed · delivery</p></body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  await page.evaluate('document.fonts.ready');
  await page.screenshot({ path: out, type: 'png' });
} finally {
  await browser.close();
}

const { size } = await stat(out);
console.log(`wrote ${out} (${Math.round(size / 1024)} KB)`);
if (size >= 200 * 1024) {
  console.error('og.png must stay under 200 KB');
  process.exitCode = 1;
}
