import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const verificationFile = 'google07822d7b5554a80a.html';

test.describe('home page', () => {
  test('loads cleanly with a single h1 and an accessible logo', async ({ page }) => {
    const consoleErrors: string[] = [];
    const failedRequests: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    page.on('requestfailed', (request) => failedRequests.push(request.url()));
    page.on('response', (response) => {
      if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`);
    });

    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    expect(response?.url()).toMatch(/\/$/);
    await page.waitForLoadState('networkidle');

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('img', { name: 'InnovaCode' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('registers no service worker', async ({ page }) => {
    await page.goto('/');
    const registrations = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return 0;
      return (await navigator.serviceWorker.getRegistrations()).length;
    });
    expect(registrations).toBe(0);
  });
});

test.describe('static files', () => {
  test('/sw.js is gone', async ({ request }) => {
    const response = await request.get('/sw.js');
    expect(response.status()).toBe(404);
  });

  test('Search Console verification file is served byte for byte', async ({ request }) => {
    const response = await request.get(`/${verificationFile}`);
    expect(response.status()).toBe(200);
    const expected = readFileSync(
      join(import.meta.dirname, '..', '..', 'public', verificationFile),
    );
    expect(Buffer.compare(await response.body(), expected)).toBe(0);
  });

  test('unknown paths render the 404 page', async ({ page }) => {
    const response = await page.goto('/this-page-does-not-exist');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/');
  });
});
