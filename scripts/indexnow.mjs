// Pings IndexNow (Bing and the other IndexNow engines) with every page of the site after the
// deploy job publishes (docs/seo-analytics.md). Reads the live sitemap index, so it must run after
// the deploy. Usage: node scripts/indexnow.mjs [--dry-run]. A failed ping only warns: the pages are
// already live and crawlers still find them through the sitemap.
import { INDEXNOW_KEY, indexNowBody, sitemapLocs } from '../src/lib/indexnow.ts';

const SITE = 'https://innovacode.io';
const dryRun = process.argv.includes('--dry-run');
const warn = (message) => console.log(`::warning::IndexNow: ${message}`);

async function text(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

try {
  const sitemaps = sitemapLocs(await text(`${SITE}/sitemap-index.xml`));
  const urls = [];
  for (const sitemap of sitemaps) urls.push(...sitemapLocs(await text(sitemap)));
  if (urls.length === 0) throw new Error('the sitemap lists no URL');
  const body = indexNowBody(SITE, INDEXNOW_KEY, [...new Set(urls)]);
  if (dryRun) {
    console.log(JSON.stringify(body, null, 2));
    process.exit(0);
  }
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  // 200 and 202 both mean accepted; 202 while the key is still being checked.
  if (response.status === 200 || response.status === 202) {
    console.log(`IndexNow accepted ${body.urlList.length} URL(s) (HTTP ${response.status})`);
  } else {
    warn(`HTTP ${response.status} ${await response.text()}`);
  }
} catch (error) {
  // A timeout is an unknown outcome, not a rejection: the next deploy pings again.
  warn(error instanceof Error ? error.message : String(error));
}
