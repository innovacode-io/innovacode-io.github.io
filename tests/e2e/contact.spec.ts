import { expect, type Page, type Route } from '@playwright/test';
import { mockFormspree, settle, test, TEST_ENDPOINT } from './formspree';

const fields = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  company: 'Analytical Engines',
  message: 'We want to ship an LLM feature this quarter.',
};

async function fillValid(page: Page): Promise<void> {
  await page.locator('#contact-name').fill(fields.name);
  await page.locator('#contact-email').fill(fields.email);
  await page.locator('#contact-company').fill(fields.company);
  await page.locator('#contact-message').fill(fields.message);
}

function submit(page: Page) {
  return page.getByTestId('contact-submit');
}

test.describe('contact form (JS enabled)', () => {
  test.beforeEach(async ({ page }) => {
    await settle(page);
  });

  test('is enhanced with custom validation', async ({ page }) => {
    const form = page.getByTestId('contact-form');
    await expect(form).toHaveAttribute('action', TEST_ENDPOINT);
    await expect(form).toHaveAttribute('novalidate', '');
  });

  test('a notice above the submit button says how the message is used', async ({ page }) => {
    const notice = page.getByTestId('contact-notice');
    await expect(notice).toHaveText(
      'Your message is sent through Formspree and used only to reply to you.',
    );
    const noticeBox = (await notice.boundingBox())!;
    const buttonBox = (await submit(page).boundingBox())!;
    expect(noticeBox.y + noticeBox.height).toBeLessThanOrEqual(buttonBox.y);
  });

  test('a valid submit sends exactly one JSON-accepting POST and shows a focused success', async ({
    page,
  }) => {
    const calls = await mockFormspree(page);
    await fillValid(page);
    await submit(page).click();

    const success = page.getByRole('status');
    await expect(success).toContainText('sent. Thanks. We will reply by email.');
    await expect(success).toBeFocused();
    await expect(page.getByTestId('contact-form')).toBeHidden();

    expect(calls).toHaveLength(1);
    const request = calls[0];
    expect(request.url()).toBe(TEST_ENDPOINT);
    expect(request.method()).toBe('POST');
    expect(request.headers()['accept']).toBe('application/json');
    const body = request.postData() ?? '';
    for (const value of Object.values(fields)) expect(body).toContain(value);
    expect(body).toContain('name="_gotcha"');
  });

  test('invalid input sends nothing and marks each invalid field', async ({ page }) => {
    const calls = await mockFormspree(page);
    await page.locator('#contact-name').fill('   ');
    await page.locator('#contact-email').fill('not-an-email');
    await page.locator('#contact-message').fill('too short');
    await submit(page).click();

    for (const id of ['contact-name', 'contact-email', 'contact-message']) {
      const input = page.locator(`#${id}`);
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      const error = page.locator(`#${id}-error`);
      await expect(error).toBeVisible();
      await expect(error).not.toBeEmpty();
      await expect(input).toHaveAttribute('aria-describedby', new RegExp(`\\b${id}-error\\b`));
    }
    await expect(page.locator('#contact-company')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#contact-name')).toBeFocused();
    expect(calls).toHaveLength(0);
  });

  test('refuses to send when the form action is not on formspree.io', async ({ page }) => {
    const calls = await mockFormspree(page);
    const elsewhere: string[] = [];
    await page.route('https://formspree.io.example.invalid/**', async (route) => {
      elsewhere.push(route.request().url());
      await route.abort('blockedbyclient');
    });
    await page
      .getByTestId('contact-form')
      .evaluate((form: HTMLFormElement) =>
        form.setAttribute('action', 'https://formspree.io.example.invalid/f/testform123'),
      );
    await fillValid(page);
    await submit(page).click();

    await expect(page.locator('[data-contact-error="server"]')).toBeVisible();
    await expect(page.locator('[data-contact-error="unknown"]')).toBeHidden();
    await expect(submit(page)).toBeEnabled();
    await expect(submit(page)).toBeFocused();
    expect(calls).toHaveLength(0);
    expect(elsewhere).toEqual([]);
  });

  test('focus goes to the first invalid field and fixed fields clear on resubmit', async ({
    page,
  }) => {
    const calls = await mockFormspree(page);
    await page.locator('#contact-name').fill(fields.name);
    await page.locator('#contact-email').fill('ada@');
    await page.locator('#contact-message').fill(fields.message);
    await submit(page).click();
    await expect(page.locator('#contact-email')).toBeFocused();
    await expect(page.locator('#contact-name')).not.toHaveAttribute('aria-invalid', 'true');

    await page.locator('#contact-email').fill(fields.email);
    await submit(page).click();
    await expect(page.getByRole('status')).toBeFocused();
    await expect(page.locator('#contact-email')).not.toHaveAttribute('aria-invalid', 'true');
    expect(calls).toHaveLength(1);
  });

  const SERVER_COPY = 'Sorry, the message could not be sent. Please try again';
  const UNKNOWN_COPY =
    'We could not confirm your message was sent. It may have arrived; if you send it again we might receive it twice. You can also reach us on GitHub';

  /** Shortens the request timeout for this page (the form reads data-timeout-ms at submit). */
  async function shortTimeout(page: Page, ms: number): Promise<void> {
    await page
      .getByTestId('contact-form')
      .evaluate((form: HTMLFormElement, value) => (form.dataset.timeoutMs = String(value)), ms);
  }

  const failures: {
    name: string;
    copy: string;
    other: string;
    respond: (route: Route) => Promise<void>;
    timeout?: number;
  }[] = [
    {
      name: 'a 500 response',
      copy: SERVER_COPY,
      other: UNKNOWN_COPY,
      respond: (route) => route.fulfill({ status: 500, body: '{"error":"boom"}' }),
    },
    {
      name: 'a 422 response',
      copy: SERVER_COPY,
      other: UNKNOWN_COPY,
      respond: (route) => route.fulfill({ status: 422, body: '{"errors":[]}' }),
    },
    {
      name: 'a network failure',
      copy: UNKNOWN_COPY,
      other: SERVER_COPY,
      respond: (route) => route.abort('failed'),
    },
    {
      name: 'no answer before the timeout',
      copy: UNKNOWN_COPY,
      other: SERVER_COPY,
      // Never fulfilled: the form's timeout must end the busy state.
      respond: () => new Promise<void>(() => {}),
      timeout: 500,
    },
  ];

  for (const { name, copy, other, respond, timeout } of failures) {
    test(`${name} shows its alert with the GitHub fallback, keeps the values and refocuses the button`, async ({
      page,
    }) => {
      const calls = await mockFormspree(page, respond);
      if (timeout) await shortTimeout(page, timeout);
      await fillValid(page);
      await submit(page).click();

      const alert = page.getByRole('alert');
      const shown = alert.locator('[data-contact-error]:visible');
      await expect(shown).toHaveCount(1);
      await expect(shown).toContainText(copy);
      await expect(shown).not.toContainText(other);
      await expect(alert.getByRole('link', { name: /github/i })).toHaveAttribute(
        'href',
        'https://github.com/innovacode-io',
      );
      await expect(submit(page)).toBeEnabled();
      await expect(submit(page)).toHaveText('Send message');
      await expect(submit(page)).not.toHaveAttribute('aria-busy', 'true');
      await expect(submit(page)).toBeFocused();
      await expect(page.locator('#contact-name')).toHaveValue(fields.name);
      await expect(page.locator('#contact-email')).toHaveValue(fields.email);
      await expect(page.locator('#contact-company')).toHaveValue(fields.company);
      await expect(page.locator('#contact-message')).toHaveValue(fields.message);
      expect(calls).toHaveLength(1);
    });
  }

  test('a retry after an error clears the alert and can succeed', async ({ page }) => {
    let attempt = 0;
    const calls = await mockFormspree(page, (route) => {
      attempt += 1;
      return attempt === 1
        ? route.fulfill({ status: 500, body: '{}' })
        : route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await fillValid(page);
    await submit(page).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await submit(page).click();
    await expect(page.getByRole('status')).toBeFocused();
    await expect(page.getByRole('alert')).toBeHidden();
    expect(calls).toHaveLength(2);
  });

  test('a filled honeypot sends nothing and pretends success', async ({ page }) => {
    const calls = await mockFormspree(page);
    await fillValid(page);
    await page
      .locator('input[name="_gotcha"]')
      .evaluate((input: HTMLInputElement) => (input.value = 'i am a bot'));
    await submit(page).click();
    await expect(page.getByRole('status')).toContainText('sent.');
    expect(calls).toHaveLength(0);
  });

  test('while sending the button is busy and a double click sends one request', async ({
    page,
  }) => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const calls = await mockFormspree(page, async (route) => {
      await gate;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await fillValid(page);
    await submit(page).dblclick();

    await expect(submit(page)).toBeDisabled();
    await expect(submit(page)).toHaveAttribute('aria-busy', 'true');
    await expect(submit(page)).toHaveText('Sending…');
    // Repeat submits while the first request is held: requestSubmit bypasses the disabled button,
    // so only the in-flight flag stops them.
    await page.getByTestId('contact-form').evaluate((form: HTMLFormElement) => {
      form.requestSubmit();
      form.requestSubmit();
    });
    await page.locator('#contact-name').press('Enter');
    await expect(submit(page)).toHaveAttribute('aria-busy', 'true');
    expect(calls).toHaveLength(1);
    release();

    await expect(page.getByRole('status')).toBeFocused();
    expect(calls).toHaveLength(1);
  });
});

test.describe('contact form (JS disabled)', () => {
  test.use({ javaScriptEnabled: false });

  test('is a native POST form to Formspree with native constraints', async ({ page }) => {
    await page.goto('/');
    const form = page.getByTestId('contact-form');
    await expect(form).toHaveAttribute('action', TEST_ENDPOINT);
    await expect(form).toHaveAttribute('method', /^post$/i);
    await expect(form).not.toHaveAttribute('novalidate', /.*/);
    await expect(page.locator('#contact-name')).toHaveAttribute('required', '');
    await expect(page.locator('#contact-email')).toHaveAttribute('required', '');
    await expect(page.locator('#contact-email')).toHaveAttribute('type', 'email');
    await expect(page.locator('#contact-message')).toHaveAttribute('required', '');
    await expect(page.locator('#contact-message')).toHaveAttribute('minlength', '20');
    await expect(page.locator('#contact-company')).not.toHaveAttribute('required', /.*/);
  });

  test('submits natively to the (mocked) endpoint', async ({ page }) => {
    const calls = await mockFormspree(page, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<p>Thanks</p>' }),
    );
    await page.goto('/');
    await fillValid(page);
    await submit(page).click();
    await expect(page.locator('body')).toHaveText('Thanks');
    expect(calls).toHaveLength(1);
    expect(calls[0].method()).toBe('POST');
    const body = new URLSearchParams(calls[0].postData() ?? '');
    expect(body.get('name')).toBe(fields.name);
    expect(body.get('email')).toBe(fields.email);
    expect(body.get('message')).toBe(fields.message);
    expect(body.get('_gotcha')).toBe('');
  });
});
