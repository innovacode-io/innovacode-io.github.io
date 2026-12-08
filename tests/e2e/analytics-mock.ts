import { expect, type Page, type Request } from '@playwright/test';
import { test as formspreeTest } from './formspree';

/** Google Analytics measurement id loaded after consent (src/config/site.ts). */
export const GA_ID = 'G-6PC38EYZKP';
export const GTAG_URL = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;

/** Any Google Tag Manager or Google Analytics host. */
export const GOOGLE_ANALYTICS =
  /^https?:\/\/([^/]+\.)?(googletagmanager\.com|google-analytics\.com|analytics\.google\.com)(\/|$)/;

/**
 * `test` with the Formspree guard plus an automatic Google Analytics guard: a context-level route
 * aborts and records any GA/GTM request that no page mock handled, and the test fails if any did.
 * Tests never reach the real Google endpoints.
 */
export const test = formspreeTest.extend<{ analyticsGuard: string[] }>({
  analyticsGuard: [
    async ({ context }, use) => {
      const leaked: string[] = [];
      await context.route(GOOGLE_ANALYTICS, async (route) => {
        leaked.push(`${route.request().method()} ${route.request().url()}`);
        await route.abort('blockedbyclient');
      });
      await use(leaked);
      expect(leaked, 'requests reached Google Analytics without a mock').toEqual([]);
    },
    { auto: true },
  ],
});

/**
 * Mocks every GA/GTM request on the page with an empty 200 response and records them.
 * gtag.js gets an empty script, so nothing else is fetched.
 */
export async function mockAnalytics(page: Page): Promise<Request[]> {
  const calls: Request[] = [];
  await page.route(GOOGLE_ANALYTICS, async (route) => {
    calls.push(route.request());
    const isScript = route.request().url().includes('/gtag/js');
    await route.fulfill({
      status: isScript ? 200 : 204,
      contentType: isScript ? 'text/javascript' : 'text/plain',
      body: isScript ? '/* mocked gtag.js */' : '',
    });
  });
  return calls;
}
