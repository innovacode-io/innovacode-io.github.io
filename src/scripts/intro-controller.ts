import { INTRO_KEY } from '../lib/intro';

const SKIP_EVENTS = ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const;
const SAFETY_TIMEOUT_MS = 2_500;

function introAnimations(logo: Element): Animation[] {
  return document.getAnimations().filter((animation) => {
    const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
    return target !== null && logo.contains(target);
  });
}

function markDone(root: HTMLElement): void {
  root.classList.remove('intro-pending', 'intro-playing');
  root.dataset.introState = 'done';
}

/**
 * Plays the logo intro when the boot snippet marked it pending (see docs/intro-animation.md).
 * Swapping `intro-pending` for `intro-playing` starts the CSS keyframes; skip triggers finish them.
 */
export function runIntro(): void {
  const root = document.documentElement;
  const logo = document.querySelector('[data-testid="intro-logo"]');
  if (!logo || !root.classList.contains('intro-pending')) {
    markDone(root);
    return;
  }

  root.classList.replace('intro-pending', 'intro-playing');
  root.dataset.introState = 'playing';
  try {
    sessionStorage.setItem(INTRO_KEY, '1');
  } catch {
    // Storage unavailable: the intro simply plays again next time.
  }

  // getAnimations() flushes styles, so the keyframes started by the class swap are included.
  const animations = introAnimations(logo);
  const skip = (): void => animations.forEach((animation) => animation.finish());
  let timer = 0;
  const end = (): void => {
    if (root.dataset.introState === 'done') return;
    window.clearTimeout(timer);
    SKIP_EVENTS.forEach((type) => window.removeEventListener(type, skip));
    markDone(root);
  };

  SKIP_EVENTS.forEach((type) => window.addEventListener(type, skip, { once: true, passive: true }));
  timer = window.setTimeout(end, SAFETY_TIMEOUT_MS);
  Promise.all(animations.map((animation) => animation.finished)).then(end, end);
}
