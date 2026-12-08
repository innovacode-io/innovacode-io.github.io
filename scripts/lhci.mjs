// Runs Lighthouse CI (lighthouserc.json) against a fresh production-like build in dist/.
// Uses Playwright's bundled Chromium through CHROME_PATH, so no separate Chrome install is needed
// locally or in CI. lhci serves dist/ itself on a random 127.0.0.1 port and closes it when done.
// Chrome keeps its sandbox locally. Only on CI runners (CI set), where the Ubuntu image blocks the
// user namespaces the sandbox needs, is --no-sandbox added, through lhci's env config.
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

/** Fake Formspree id (same as the e2e build): the form renders as in production, nothing is sent. */
const FORM_ID = process.env.PUBLIC_FORMSPREE_FORM_ID || 'testform123';
const chromePath = process.env.CHROME_PATH || chromium.executablePath();

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env: { ...process.env, ...env },
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('npm', ['run', 'build'], { PUBLIC_FORMSPREE_FORM_ID: FORM_ID });
run('npx', ['--no-install', 'lhci', 'autorun', '--config=lighthouserc.json'], {
  CHROME_PATH: chromePath,
  ...(process.env.CI ? { LHCI_COLLECT__SETTINGS__CHROME_FLAGS: '--no-sandbox' } : {}),
});
