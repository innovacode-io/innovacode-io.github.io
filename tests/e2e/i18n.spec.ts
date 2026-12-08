import { expect, type Locator, type Page } from '@playwright/test';
import { engagements, processSteps } from '../../src/content/engagements';
import { services } from '../../src/content/services';
import { ui, type UiKey } from '../../src/i18n/ui';
import { mockAnalytics, test } from './analytics-mock';
import { mockFormspree, settle } from './formspree';
import { tabKeys } from './keyboard';

const ORIGIN = 'https://innovacode-io.github.io';
const pt = ui['pt-br'];
const en = ui.en;

const pages = [
  { path: '/', lang: 'en', og: 'en_US', ogAlternate: 'pt_BR', strings: en },
  { path: '/pt-br/', lang: 'pt-BR', og: 'pt_BR', ogAlternate: 'en_US', strings: pt },
] as const;

function switcher(page: Page): Locator {
  return page.locator('header nav').getByTestId('lang-switch');
}

/** Records every data-intro-state value on <html> (same approach as intro.spec.ts). */
async function recordIntroStates(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const log: string[] = [];
    (window as unknown as { __introStates: string[] }).__introStates = log;
    new MutationObserver(() => {
      const state = document.documentElement?.getAttribute('data-intro-state');
      if (state && log.at(-1) !== state) log.push(state);
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-intro-state'],
    });
  });
}

test.describe('Portuguese page', () => {
  test('/pt-br/ is served with lang pt-BR, one h1 and the Portuguese headline', async ({
    page,
  }) => {
    const response = await page.goto('/pt-br/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(pt['hero.title']);
    await expect(page).toHaveTitle(pt['meta.title']);
    // The logo name is the brand in every locale.
    await expect(page.getByRole('img', { name: 'InnovaCode' })).toHaveCount(1);
  });

  test('section ids and in-page anchors match the English page', async ({ page }) => {
    const anchors = async (path: string) => {
      await page.goto(path);
      return page.evaluate(() => ({
        ids: [...document.querySelectorAll('main#main > section')].map((section) => section.id),
        hrefs: [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((anchor) =>
          anchor.getAttribute('href'),
        ),
        missing: [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
          .map((anchor) => anchor.getAttribute('href')!.slice(1))
          .filter((id) => !document.getElementById(id)),
      }));
    };
    const english = await anchors('/');
    const portuguese = await anchors('/pt-br/');
    expect(portuguese.ids).toEqual(english.ids);
    expect(portuguese.hrefs).toEqual(english.hrefs);
    expect(portuguese.missing).toEqual([]);
  });

  test('no English UI copy leaks into /pt-br/', async ({ page }) => {
    await settle(page, '/pt-br/');
    // Every English string that has a different Portuguese translation. Shared brand and
    // technical terms (Forward deployed engineering, file labels, GitHub) are equal in both
    // locales and so are left out; the switcher target names English on purpose.
    const keys = (Object.keys(en) as UiKey[]).filter(
      (key) => !key.startsWith('lang.') && !key.startsWith('meta.') && en[key] !== pt[key],
    );
    const english = [
      ...keys.map((key) => en[key]),
      ...services.en.flatMap(({ title, body }, index) =>
        [title, body].filter(
          (value) =>
            value !== services['pt-br'][index].title && value !== services['pt-br'][index].body,
        ),
      ),
      ...engagements.en.flatMap(({ span, title, body }) => [span, title, body]),
      ...processSteps.en,
    ];
    const rendered = await page.evaluate(() => {
      const attributes = [...document.body.querySelectorAll('*')].flatMap((element) =>
        [...element.attributes]
          .filter((attribute) =>
            /^(aria-label|alt|title|placeholder|data-error-(?!for$).+|data-sending-label)$/.test(
              attribute.name,
            ),
          )
          .map((attribute) => attribute.value),
      );
      // textContent includes the hidden error, success and consent copy too.
      return [document.title, document.body.textContent ?? '', ...attributes].join('\n');
    });
    const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const leaked = english.filter((value) =>
      new RegExp(`(?<![\\p{L}])${escape(value)}(?![\\p{L}])`, 'u').test(rendered),
    );
    expect(leaked).toEqual([]);
  });

  test('has no horizontal overflow and every button keeps its label inside', async ({ page }) => {
    await settle(page, '/pt-br/');
    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      clipped: [...document.querySelectorAll<HTMLElement>('.btn, header a')]
        // Visible controls only (the skip link is sr-only until focused).
        .filter((element) => element.offsetParent !== null && !element.matches('.sr-only'))
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return (
            element.scrollWidth > element.clientWidth + 1 ||
            rect.right > document.documentElement.clientWidth
          );
        })
        .map((element) => element.textContent?.trim()),
    }));
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
    expect(layout.clipped).toEqual([]);
  });

  test('the header keeps the logo and the call-to-action on one row', async ({ page }) => {
    await settle(page, '/pt-br/');
    const nav = page.locator('header nav');
    const logo = (await nav.getByRole('link', { name: '<innovacode/>' }).boundingBox())!;
    const cta = (await nav.getByRole('link', { name: pt['nav.bookCall'] }).boundingBox())!;
    expect(Math.abs(logo.y + logo.height / 2 - (cta.y + cta.height / 2))).toBeLessThanOrEqual(2);
  });
});

