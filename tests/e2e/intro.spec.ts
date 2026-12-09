import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test';

type Box = { x: number; y: number; width: number; height: number };
type Boxes = Record<'open' | 'close' | 'wordmark', Box>;

const ids = { open: 'bracket-open', close: 'bracket-close', wordmark: 'wordmark' } as const;

declare global {
  interface Window {
    __introLog?: { state: string; at: number }[];
  }
}

/** Records every data-intro-state value on <html>, with its time since navigation start. */
async function recordStates(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const log: { state: string; at: number }[] = [];
    window.__introLog = log;
    new MutationObserver(() => {
      const state = document.documentElement?.getAttribute('data-intro-state');
      if (state && log.at(-1)?.state !== state) log.push({ state, at: performance.now() });
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-intro-state'],
    });
  });
}

function waitForState(page: Page, state: string, timeout = 5_000) {
  return page.waitForFunction(
    (expected) => document.documentElement.dataset.introState === expected,
    state,
    { timeout, polling: 'raf' },
  );
}

function introAnimationCount(page: Page): Promise<number> {
  return page.evaluate(() => {
    const logo = document.querySelector('[data-testid="intro-logo"]');
    return document.getAnimations().filter((animation) => {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
      return Boolean(target && logo?.contains(target));
    }).length;
  });
}

async function boxes(page: Page): Promise<Boxes> {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate((testIds) => {
    const read = (id: string) => {
      const rect = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    return {
      open: read(testIds.open),
      close: read(testIds.close),
      wordmark: read(testIds.wordmark),
    };
  }, ids);
}

function expectSameBox(actual: Box, expected: Box): void {
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(actual[key] - expected[key]), key).toBeLessThanOrEqual(1);
  }
}

function gap(value: Boxes): number {
  return value.close.x - (value.open.x + value.open.width);
}

/** Final layout as rendered with reduced motion, in a fresh context with the project's device settings. */
async function finalBoxes(
  browser: Browser,
  contextOptions: BrowserContextOptions,
  extra: BrowserContextOptions,
): Promise<Boxes> {
  const context = await browser.newContext({ ...contextOptions, ...extra });
  const page = await context.newPage();
  await page.goto('/');
  const result = await boxes(page);
  await context.close();
  return result;
}

