import { expect, test, type Page } from '@playwright/test';
import { tabKeys } from './keyboard';

/** Finishes the logo intro so the page is in its settled final state (same as a11y.spec.ts). */
async function settle(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
  await page.waitForFunction(() => document.documentElement.dataset.introState === 'done');
}

test.describe('landing page', () => {
  test('renders hero, services, work, about, contact and footer in order', async ({ page }) => {
    await settle(page);
    const order = await page.evaluate(() => {
      const main = document.querySelector('main#main');
      const ids = [...(main?.querySelectorAll(':scope > section') ?? [])].map(
        (section) => section.id,
      );
      const footer = document.querySelector('body footer');
      const footerAfterMain = Boolean(
        main && footer && main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      return { ids, footerAfterMain };
    });
    expect(order.ids).toEqual(['top', 'services', 'work', 'about', 'contact']);
    expect(order.footerAfterMain).toBe(true);
    await expect(page.locator('#top h1')).toHaveCount(1);
  });

  test('shows the services, engagement models and process', async ({ page }) => {
    await settle(page);
    await expect(page.locator('#services article')).toHaveCount(4);
    await expect(page.locator('#work article')).toHaveCount(3);
    await expect(page.locator('#work')).toContainText('understand');
    await expect(page.locator('#work')).toContainText('hand over');
    await expect(page.locator('#about li')).toHaveCount(3);
    await expect(page.locator('#about h3').first()).toHaveText('No account managers');
    await expect(page.locator('#contact h2')).toHaveText('Tell us what you are building.');
    await expect(page.locator('footer')).toContainText(
      `© ${new Date().getFullYear()} InnovaCode · Brazil · Working worldwide`,
    );
  });

  const links: { name: string; scope: string; target: string }[] = [
    { name: 'Services', scope: 'header nav', target: '#services' },
    { name: 'How we work', scope: 'header nav', target: '#work' },
    { name: 'About', scope: 'header nav', target: '#about' },
    { name: 'Book a call', scope: 'header nav', target: '#contact' },
    { name: 'Start a project', scope: '#top', target: '#contact' },
    { name: 'See services', scope: '#top', target: '#services' },
  ];

  for (const { name, scope, target } of links) {
    test(`"${name}" scrolls ${target} into view`, async ({ page }) => {
      await settle(page);
      const link = page.locator(scope).getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', target);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${target}$`));
      await expect(page.locator(target)).toBeInViewport();
    });
  }

  test('every in-page anchor resolves to an existing id', async ({ page }) => {
    await settle(page);
    const missing = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
        .map((anchor) => anchor.getAttribute('href')!.slice(1))
        .filter((id) => !document.getElementById(id)),
    );
    expect(missing).toEqual([]);
  });

  test('the skip link is the first tab stop and moves focus to main', async ({
    page,
    browserName,
  }) => {
    await settle(page);
    await page.keyboard.press(tabKeys(browserName).next);
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await expect(skip).toHaveAttribute('href', '#main');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator('main#main')).toBeFocused();
    await expect(page.locator('main#main')).toBeInViewport();
  });

  test('has one h1 and no skipped heading levels', async ({ page }) => {
    await settle(page);
    const levels = await page.evaluate(() =>
      [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) =>
        Number(heading.tagName.slice(1)),
      ),
    );
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    const skipped = levels.filter((level, index) => index > 0 && level > levels[index - 1] + 1);
    expect(skipped).toEqual([]);
  });

  test('has no horizontal scroll', async ({ page }) => {
    await settle(page);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('external links carry rel="noopener"', async ({ page }) => {
    await settle(page);
    const external = page.locator('a[href^="http"]');
    expect(await external.count()).toBeGreaterThan(0);
    const unsafe = await external.evaluateAll((anchors) =>
      anchors
        .filter((anchor) => !(anchor.getAttribute('rel') ?? '').split(/\s+/).includes('noopener'))
        .map((anchor) => anchor.getAttribute('href')),
    );
    expect(unsafe).toEqual([]);
  });

  test('a focused nav link shows a visible focus ring', async ({ page, browserName }) => {
    await settle(page);
    const services = page.locator('header nav').getByRole('link', { name: 'Services' });
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press(tabKeys(browserName).next);
      if (await services.evaluate((element) => element === document.activeElement)) break;
    }
    await expect(services).toBeFocused();
    const outline = await services.evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
    });
    expect(outline.style).not.toBe('none');
    expect(outline.width).toBeGreaterThan(0);
  });

  test('the header shows the logo artwork, not text', async ({ page, isMobile }) => {
    await settle(page);
    const home = page.locator('header nav').getByRole('link', { name: 'InnovaCode' });
    await expect(home).toHaveAttribute('href', '#top');
    const mark = home.locator('svg');
    await expect(mark).toHaveAttribute('viewBox', '150 280 2690 430');
    await expect(mark).toHaveAttribute('aria-hidden', 'true');
    // Phones use a 16px wordmark so the theme toggle fits on the first row (docs/theme.md).
    expect((await mark.boundingBox())!.height).toBeGreaterThanOrEqual(isMobile ? 16 : 20);
    await expect(home).not.toContainText('innovacode');
  });

  test('buttons are pills with hover and press feedback', async ({ page }) => {
    await settle(page);
    const styles = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.btn')]
        .filter((element) => element.offsetParent !== null)
        .map((element) => {
          const style = getComputedStyle(element);
          return {
            label: element.textContent?.trim(),
            radius: parseFloat(style.borderTopLeftRadius),
            transition: style.transitionProperty,
          };
        }),
    );
    expect(styles.length).toBeGreaterThan(0);
    for (const style of styles) {
      expect(style.radius, style.label).toBeGreaterThanOrEqual(20);
      expect(style.transition, style.label).toContain('transform');
    }
  });

  test('the send button spans the form on mobile only', async ({ page }) => {
    await settle(page);
    const submit = page.getByTestId('contact-submit');
    const form = page.locator('#contact form');
    const [button, container] = [(await submit.boundingBox())!, (await form.boundingBox())!];
    const mobile = (page.viewportSize()?.width ?? 0) < 768;
    if (mobile) {
      expect(Math.abs(button.width - container.width)).toBeLessThanOrEqual(1);
    } else {
      expect(button.width).toBeLessThan(container.width / 2);
    }
  });

  test('name, email and company fill the row like the message, name widest', async ({ page }) => {
    await settle(page);
    const box = async (id: string) => (await page.locator(`#${id}`).boundingBox())!;
    const [name, email, company, message] = await Promise.all(
      ['contact-name', 'contact-email', 'contact-company', 'contact-message'].map(box),
    );
    const right = (b: { x: number; width: number }) => b.x + b.width;
    if ((page.viewportSize()?.width ?? 0) < 768) {
      for (const field of [name, email, company]) {
        expect(Math.abs(field.x - message.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(field.width - message.width)).toBeLessThanOrEqual(1);
      }
      return;
    }
    expect(Math.abs(name.x - message.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(right(company) - right(message))).toBeLessThanOrEqual(1);
    expect(Math.abs(name.y - company.y)).toBeLessThanOrEqual(1);
    expect(name.width).toBeGreaterThan(email.width);
    expect(email.width).toBeGreaterThan(company.width);
  });
});
