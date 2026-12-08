import { expect, test as base, type Page, type Request, type Route } from '@playwright/test';

/** Form id the e2e build is made with (playwright.config.ts). Never a real form. */
export const TEST_FORM_ID = 'testform123';
export const TEST_ENDPOINT = `https://formspree.io/f/${TEST_FORM_ID}`;

const FORMSPREE = /^https?:\/\/([^/]+\.)?formspree\.io(\/|$)/;

/**
 * `test` with an automatic Formspree guard. Every spec that can reach the contact form imports
 * `test` from here. A context-level route aborts and records any formspree.io request that no
 * page-level mock handled (`page.route` wins over `context.route`), and the test fails if any did.
 */
export const test = base.extend<{ formspreeGuard: string[] }>({
  formspreeGuard: [
    async ({ context }, use) => {
      const leaked: string[] = [];
      await context.route(FORMSPREE, async (route) => {
        leaked.push(`${route.request().method()} ${route.request().url()}`);
        await route.abort('blockedbyclient');
      });
      await use(leaked);
      expect(leaked, 'requests reached formspree.io without a mock').toEqual([]);
    },
    { auto: true },
  ],
});

/**
 * Mocks the Formspree endpoint on the page and records every request it receives.
 * `respond` decides the reply; the default is a 200 JSON success.
 */
export async function mockFormspree(
  page: Page,
  respond: (route: Route) => Promise<void> = (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }),
): Promise<Request[]> {
  const calls: Request[] = [];
  await page.route('https://formspree.io/**', async (route) => {
    calls.push(route.request());
    await respond(route);
  });
  return calls;
}

/** Opens the home page and finishes the logo intro (same pattern as a11y.spec.ts). */
export async function settle(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
  await page.waitForFunction(() => {
    const state = document.documentElement.dataset.introState;
    return state === undefined || state === 'done';
  });
}
