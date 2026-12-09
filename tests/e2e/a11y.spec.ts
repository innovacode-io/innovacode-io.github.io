import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { mockFormspree, test } from './formspree';

type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;

const blocking = new Set(['serious', 'critical']);

function blockingViolations(results: AxeResults) {
  return results.violations
    .filter((violation) => blocking.has(violation.impact ?? ''))
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }));
}

async function settle(page: Page, path: string): Promise<void> {
  await page.goto(path);
  // Skip the home page intro and audit the settled final state.
  await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
  await page.waitForFunction(() => {
    const state = document.documentElement.dataset.introState;
    return state === undefined || state === 'done';
  });
}

// Both themes (docs/theme.md): the system setting picks the theme on a first visit.
for (const [path, scheme] of ['/', '/pt-br/', '/this-page-does-not-exist'].flatMap((p) =>
  (['dark', 'light'] as const).map((c) => [p, c] as const),
)) {
  test(`${path} has no serious or critical axe violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await settle(page, path);
    // Full page, WCAG A/AA rules (color-contrast included).
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(blockingViolations(results)).toEqual([]);
  });

  test(`${path} text meets colour contrast against the page tokens (${scheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await settle(page, path);
    // The body grid is a background-image, so axe can only mark text over it "needs review".
    // Its 1px lines use --color-grid, a hair lighter than --color-bg; drop them and check every
    // text node against the solid colour tokens.
    // CSSOM, not addStyleTag: the CSP (style-src 'self') blocks injected <style> elements.
    await page.evaluate(() =>
      document.body.style.setProperty('background-image', 'none', 'important'),
    );
    // Decorative aria-hidden glyphs (✓, →) are symbols axe cannot rate as text.
    const results = await new AxeBuilder({ page })
      .withRules(['color-contrast'])
      .exclude('[aria-hidden="true"]')
      .analyze();
    expect(blockingViolations(results)).toEqual([]);
    const contrast = results.passes.find((rule) => rule.id === 'color-contrast');
    expect(contrast?.nodes.length ?? 0, 'contrast was measured on text').toBeGreaterThan(0);
    const unresolved = results.incomplete
      .filter((rule) => rule.id === 'color-contrast')
      .flatMap((rule) => rule.nodes.map((node) => node.target.join(' ')));
    expect(unresolved, 'no text left for manual contrast review').toEqual([]);
  });
}

test.describe('#contact form states', () => {
  async function auditContact(page: Page) {
    const results = await new AxeBuilder({ page })
      .include('#contact')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(blockingViolations(results)).toEqual([]);
  }

  test('idle state has no serious or critical axe violations', async ({ page }) => {
    await settle(page, '/');
    await expect(page.getByTestId('contact-form')).toBeVisible();
    await auditContact(page);
  });

  test('error state has no serious or critical axe violations', async ({ page }) => {
    await mockFormspree(page, (route) => route.fulfill({ status: 500, body: '{}' }));
    await settle(page, '/');
    await page.getByTestId('contact-submit').click();
    await expect(page.locator('#contact-name')).toHaveAttribute('aria-invalid', 'true');
    await auditContact(page);

    await page.locator('#contact-name').fill('Ada Lovelace');
    await page.locator('#contact-email').fill('ada@example.com');
    await page.locator('#contact-message').fill('We want to ship an LLM feature.');
    await page.getByTestId('contact-submit').click();
    await expect(page.getByRole('alert')).toBeVisible();
    await auditContact(page);
  });

  test('success state has no serious or critical axe violations', async ({ page }) => {
    await mockFormspree(page);
    await settle(page, '/');
    await page.locator('#contact-name').fill('Ada Lovelace');
    await page.locator('#contact-email').fill('ada@example.com');
    await page.locator('#contact-message').fill('We want to ship an LLM feature.');
    await page.getByTestId('contact-submit').click();
    await expect(page.getByRole('status')).toBeFocused();
    await auditContact(page);
  });
});
