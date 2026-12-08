import { expect, type Locator, type Page } from '@playwright/test';
import { settle } from './formspree';
import { GA_ID, GOOGLE_ANALYTICS, GTAG_URL, mockAnalytics, test } from './analytics-mock';
import { tabKeys } from './keyboard';

const CONSENT_KEY = 'ic:consent';

function banner(page: Page): Locator {
  return page.getByRole('region', { name: 'Analytics consent' });
}

function accept(page: Page): Locator {
  return banner(page).getByRole('button', { name: 'Accept analytics' });
}

function decline(page: Page): Locator {
  return banner(page).getByRole('button', { name: 'Decline' });
}

/** The gtag commands queued so far, each as an array of its arguments. */
function dataLayer(page: Page): Promise<unknown[][]> {
  return page.evaluate(() =>
    ((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []).map((entry) =>
      Array.from(entry as ArrayLike<unknown>),
    ),
  );
}

const DENIED_DEFAULT = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
};

/** Presses Tab until `target` has focus (the banner sits at the end of the tab order). */
async function tabTo(page: Page, target: Locator, key: string, max = 80): Promise<void> {
  for (let step = 0; step < max; step += 1) {
    await page.keyboard.press(key);
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error('Tab never reached the target');
}

test.describe('analytics consent', () => {
  test('a first visit shows the banner and loads no analytics', async ({ page }) => {
    const calls = await mockAnalytics(page);
    await settle(page);
    await expect(banner(page)).toBeVisible();
    await expect(banner(page)).toContainText(
      'We use Google Analytics to understand visits. Nothing loads unless you accept.',
    );
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1_000);
    expect(calls.map((request) => request.url())).toEqual([]);
    expect(await page.evaluate(() => 'gtag' in window || 'dataLayer' in window)).toBe(false);
  });

  test('without JavaScript the banner stays hidden', async ({ browser, contextOptions }) => {
    const context = await browser.newContext({ ...contextOptions, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    await expect(banner(page)).toBeHidden();
    await expect(page.getByRole('button', { name: 'Privacy choices' })).toBeHidden();
    await context.close();
  });

  test('accepting loads gtag.js once, hides the banner and persists', async ({ page }) => {
    const calls = await mockAnalytics(page);
    await settle(page);
    await accept(page).click();
    await expect(banner(page)).toBeHidden();
    await expect.poll(() => calls.map((request) => request.url())).toEqual([GTAG_URL]);
    expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBe('granted');

    const config = await page.evaluate(() =>
      ((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []).map((entry) =>
        Array.from(entry as ArrayLike<unknown>),
      ),
    );
    expect(config).toContainEqual([
      'config',
      'G-6PC38EYZKP',
      { allow_google_signals: false, allow_ad_personalization_signals: false },
    ]);

    await page.reload();
    await expect(banner(page)).toBeHidden();
    await expect.poll(() => calls.length).toBe(2);
    expect(calls.every((request) => request.url() === GTAG_URL)).toBe(true);
  });

  test('a blocked gtag.js is removed quietly and re-accepting configures once', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const blocked: string[] = [];
    // Page-level route: an ad blocker. It wins over the guard, which would fail the test.
    await page.route(GOOGLE_ANALYTICS, async (route) => {
      blocked.push(route.request().url());
      await route.abort('blockedbyclient');
    });
    await settle(page);
    await accept(page).click();
    await expect.poll(() => blocked).toEqual([GTAG_URL]);
    await expect(page.locator('script[src*="gtag"]')).toHaveCount(0);

    // Privacy choices → accept again: a second load attempt, but js/config are not pushed twice.
    await page.locator('footer').getByRole('button', { name: 'Privacy choices' }).click();
    await accept(page).click();
    await expect.poll(() => blocked).toEqual([GTAG_URL, GTAG_URL]);
    await expect(page.locator('script[src*="gtag"]')).toHaveCount(0);
    const commands = await page.evaluate(() =>
      ((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []).map(
        (entry) => Array.from(entry as ArrayLike<unknown>)[0],
      ),
    );
    expect(commands.filter((command) => command === 'config')).toHaveLength(1);
    expect(commands.filter((command) => command === 'js')).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  test('revoking consent after accepting sets the opt-out flag and removes GA cookies', async ({
    page,
    context,
    baseURL,
  }) => {
    await mockAnalytics(page);
    await context.addCookies([
      { name: '_ga', value: 'GA1.1.123.456', url: baseURL },
      { name: `_ga_${GA_ID.slice(2)}`, value: 'GS1.1.789', url: baseURL },
      { name: 'other', value: 'kept', url: baseURL },
    ]);
    await settle(page);
    await accept(page).click();
    await expect(banner(page)).toBeHidden();

    await page.locator('footer').getByRole('button', { name: 'Privacy choices' }).click();
    await decline(page).click();
    await expect(banner(page)).toBeHidden();
    expect(
      await page.evaluate(
        (id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`],
        GA_ID,
      ),
    ).toBe(true);
    const names = (await context.cookies()).map((cookie) => cookie.name);
    expect(names.filter((name) => name.startsWith('_ga'))).toEqual([]);
    expect(names).toContain('other');
  });

  test('consent mode defaults to denied before config and accepting grants analytics only', async ({
    page,
  }) => {
    await mockAnalytics(page);
    await settle(page);
    await accept(page).click();
    await expect.poll(async () => (await dataLayer(page)).length).toBeGreaterThan(0);
    const commands = await dataLayer(page);
    const at = (entry: unknown[]) =>
      commands.findIndex((command) => JSON.stringify(command) === JSON.stringify(entry));
    const defaults = at(['consent', 'default', DENIED_DEFAULT]);
    const granted = at(['consent', 'update', { analytics_storage: 'granted' }]);
    const config = commands.findIndex((command) => command[0] === 'config');
    expect(defaults).toBeGreaterThanOrEqual(0);
    expect(granted).toBeGreaterThan(defaults);
    expect(config).toBeGreaterThan(granted);
  });

  test('revoking pushes a denied consent update and removes ad cookies too', async ({
    page,
    context,
    baseURL,
  }) => {
    await mockAnalytics(page);
    await context.addCookies([{ name: '_gcl_au', value: '1.1.123.456', url: baseURL }]);
    await settle(page);
    await accept(page).click();
    await expect(banner(page)).toBeHidden();

    await page.locator('footer').getByRole('button', { name: 'Privacy choices' }).click();
    const commands = await dataLayer(page);
    expect(commands.at(-1)).toEqual(['consent', 'update', { analytics_storage: 'denied' }]);
    const names = (await context.cookies()).map((cookie) => cookie.name);
    expect(names).not.toContain('_gcl_au');

    // Accepting again grants once more.
    await accept(page).click();
    expect((await dataLayer(page)).at(-1)).toEqual([
      'consent',
      'update',
      { analytics_storage: 'granted' },
    ]);
  });

  test('declining or clearing the choice in another tab stops analytics in this one', async ({
    page,
    context,
  }) => {
    await mockAnalytics(page);
    await settle(page);
    await accept(page).click();
    await expect(banner(page)).toBeHidden();

    const other = await context.newPage();
    await mockAnalytics(other);
    await settle(other);
    await other.evaluate((key) => localStorage.setItem(key, 'denied'), CONSENT_KEY);
    await expect
      .poll(() =>
        page.evaluate(
          (id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`],
          GA_ID,
        ),
      )
      .toBe(true);
    expect((await dataLayer(page)).at(-1)).toEqual([
      'consent',
      'update',
      { analytics_storage: 'denied' },
    ]);

    // Accept here again, then clear the choice in the other tab.
    await page.locator('footer').getByRole('button', { name: 'Privacy choices' }).click();
    await accept(page).click();
    await expect
      .poll(() =>
        page.evaluate(
          (id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`],
          GA_ID,
        ),
      )
      .toBe(false);
    await other.evaluate((key) => localStorage.removeItem(key), CONSENT_KEY);
    await expect
      .poll(() =>
        page.evaluate(
          (id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`],
          GA_ID,
        ),
      )
      .toBe(true);
    await other.close();
  });

  test('the 404 page offers "Privacy choices" to revoke consent', async ({ page }) => {
    await mockAnalytics(page);
    await settle(page);
    await accept(page).click();
    await expect(banner(page)).toBeHidden();

    await page.goto('/no-such-page');
    const reopen = page.locator('footer').getByRole('button', { name: 'Privacy choices' });
    await expect(reopen).toBeVisible();
    await reopen.click();
    await expect(banner(page)).toBeVisible();
    await decline(page).click();
    expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBe('denied');
  });

  test('declining loads nothing, hides the banner and persists', async ({ page }) => {
    const calls = await mockAnalytics(page);
    await settle(page);
    await decline(page).click();
    await expect(banner(page)).toBeHidden();
    expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBe('denied');

    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(banner(page)).toBeHidden();
    await page.waitForTimeout(500);
    expect(calls).toHaveLength(0);
  });

  test('the banner is keyboard operable and not a focus trap', async ({ page, browserName }) => {
    const keys = tabKeys(browserName);
    const calls = await mockAnalytics(page);
    await settle(page);
    await tabTo(page, accept(page), keys.next);
    await page.keyboard.press(keys.next);
    await expect(decline(page)).toBeFocused();
    // Focus moves on past the banner: it is not a modal.
    await page.keyboard.press(keys.next);
    await expect(decline(page)).not.toBeFocused();

    await page.keyboard.press(keys.previous);
    await page.keyboard.press(keys.previous);
    await expect(accept(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(banner(page)).toBeHidden();
    await expect.poll(() => calls.length).toBe(1);
  });

  test('"Privacy choices" in the footer reopens the banner', async ({ page }) => {
    const calls = await mockAnalytics(page);
    await settle(page);
    await decline(page).click();
    await expect(banner(page)).toBeHidden();

    const reopen = page.locator('footer').getByRole('button', { name: 'Privacy choices' });
    await reopen.click();
    await expect(banner(page)).toBeVisible();
    await expect(accept(page)).toBeFocused();
    expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBeNull();

    await accept(page).click();
    await expect(banner(page)).toBeHidden();
    await expect.poll(() => calls.length).toBe(1);
  });

  test('the banner leaves the hero headline uncovered and the CTA clickable', async ({ page }) => {
    await mockAnalytics(page);
    await settle(page);
    await expect(banner(page)).toBeVisible();
    const bar = (await banner(page).boundingBox())!;
    const cta = page.locator('#top').getByRole('link', { name: 'Start a project' });
    const overlaps = (other: { x: number; y: number; width: number; height: number }) =>
      bar.x < other.x + other.width &&
      other.x < bar.x + bar.width &&
      bar.y < other.y + other.height &&
      other.y < bar.y + bar.height;

    expect(overlaps((await page.locator('#top h1').boundingBox())!), 'covers the h1').toBe(false);
    expect(overlaps((await cta.boundingBox())!), 'covers the CTA').toBe(false);
    await cta.click({ trial: true, timeout: 2_000 });
  });

  test('a control focused by keyboard is scrolled clear of the banner', async ({
    page,
    browserName,
  }) => {
    const keys = tabKeys(browserName);
    await mockAnalytics(page);
    await settle(page);
    await expect(banner(page)).toBeVisible();
    // Start at the top with focus on the field before the button, without scrolling to it.
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector<HTMLElement>('#contact-message')?.focus({ preventScroll: true });
    });
    await page.keyboard.press(keys.next);
    const send = page.getByTestId('contact-submit');
    await expect(send).toBeFocused();
    await expect
      .poll(async () => {
        const button = (await send.boundingBox())!;
        const bar = (await banner(page).boundingBox())!;
        return button.y + button.height <= bar.y && button.y >= 0;
      })
      .toBe(true);
  });

  test('the page end stays reachable above the banner', async ({ page }) => {
    await mockAnalytics(page);
    await settle(page);
    await expect(banner(page)).toBeVisible();
    // Instant: html has scroll-behavior smooth, and WebKit animates window.scrollTo with it.
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
    );
    const github = page.locator('footer').getByRole('link', { name: 'GitHub' });
    const linkBox = (await github.boundingBox())!;
    const barBox = (await banner(page).boundingBox())!;
    expect(linkBox.y + linkBox.height).toBeLessThanOrEqual(barBox.y);
  });
});
