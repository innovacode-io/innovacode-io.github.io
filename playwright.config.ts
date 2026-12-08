import { defineConfig, devices } from '@playwright/test';

const port = 4321;
const baseURL = `http://127.0.0.1:${port}`;
/** Second server: a build without PUBLIC_FORMSPREE_FORM_ID, for the contact fallback check. */
const noFormPort = 4322;
const noFormURL = `http://127.0.0.1:${noFormPort}`;
/** Fake Formspree id baked into the e2e build. Tests mock formspree.io (tests/e2e/formspree.ts). */
const testFormId = 'testform123';
const fallbackSpec = /contact-fallback\.spec\.ts$/;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-desktop',
      testIgnore: fallbackSpec,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile-chrome',
      testIgnore: fallbackSpec,
      use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } },
    },
    {
      // Safari engine at the same desktop size as chromium-desktop, so layout assertions compare
      // like with like. Mobile Safari layout is covered by mobile-chrome's 375px viewport.
      name: 'webkit',
      testIgnore: fallbackSpec,
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'no-form-id',
      testMatch: fallbackSpec,
      use: { ...devices['Desktop Chrome'], baseURL: noFormURL },
    },
  ],
  // Playwright starts these one after the other, so the two builds never run concurrently.
  // Each builds first so `npm run test:e2e` works from a clean clone; the build is cheap.
  // scripts/serve-dist.mjs mimics GitHub Pages; `astro preview` detaches when it has no TTY.
  webServer: [
    {
      command: 'npm run build && node scripts/serve-dist.mjs',
      env: { PUBLIC_FORMSPREE_FORM_ID: testFormId, PORT: String(port) },
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run build -- --outDir dist-nofs && node scripts/serve-dist.mjs',
      env: { PUBLIC_FORMSPREE_FORM_ID: '', DIST: 'dist-nofs', PORT: String(noFormPort) },
      url: noFormURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
