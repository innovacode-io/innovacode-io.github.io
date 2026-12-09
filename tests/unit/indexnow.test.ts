import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { INDEXNOW_KEY, indexNowBody, sitemapLocs } from '../../src/lib/indexnow';

describe('sitemapLocs', () => {
  it('reads the sitemaps of an index and the pages of a urlset', () => {
    const index =
      '<sitemapindex><sitemap><loc>https://x.io/sitemap-0.xml</loc></sitemap></sitemapindex>';
    const urlset =
      '<urlset><url><loc>https://x.io/</loc><xhtml:link href="https://x.io/pt-br/"/></url><url><loc> https://x.io/pt-br/ </loc></url></urlset>';

    expect(sitemapLocs(index)).toEqual(['https://x.io/sitemap-0.xml']);
    expect(sitemapLocs(urlset)).toEqual(['https://x.io/', 'https://x.io/pt-br/']);
  });

  it('returns nothing for a body that is not a sitemap', () => {
    expect(sitemapLocs('<html>502 Bad Gateway</html>')).toEqual([]);
  });

  it('drops duplicates', () => {
    expect(sitemapLocs('<loc>https://x.io/</loc><loc>https://x.io/</loc>')).toEqual([
      'https://x.io/',
    ]);
  });
});

describe('indexNowBody', () => {
  it('names the host and the key file on the site', () => {
    expect(indexNowBody('https://x.io', 'abc', ['https://x.io/'])).toEqual({
      host: 'x.io',
      key: 'abc',
      keyLocation: 'https://x.io/abc.txt',
      urlList: ['https://x.io/'],
    });
  });
});

describe('IndexNow key', () => {
  it('is served at the site root with the key as its body', () => {
    expect(INDEXNOW_KEY).toMatch(/^[0-9a-f]{32}$/);
    expect(readFileSync(`public/${INDEXNOW_KEY}.txt`, 'utf8')).toBe(INDEXNOW_KEY);
  });
});
