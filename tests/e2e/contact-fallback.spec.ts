import { expect } from '@playwright/test';
import { settle, test } from './formspree';

// Runs only in the `no-form-id` project, against a build made without PUBLIC_FORMSPREE_FORM_ID
// (dist-nofs/, served on its own port; see playwright.config.ts).
test('without a form id the contact section shows the fallback block, not a form', async ({
  page,
}) => {
  await settle(page);
  const contact = page.locator('#contact');
  await expect(contact.locator('form')).toHaveCount(0);
  const fallback = contact.locator('[data-slot="contact-form"]');
  await expect(fallback).toBeVisible();
  await expect(fallback.getByRole('link', { name: 'github.com/innovacode-io' })).toHaveAttribute(
    'href',
    'https://github.com/innovacode-io',
  );
  await expect(fallback.getByRole('link', { name: 'hello@innovacode.io' })).toHaveAttribute(
    'href',
    'mailto:hello@innovacode.io',
  );
  // The CSP meta in <head> names formspree.io for every build; the page content must not.
  const body = await page.locator('body').innerHTML();
  expect(body).not.toContain('formspree.io');
});