test.describe('logo intro', () => {
  test('the declared intro timeline ends within 2s', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, 'playing');
    const end = await page.evaluate(() => {
      const logo = document.querySelector('[data-testid="intro-logo"]');
      const ends = document
        .getAnimations()
        .filter((animation) => {
          const target =
            animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
          return Boolean(target && logo?.contains(target));
        })
        .map((animation) => Number(animation.effect?.getComputedTiming().endTime ?? 0));
      return { count: ends.length, max: Math.max(0, ...ends) };
    });
    expect(end.count, 'intro animations are running').toBeGreaterThan(0);
    expect(end.max, 'last intro animation ends by 2s').toBeLessThanOrEqual(2_000);
  });

  test('first visit plays pending → playing → done and lands on the final layout', async ({
    page,
    browser,
    contextOptions,
    viewport,
  }) => {
    await recordStates(page);
    await page.goto('/');
    await waitForState(page, 'done');

    const log = await page.evaluate(() => window.__introLog ?? []);
    expect(log.map((entry) => entry.state)).toEqual(['pending', 'playing', 'done']);
    const playing = log[1].at;
    const done = log[2].at;
    // Wall-clock bounds are loose on purpose: parallel workers delay frames. The 2s budget
    // (docs/intro-animation.md) is asserted on the declared timeline in the previous test.
    expect(done, 'done within 3.5s of navigation').toBeLessThanOrEqual(3_500);
    expect(done - playing, 'intro ends near its timeline').toBeLessThanOrEqual(2_600);
    expect(done - playing, 'intro actually animated').toBeGreaterThan(1_500);

    expect(await introAnimationCount(page)).toBe(0);
    await expect(page.locator('html')).not.toHaveClass(/intro-/);
    expect(await page.evaluate(() => sessionStorage.getItem('ic:intro'))).not.toBeNull();

    const wordmark = page.getByTestId('wordmark');
    await expect(wordmark).toHaveCSS('opacity', '1');
    expect(await wordmark.evaluate((el) => getComputedStyle(el).clipPath)).toMatch(
      /^(none|inset\(0(px)?\))$/,
    );
    await expect(page.getByTestId('intro-cursor')).toBeHidden();

    const expected = await finalBoxes(
      browser,
      { ...contextOptions, viewport },
      {
        reducedMotion: 'reduce',
      },
    );
    const actual = await boxes(page);
    expectSameBox(actual.open, expected.open);
    expectSameBox(actual.close, expected.close);
    expectSameBox(actual.wordmark, expected.wordmark);
  });

  test('mid-animation the brackets are closer together than at the end', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, 'playing');
    const mid = await page.evaluate(() => {
      document.getAnimations().forEach((animation) => {
        animation.pause();
        animation.currentTime = 1_200;
      });
      const open = document.querySelector('[data-testid="bracket-open"]')!.getBoundingClientRect();
      const close = document
        .querySelector('[data-testid="bracket-close"]')!
        .getBoundingClientRect();
      return close.x - open.right;
    });
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
    await waitForState(page, 'done');
    const final = gap(await boxes(page));
    expect(mid).toBeLessThan(final - 10);
  });

  test('headline and CTAs are visible while the intro plays', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, 'playing');
    const h1 = page.locator('h1');
    const cta = page.getByRole('link', { name: 'Start a project' });
    await expect(h1).toBeVisible();
    await expect(h1).toBeInViewport();
    await expect(cta).toBeVisible();
    await expect(cta).toBeInViewport();
    await expect(page.locator('html')).toHaveAttribute('data-intro-state', 'playing');
  });

  test('reduced motion is done at load with no intro animation', async ({
    browser,
    contextOptions,
    viewport,
  }) => {
    const context = await browser.newContext({
      ...contextOptions,
      viewport,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-intro-state', 'done');
    expect(await introAnimationCount(page)).toBe(0);
    await page.waitForLoadState('load');
    expect(await introAnimationCount(page)).toBe(0);
    await expect(page.locator('html')).not.toHaveClass(/intro-/);
    await context.close();
  });

  test('a reload in the same session plays the intro again', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, 'done');
    await recordStates(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForState(page, 'done');
    expect(
      (await page.evaluate(() => window.__introLog ?? [])).map((entry) => entry.state),
    ).toEqual(['pending', 'playing', 'done']);
  });

  test('switching language in the same session skips the intro', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, 'done');
    await recordStates(page);
    await page.getByTestId('lang-switch').click();
    await page.waitForURL('**/pt-br/');
    await expect(page.locator('html')).toHaveAttribute('data-intro-state', 'done');
    await page.waitForLoadState('load');
    expect(await introAnimationCount(page)).toBe(0);
    expect(
      (await page.evaluate(() => window.__introLog ?? [])).map((entry) => entry.state),
    ).toEqual(['done']);
  });

  const skips: { name: string; trigger: (page: Page) => Promise<void> }[] = [
    { name: 'keydown', trigger: (page) => page.keyboard.press('Shift') },
    {
      name: 'pointerdown',
      trigger: async (page) => {
        const box = (await page.locator('h1').boundingBox())!;
        await page.mouse.click(box.x + 4, box.y + 4);
      },
    },
    { name: 'wheel', trigger: (page) => page.mouse.wheel(0, 40) },
  ];

  for (const { name, trigger } of skips) {
    test(`${name} during the intro jumps to the final state`, async ({ page }) => {
      await recordStates(page);
      await page.goto('/');
      await waitForState(page, 'playing');
      const triggeredAt = await page.evaluate(() => performance.now());
      await trigger(page);
      await waitForState(page, 'done', 1_000);
      const log = await page.evaluate(() => window.__introLog ?? []);
      expect(log.map((entry) => entry.state)).toEqual(['pending', 'playing', 'done']);
      const [, playing, done] = log;
      // The natural end is ~1.9s after playing starts; a skip must land well before it.
      expect(done.at - triggeredAt, 'done soon after the trigger').toBeLessThan(1_000);
      expect(done.at - playing.at, 'done before the natural end').toBeLessThan(1_800);
      expect(await introAnimationCount(page)).toBe(0);
    });
  }

  test('a blocked intro controller still ends in the final layout', async ({
    page,
    browser,
    contextOptions,
    viewport,
  }) => {
    await recordStates(page);
    await page.route('**/_astro/LogoIntro*', (route) => route.abort('blockedbyclient'));
    await page.goto('/');
    await waitForState(page, 'done', 4_000);
    expect(
      (await page.evaluate(() => window.__introLog ?? [])).map((entry) => entry.state),
    ).toEqual(['pending', 'done']);
    await expect(page.locator('html')).not.toHaveClass(/intro-/);
    await expect(page.getByTestId('intro-cursor')).toBeHidden();

    const expected = await finalBoxes(
      browser,
      { ...contextOptions, viewport },
      { reducedMotion: 'reduce' },
    );
    const actual = await boxes(page);
    expectSameBox(actual.open, expected.open);
    expectSameBox(actual.close, expected.close);
    expectSameBox(actual.wordmark, expected.wordmark);
  });

  test('without JavaScript the logo renders in its final layout', async ({
    browser,
    contextOptions,
    viewport,
  }) => {
    const settings = { ...contextOptions, viewport };
    const expected = await finalBoxes(browser, settings, { reducedMotion: 'reduce' });
    const context = await browser.newContext({ ...settings, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByTestId('intro-cursor')).toBeHidden();
    await expect(page.locator('html')).not.toHaveClass(/intro-/);
    const actual = await page.evaluate((testIds) => {
      const read = (id: string) => {
        const rect = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      };
      return {
        open: read(testIds.open),
        close: read(testIds.close),
        wordmark: read(testIds.wordmark),
      };
    }, ids);
    expectSameBox(actual.open, expected.open);
    expectSameBox(actual.close, expected.close);
    expectSameBox(actual.wordmark, expected.wordmark);
    await context.close();
  });

  test('logo has one accessible name and the page has one h1', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('img', { name: 'InnovaCode' })).toHaveCount(1);
    await expect(page.getByRole('img', { name: 'InnovaCode' })).toHaveAttribute(
      'data-testid',
      'intro-logo',
    );
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('[data-testid="intro-logo"] title')).toHaveCount(0);
  });

  test('the intro logo carries the aurora bar and the burst glow', async ({ page }) => {
    await page.goto('/');
    const logo = page.getByTestId('intro-logo');
    await expect(logo.locator('[data-testid="intro-bar"]')).toHaveAttribute('fill', /^url\(#/);
    await expect(logo.locator('linearGradient stop')).toHaveCount(4);
    await expect(logo.getByTestId('intro-burst')).toHaveAttribute('aria-hidden', 'true');
  });
});
