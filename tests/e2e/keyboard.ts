/**
 * Keys that move focus through every focusable element, links and buttons included.
 * Safari (WebKit on macOS) only tabs between form fields by default; Option+Tab reaches links and
 * buttons, which is what a Safari keyboard user presses. Chromium tabs through everything.
 */
export function tabKeys(browserName: string): { next: string; previous: string } {
  return browserName === 'webkit' && process.platform === 'darwin'
    ? { next: 'Alt+Tab', previous: 'Alt+Shift+Tab' }
    : { next: 'Tab', previous: 'Shift+Tab' };
}