test.describe('hreflang and canonical', () => {
  for (const { path, lang, og, ogAlternate, strings } of pages) {
    test(`${path} links itself as canonical and lists en, pt-BR and x-default`, async ({
      page,
    }) => {
      await page.goto(path);
      const head = page.locator('head');
      await expect(head.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `${ORIGIN}${path}`,
      );
      await expect(head.locator('meta[property="og:url"]')).toHaveAttribute(
        'content',
        `${ORIGIN}${path}`,
      );
      const alternates = await head
        .locator('link[rel="alternate"][hreflang]')
        .evaluateAll((links) =>
          links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
        );
      expect(alternates).toEqual([
        ['en', `${ORIGIN}/`],
        ['pt-BR', `${ORIGIN}/pt-br/`],
        ['x-default', `${ORIGIN}/`],
      ]);
      await expect(head.locator('meta[property="og:locale"]')).toHaveAttribute('content', og);
      await expect(head.locator('meta[property="og:locale:alternate"]')).toHaveAttribute(
        'content',
        ogAlternate,
      );
      await expect(head.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        strings['meta.description'],
      );
      const [jsonLd] = await page.locator('script[type="application/ld+json"]').allTextContents();
      const graph = (JSON.parse(jsonLd) as { '@graph': Record<string, unknown>[] })['@graph'];
      expect(graph.find((node) => node['@type'] === 'WebPage')).toMatchObject({
        url: `${ORIGIN}${path}`,
        inLanguage: lang,
      });
      expect(graph.find((node) => node['@type'] === 'WebSite')).toMatchObject({
        inLanguage: ['en', 'pt-BR'],
      });
    });
  }

  test('the 404 page has no alternates and links to both home pages', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('head link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.locator('main [lang="pt-BR"]').first()).toContainText(pt['notFound.title']);
    await expect(page.getByRole('link', { name: en['notFound.home'] })).toHaveAttribute(
      'href',
      '/',
    );
    const portuguese = page.getByRole('link', { name: pt['notFound.home'] });
    await expect(portuguese).toHaveAttribute('href', '/pt-br/');
    await expect(portuguese).toHaveAttribute('lang', 'pt-BR');
  });
});

test.describe('language switcher', () => {
  test('goes EN → PT → EN on the same page', async ({ page }) => {
    await settle(page, '/');
    const toPt = switcher(page);
    await expect(toPt).toHaveText('PT');
    await expect(toPt).toHaveAccessibleName('PT, Ler em português');
    await expect(toPt).toHaveAttribute('hreflang', 'pt-BR');
    await expect(toPt).toHaveAttribute('lang', 'pt-BR');
    await expect(toPt).toHaveAttribute('href', '/pt-br/');
    const box = (await toPt.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);

    await toPt.click();
    await expect(page).toHaveURL(/\/pt-br\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');

    const toEn = switcher(page);
    await expect(toEn).toHaveText('EN');
    await expect(toEn).toHaveAccessibleName('EN, Read in English');
    await expect(toEn).toHaveAttribute('hreflang', 'en');
    await expect(toEn).toHaveAttribute('lang', 'en');
    await toEn.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page).not.toHaveURL(/pt-br/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('is reachable and operable by keyboard', async ({ page, browserName }) => {
    const keys = tabKeys(browserName);
    await settle(page, '/');
    const target = switcher(page);
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press(keys.next);
      if (await target.evaluate((element) => element === document.activeElement)) break;
    }
    await expect(target).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/pt-br\/$/);
  });

  test('switching language does not replay the intro', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => document.documentElement.dataset.introState === 'done', null, {
      timeout: 5_000,
    });
    await recordIntroStates(page);
    await switcher(page).click();
    await expect(page).toHaveURL(/\/pt-br\/$/);
    await expect(page.locator('html')).toHaveAttribute('data-intro-state', 'done');
    await page.waitForLoadState('load');
    expect(
      await page.evaluate(() => (window as unknown as { __introStates?: string[] }).__introStates),
    ).toEqual(['done']);
    await expect(page.locator('html')).not.toHaveClass(/intro-/);
  });
});

