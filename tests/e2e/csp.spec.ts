import { createHash } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { mockFormspree, settle } from './formspree';
import { mockAnalytics, test } from './analytics-mock';

type Violation = { directive: string; blocked: string; sample: string };

declare global {
  interface Window {
    __cspViolations?: Violation[];
  }
}

/** Records securitypolicyviolation events and console errors for the whole test. */
async function watch(
  page: Page,
): Promise<{ violations: () => Promise<Violation[]>; errors: string[] }> {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const log: Violation[] = [];
    window.__cspViolations = log;
    document.addEventListener('securitypolicyviolation', (event) => {
      log.push({
        directive: event.effectiveDirective,
        blocked: event.blockedURI,
        sample: event.sample,
      });
    });
  });
  return { violations: () => page.evaluate(() => window.__cspViolations ?? []), errors };
}

function sha256(source: string): string {
  return `'sha256-${createHash('sha256').update(source, 'utf8').digest('base64')}'`;
}

const homePages = ['/', '/pt-br/'];

for (const path of [...homePages, '/this-page-does-not-exist']) {
  test(`${path} ships the CSP right after charset and hashes every inline script`, async ({
    request,
  }) => {
    const html = await (await request.get(path)).text();
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toMatch(
      /^<!DOCTYPE html><html[^>]*><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="[^"]+">/i,
    );
    const policy = head
      .match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)![1]
      .replaceAll('&#39;', "'");
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|unsafe-hashes/);

    const inline = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
      .filter(([, attributes = '']) => !/\ssrc=/.test(attributes))
      .filter(([, attributes = '']) => !/type="application\/ld\+json"/.test(attributes));
    for (const [, , body] of inline) expect(policy).toContain(sha256(body));
    // The theme boot snippet runs on every page; the intro snippet only where the intro plays.
    expect(inline).toHaveLength(homePages.includes(path) ? 2 : 1);

    expect(html).not.toMatch(/<style[\s>]/);
    expect(html).not.toMatch(/\sstyle=/);
  });
}

for (const path of homePages) {
  test(`a full visit to ${path} raises no CSP violation and no console error`, async ({ page }) => {
    const { violations, errors } = await watch(page);
    const ga = await mockAnalytics(page);
    const formspree = await mockFormspree(page);

    await page.goto(path);
    await page.waitForFunction(() => document.documentElement.dataset.introState === 'done', null, {
      timeout: 5_000,
    });
    await page.waitForLoadState('networkidle');

    // Locale-neutral hook: the button text is localized (docs/i18n.md).
    await page.locator('[data-consent-choice="granted"]').click();
    await expect.poll(() => ga.length).toBe(1);

    await page.getByTestId('contact-submit').click();
    await expect(page.locator('#contact-name')).toHaveAttribute('aria-invalid', 'true');
    await page.locator('#contact-name').fill('Ada Lovelace');
    await page.locator('#contact-email').fill('ada@example.com');
    await page.locator('#contact-message').fill('We want to ship an LLM feature this quarter.');
    await page.getByTestId('contact-submit').click();
    await expect(page.getByRole('status')).toBeFocused();
    expect(formspree).toHaveLength(1);

    expect(await violations()).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('the 404 page raises no CSP violation and no console error', async ({ page }) => {
  const { violations, errors } = await watch(page);
  await settle(page, '/this-page-does-not-exist');
  await page.waitForLoadState('networkidle');
  expect(await violations()).toEqual([]);
  expect(errors.filter((error) => !/status of 404/.test(error))).toEqual([]);
});
