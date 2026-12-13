import { expect, test, type Page } from '@playwright/test';

// Light and dark theme (docs/theme.md). The intro is marked as played so the header is settled.
async function open(page: Page, path = '/'): Promise<void> {
  await page.addInitScript(() => sessionStorage.setItem('ic:intro', '1'));
  await page.goto(path);
}

const LIGHT_BG = 'rgb(246, 248, 249)';

test.describe('light and dark theme', () => {
  test('follows the system setting on first visit', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page);

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('sets the theme before first paint (no flash)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.addInitScript(() => {
      // Record the theme the moment <body> exists, before any module script runs.
      new MutationObserver((_records, observer) => {
        if (document.body) {
          (window as unknown as { firstTheme: string }).firstTheme =
            document.documentElement.dataset.theme ?? '';
          observer.disconnect();
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await open(page);

    expect(
      await page.evaluate(() => (window as unknown as { firstTheme: string }).firstTheme),
    ).toBe('light');
  });

  for (const path of ['/', '/pt-br/']) {
    test(`puts one visible toggle in the header on desktop and on phones (${path})`, async ({
      page,
      isMobile,
    }) => {
      await open(page, path);
      const visible = page.locator('header [data-theme-toggle]:visible');

      await expect(visible).toHaveCount(1);
      await expect(page.locator('footer [data-theme-toggle]')).toHaveCount(0);

      if (isMobile) {
        // Phones: first row, between the wordmark and the call button, inside the viewport.
        const toggle = await visible.boundingBox();
        const book = await page.locator('header .btn-primary:visible').boundingBox();
        expect(
          toggle && book && Math.abs(toggle.y + toggle.height / 2 - (book.y + book.height / 2)),
        ).toBeLessThan(2);
        expect(book && book.x + book.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
      }
    });
  }

  test('the toggle switches the theme and remembers it across pages', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page);

    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.goto('/pt-br/');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('button', { name: 'Mudar para o tema escuro' })).toBeVisible();
  });

  test('crossfades the colours for 450 ms when the toggle is clicked', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
    await open(page);
    const html = page.locator('html');

    await page.getByRole('button', { name: 'Switch to light theme' }).click();

    await expect(html).toHaveClass(/theme-fading/);
    expect(
      await page.evaluate(() => getComputedStyle(document.body).transitionDuration.split(', ')[0]),
    ).toBe('0.45s');
    await expect(html).toHaveAttribute('data-theme', 'light');
    // The class goes away after the fade, so hover transitions keep their own timing.
    await expect(html).not.toHaveClass(/theme-fading/, { timeout: 2_000 });
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
      .toBe(LIGHT_BG);
  });

  test('switches instantly with reduced motion', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await open(page);

    await page.getByRole('button', { name: 'Switch to light theme' }).click();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).not.toHaveClass(/theme-fading/);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      LIGHT_BG,
    );
  });

  test('hides the toggle without JavaScript and still follows the system theme', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'light' });
    const page = await context.newPage();
    await page.goto('/');

    for (const toggle of await page.locator('[data-theme-toggle]').all()) {
      await expect(toggle).toBeHidden();
    }
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      LIGHT_BG,
    );
    await context.close();
  });
});