test.describe('Portuguese contact form', () => {
  const fields = {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    message: 'Queremos colocar uma funcionalidade com LLM em produção.',
  };

  async function fill(page: Page): Promise<void> {
    await page.locator('#contact-name').fill(fields.name);
    await page.locator('#contact-email').fill(fields.email);
    await page.locator('#contact-message').fill(fields.message);
  }

  test('shows Portuguese validation messages', async ({ page }) => {
    const calls = await mockFormspree(page);
    await settle(page, '/pt-br/');
    await expect(page.getByTestId('contact-submit')).toHaveText(pt['contact.send']);
    await expect(page.getByTestId('contact-notice')).toHaveText(pt['contact.notice']);
    await page.getByTestId('contact-submit').click();
    await expect(page.locator('#contact-name-error')).toHaveText(pt['contact.error.name-required']);
    await expect(page.locator('#contact-email-error')).toHaveText(
      pt['contact.error.email-required'],
    );
    await expect(page.locator('#contact-message-error')).toHaveText(
      pt['contact.error.message-too-short'],
    );
    await page.locator('#contact-email').fill('ada@');
    await page.getByTestId('contact-submit').click();
    await expect(page.locator('#contact-email-error')).toHaveText(
      pt['contact.error.email-invalid'],
    );
    expect(calls).toHaveLength(0);
  });

  test('shows the Portuguese sending label and server error', async ({ page }) => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    await mockFormspree(page, async (route) => {
      await gate;
      await route.fulfill({ status: 500, body: '{}' });
    });
    await settle(page, '/pt-br/');
    await fill(page);
    await page.getByTestId('contact-submit').click();
    await expect(page.getByTestId('contact-submit')).toHaveText(pt['contact.sending']);
    release();
    const shown = page.getByRole('alert').locator('[data-contact-error]:visible');
    await expect(shown).toContainText(pt['contact.failure.server']);
    await expect(page.getByTestId('contact-submit')).toHaveText(pt['contact.send']);
  });

  test('shows the Portuguese unknown-outcome error', async ({ page }) => {
    await mockFormspree(page, (route) => route.abort('failed'));
    await settle(page, '/pt-br/');
    await fill(page);
    await page.getByTestId('contact-submit').click();
    const shown = page.getByRole('alert').locator('[data-contact-error]:visible');
    await expect(shown).toContainText(pt['contact.failure.unknown']);
  });

  test('shows the Portuguese success message', async ({ page }) => {
    const calls = await mockFormspree(page);
    await settle(page, '/pt-br/');
    await fill(page);
    await page.getByTestId('contact-submit').click();
    const status = page.getByRole('status');
    await expect(status).toBeFocused();
    await expect(status).toContainText(
      `${pt['contact.success.mark']} ${pt['contact.success.body']}`,
    );
    expect(calls).toHaveLength(1);
  });
});

test.describe('Portuguese consent banner', () => {
  function banner(page: Page): Locator {
    return page.getByRole('region', { name: pt['consent.label'] });
  }

  test('is in Portuguese and the choice is shared with the English page', async ({ page }) => {
    const calls = await mockAnalytics(page);
    await settle(page, '/pt-br/');
    await expect(banner(page)).toBeVisible();
    await expect(banner(page)).toContainText(pt['consent.text']);
    await expect(banner(page).getByRole('button', { name: pt['consent.decline'] })).toBeVisible();
    await banner(page).getByRole('button', { name: pt['consent.accept'] }).click();
    await expect(banner(page)).toBeHidden();
    await expect.poll(() => calls.length).toBe(1);

    await settle(page, '/');
    await expect(page.getByRole('region', { name: en['consent.label'] })).toBeHidden();
    await expect(
      page.locator('footer').getByRole('button', { name: en['footer.privacy'] }),
    ).toBeVisible();
  });

  test('leaves the headline uncovered and the CTA clickable', async ({ page }) => {
    await mockAnalytics(page);
    await settle(page, '/pt-br/');
    await expect(banner(page)).toBeVisible();
    const bar = (await banner(page).boundingBox())!;
    const cta = page.locator('#top').getByRole('link', { name: pt['hero.start'] });
    const overlaps = (other: { x: number; y: number; width: number; height: number }) =>
      bar.x < other.x + other.width &&
      other.x < bar.x + bar.width &&
      bar.y < other.y + other.height &&
      other.y < bar.y + bar.height;
    expect(overlaps((await page.locator('#top h1').boundingBox())!), 'covers the h1').toBe(false);
    expect(overlaps((await cta.boundingBox())!), 'covers the CTA').toBe(false);
    await cta.click({ trial: true, timeout: 2_000 });
  });

  test('keeps the footer reachable above the banner', async ({ page }) => {
    await mockAnalytics(page);
    await settle(page, '/pt-br/');
    await expect(banner(page)).toBeVisible();
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
    );
    const privacy = page.locator('footer').getByRole('link', { name: 'GitHub' });
    const linkBox = (await privacy.boundingBox())!;
    const barBox = (await banner(page).boundingBox())!;
    expect(linkBox.y + linkBox.height).toBeLessThanOrEqual(barBox.y);
  });
});
