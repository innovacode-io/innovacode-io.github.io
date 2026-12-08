import { gzipSync } from 'node:zlib';
import { expect } from '@playwright/test';
import { test } from './analytics-mock';

/** Budgets from AGENTS.md (Gates); also asserted by Lighthouse CI in lighthouserc.json. */
const JS_BUDGET_GZIP = 30 * 1024;
const CLS_BUDGET = 0.02;

declare global {
  interface Window {
    __layoutShift?: number;
  }
}

test.describe('performance budgets', () => {
  // Byte and layout-shift accounting are tuned against Chromium; Lighthouse CI runs Chromium too.
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Budgets are measured in Chromium (same engine as Lighthouse CI)',
  );

  test('first load ships under 30 KB of gzipped JavaScript', async ({ page }) => {
    const scripts: Promise<number>[] = [];
    page.on('response', (response) => {
      if (response.request().resourceType() !== 'script') return;
      scripts.push(response.body().then((body) => gzipSync(body, { level: 9 }).length));
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const html = await (await page.request.get('/')).text();
    const inline = [
      ...html.matchAll(/<script(?![^>]*\ssrc=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g),
    ]
      .map(([, body]) => gzipSync(body).length)
      .reduce((sum, size) => sum + size, 0);
    const external = (await Promise.all(scripts)).reduce((sum, size) => sum + size, 0);
    expect(external, 'at least one bundled module loads').toBeGreaterThan(0);
    expect(external + inline).toBeLessThan(JS_BUDGET_GZIP);
  });

  test('layout shift through the intro and the consent banner stays within 0.02', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.__layoutShift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!entry.hadRecentInput)
            window.__layoutShift = (window.__layoutShift ?? 0) + entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    await page.waitForFunction(() => document.documentElement.dataset.introState === 'done', null, {
      timeout: 5_000,
    });
    await expect(page.getByRole('region', { name: 'Analytics consent' })).toBeVisible();
    await page.waitForTimeout(1_000);
    const shift = await page.evaluate(() => window.__layoutShift ?? 0);
    expect(shift).toBeLessThanOrEqual(CLS_BUDGET);
  });

  test('first load requests only its own origin before consent', async ({ page, baseURL }) => {
    const origins = new Set<string>();
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol === 'data:') return;
      origins.add(url.origin);
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    expect([...origins]).toEqual([new URL(baseURL!).origin]);
  });
});
