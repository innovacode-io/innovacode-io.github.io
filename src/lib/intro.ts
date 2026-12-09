/** sessionStorage key set when the intro has played in this browser session. */
export const INTRO_KEY = 'ic:intro';

export interface IntroConditions {
  reducedMotion: boolean;
  alreadyPlayed: boolean;
  /** The page was opened with the browser's reload (performance navigation type `reload`). */
  isReload: boolean;
}

/**
 * The intro plays on the first visit of a session and on every reload, never with reduced motion.
 * Switching language, coming back from another page, or back and forward do not replay it.
 */
export function shouldPlayIntro({
  reducedMotion,
  alreadyPlayed,
  isReload,
}: IntroConditions): boolean {
  return !reducedMotion && (isReload || !alreadyPlayed);
}

/**
 * Inline <head> script that runs before first paint and mirrors shouldPlayIntro.
 * It is the only inline script on the site; its SHA-256 goes into the CSP, so any edit changes the hash.
 * An unreadable sessionStorage counts as "not played yet"; a missing navigation entry as "not a reload".
 * Fallback: if the controller has not swapped `intro-pending` for `intro-playing` within
 * INTRO_FALLBACK_MS (module blocked or failed), the logo is shown in its final state.
 */
export const INTRO_FALLBACK_MS = 3_000;

export const INTRO_BOOT_SNIPPET =
  `(function(){var e=document.documentElement,c=e.classList,s='data-intro-state',r=false,` +
  `p=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;` +
  `try{r=performance.getEntriesByType('navigation')[0].type=='reload'}catch(x){}` +
  `try{if(!r&&sessionStorage.getItem('${INTRO_KEY}'))p=false}catch(x){}` +
  `if(p){c.add('intro-pending');setTimeout(function(){` +
  `if(c.contains('intro-pending')){c.remove('intro-pending');e.setAttribute(s,'done')}},${INTRO_FALLBACK_MS})}` +
  `e.setAttribute(s,p?'pending':'done')})()`;
