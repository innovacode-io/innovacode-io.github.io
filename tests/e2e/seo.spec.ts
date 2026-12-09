import { expect, test, type APIRequestContext } from '@playwright/test';
import { OLD_ORIGIN, SITE_ORIGIN } from '../unit/old-origin';

const ORIGIN = SITE_ORIGIN;

async function text(request: APIRequestContext, path: string): Promise<string> {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

test.describe('SEO metadata', () => {
  test('home page has canonical, Open Graph and Twitter tags on the GitHub Pages origin', async ({
    page,
  }) => {
    await page.goto('/');
    const head = page.locator('head');
    await expect(head.locator('link[rel="canonical"]')).toHaveAttribute('href', `${ORIGIN}/`);
    await expect(head.locator('meta[property="og:url"]')).toHaveAttribute('content', `${ORIGIN}/`);
    await expect(head.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
    await expect(head.locator('meta[property="og:site_name"]')).toHaveAttribute(
      'content',
      'InnovaCode',
    );
    await expect(head.locator('meta[property="og:title"]')).toHaveAttribute('content', /\S/);
    await expect(head.locator('meta[property="og:description"]')).toHaveAttribute('content', /\S/);
    await expect(head.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `${ORIGIN}/og.png`,
    );
    await expect(head.locator('meta[property="og:image:width"]')).toHaveAttribute(
      'content',
      '1200',
    );
    await expect(head.locator('meta[property="og:image:height"]')).toHaveAttribute(
      'content',
      '630',
    );
    await expect(head.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /\S/);
    await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
    await expect(
      head.locator('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]'),
    ).toHaveAttribute('content', '#07090b');
    await expect(
      head.locator('meta[name="theme-color"][media="(prefers-color-scheme: light)"]'),
    ).toHaveAttribute('content', '#f6f8f9');
    await expect(head.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    );
    await expect(head.locator('meta[name="author"]')).toHaveAttribute('content', 'InnovaCode');
    await expect(head.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      'href',
      '/apple-touch-icon.png',
    );
    await expect(head.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
      'href',
      '/favicon.svg',
    );
    await expect(head.locator('link[rel="icon"][href="/favicon.ico"]')).toHaveCount(1);
    await expect(head.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    );
  });

  test('the Open Graph image is a 1200x630 PNG served from the site', async ({ request }) => {
    const response = await request.get('/og.png');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
    const body = await response.body();
    expect(body.subarray(1, 4).toString('latin1')).toBe('PNG');
    expect(body.readUInt32BE(16)).toBe(1200);
    expect(body.readUInt32BE(20)).toBe(630);
    expect(body.length).toBeLessThan(200 * 1024);
  });

  test('JSON-LD describes the organisation and website on the new origin', async ({ page }) => {
    await page.goto('/');
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(scripts).toHaveLength(1);
    const data = JSON.parse(scripts[0]) as {
      '@context': string;
      '@graph': {
        '@type': string;
        name: string;
        url: string;
        logo?: { url: string };
        sameAs?: string[];
      }[];
    };
    expect(data['@context']).toBe('https://schema.org');
    const organization = data['@graph'].find((node) => node['@type'] === 'Organization');
    const website = data['@graph'].find((node) => node['@type'] === 'WebSite');
    expect(organization).toMatchObject({
      name: 'InnovaCode',
      url: `${ORIGIN}/`,
      sameAs: ['https://github.com/innovacode-io'],
    });
    expect(organization?.logo?.url).toBe(`${ORIGIN}/icon-512.png`);
    expect(website).toMatchObject({ name: 'InnovaCode', url: `${ORIGIN}/` });
  });

  for (const { path, lang } of [
    { path: '/', lang: 'en' },
    { path: '/pt-br/', lang: 'pt-BR' },
  ]) {
    test(`JSON-LD on ${path} lists the services, contact and page in ${lang}`, async ({ page }) => {
      await page.goto(path);
      const [raw] = await page.locator('script[type="application/ld+json"]').allTextContents();
      const nodes = (JSON.parse(raw) as { '@graph': Record<string, unknown>[] })['@graph'];
      const types = nodes.map((node) => node['@type']);
      expect(types.slice(0, 3)).toEqual(['Organization', 'WebSite', 'WebPage']);
      expect(types.filter((type) => type === 'Service')).toHaveLength(4);
      const organization = nodes[0];
      expect(organization.email).toBe('hello@innovacode.io');
      expect(organization.address).toEqual({ '@type': 'PostalAddress', addressCountry: 'BR' });
      expect(nodes[2]).toMatchObject({ url: `${ORIGIN}${path}`, inLanguage: lang });
      expect(Number.isNaN(Date.parse(String(nodes[2].dateModified)))).toBe(false);
    });
  }

  for (const { path, size } of [
    { path: '/icon-512.png', size: 512 },
    { path: '/apple-touch-icon.png', size: 180 },
  ]) {
    test(`${path} is a ${size}x${size} PNG`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toBe('image/png');
      const body = await response.body();
      expect(body.readUInt32BE(16)).toBe(size);
      expect(body.readUInt32BE(20)).toBe(size);
    });
  }

  test('the 404 page is noindex and has no canonical', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('head link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('head meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
  });
});

test.describe('crawler files', () => {
  test('llms.txt describes the site for agents with absolute links', async ({ request }) => {
    const llms = await text(request, '/llms.txt');
    expect(llms.startsWith('# InnovaCode\n\n> ')).toBe(true);
    expect(llms).toContain('## When to use this site');
    expect(llms).toContain(`(${ORIGIN}/pt-br/)`);
    expect(llms).not.toMatch(OLD_ORIGIN);
  });

  test('security.txt names a contact and a future expiry', async ({ request }) => {
    const body = await text(request, '/.well-known/security.txt');
    expect(body).toContain('Contact: mailto:hello@innovacode.io');
    const expires = new Date(body.match(/^Expires: (.+)$/m)?.[1] ?? '');
    expect(expires.getTime()).toBeGreaterThan(Date.now());
  });

  test('robots.txt allows crawling and points at the sitemap index', async ({ request }) => {
    const robots = await text(request, '/robots.txt');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).toMatch(/^Disallow: \/google07822d7b5554a80a\.html$/m);
    expect(robots).toMatch(new RegExp(`^Sitemap: ${ORIGIN}/sitemap-index\\.xml$`, 'm'));
  });

  test('the sitemap lists both home pages with hreflang alternates and not the 404 page', async ({
    request,
  }) => {
    const index = await text(request, '/sitemap-index.xml');
    const sitemaps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(sitemaps.length).toBeGreaterThan(0);
    const pages: string[] = [];
    const entries: string[] = [];
    for (const sitemap of sitemaps) {
      expect(sitemap.startsWith(`${ORIGIN}/`)).toBe(true);
      const xml = await text(request, new URL(sitemap).pathname);
      pages.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
      entries.push(...[...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]));
    }
    expect(pages.sort()).toEqual([`${ORIGIN}/`, `${ORIGIN}/pt-br/`]);
    expect(pages.filter((url) => url.includes('404'))).toEqual([]);
    for (const entry of entries) {
      expect(entry).toContain(`<xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/"/>`);
      expect(entry).toContain(
        `<xhtml:link rel="alternate" hreflang="pt-BR" href="${ORIGIN}/pt-br/"/>`,
      );
    }
  });

  test('the web app manifest parses', async ({ request }) => {
    const manifest = JSON.parse(await text(request, '/manifest.webmanifest')) as {
      name: string;
      start_url: string;
      background_color: string;
      theme_color: string;
      icons: { src: string; sizes: string; type: string }[];
    };
    expect(manifest.name).toBe('InnovaCode');
    expect(manifest.start_url).toBe('/');
    expect(manifest.background_color).toBe('#07090b');
    expect(manifest.theme_color).toBe('#07090b');
    expect(manifest.icons).toContainEqual({
      src: '/favicon.svg',
      sizes: 'any',
      type: 'image/svg+xml',
    });
    expect(manifest.icons).toContainEqual({
      src: '/icon-512.png',
      sizes: '512x512',
      type: 'image/png',
    });
    expect((await request.get('/favicon.svg')).status()).toBe(200);
  });

  test('no served text file links to the GitHub Pages default host', async ({ request }) => {
    const paths = [
      '/',
      '/pt-br/',
      '/404.html',
      '/robots.txt',
      '/sitemap-index.xml',
      '/sitemap-0.xml',
      '/manifest.webmanifest',
      '/favicon.svg',
    ];
    const home = await text(request, '/');
    paths.push(
      ...[...home.matchAll(/(?:href|src)="(\/_astro\/[^"]+\.(?:css|js))"/g)].map((m) => m[1]),
    );
    const offenders: string[] = [];
    for (const path of paths) {
      const response = await request.get(path);
      expect(response.status(), path).toBeLessThan(400);
      if (OLD_ORIGIN.test(await response.text())) offenders.push(path);
    }
    expect(offenders).toEqual([]);
  });
});
