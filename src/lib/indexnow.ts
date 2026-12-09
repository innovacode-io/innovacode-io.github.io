/**
 * IndexNow ping after a deploy (docs/seo-analytics.md, scripts/indexnow.mjs). No imports, so the
 * Node script loads this file directly. The site has two pages, so every URL in the sitemap is sent.
 */

/** Public by design: served as public/<key>.txt so the engines can check pings come from us. */
export const INDEXNOW_KEY = '4638d8bcf652a97fb507d2a7c60001d0';

/** Every `<loc>` in a sitemap index or urlset, in order, without duplicates. */
export function sitemapLocs(xml: string): string[] {
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => (loc ?? '').trim());
  return [...new Set(locs.filter(Boolean))];
}

/** Body of POST https://api.indexnow.org/indexnow. */
export function indexNowBody(siteUrl: string, key: string, urls: string[]) {
  return {
    host: new URL(siteUrl).host,
    key,
    keyLocation: new URL(`/${key}.txt`, siteUrl).href,
    urlList: urls,
  };
}
