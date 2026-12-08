/** sessionStorage key set when the intro has played in this browser session. */
export const INTRO_KEY = 'ic:intro';

export interface IntroConditions {
  reducedMotion: boolean;
  alreadyPlayed: boolean;
}

/** The intro plays only on the first visit of a session, and never with reduced motion. */
export function shouldPlayIntro({ reducedMotion, alreadyPlayed }: IntroConditions): boolean {
  return !reducedMotion && !alreadyPlayed;
}

/**
 * Inline <head> script that runs before first paint and mirrors shouldPlayIntro.
 * It is the only inline script on the site; its SHA-256 goes into the CSP, so any edit changes the hash.
 * An unreadable sessionStorage counts as "not played yet".
 * Fallback: if the controller has not swapped `intro-pending` for `intro-playing` within
 * INTRO_FALLBACK_MS (module blocked or failed), the logo is shown in its final state.
 */
export const INTRO_FALLBACK_MS = 3_000;

export const INTRO_BOOT_SNIPPET =
  `(function(){var e=document.documentElement,c=e.classList,s='data-intro-state',` +
  `p=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;` +
  `try{if(sessionStorage.getItem('${INTRO_KEY}'))p=false}catch(x){}` +
  `if(p){c.add('intro-pending');setTimeout(function(){` +
  `if(c.contains('intro-pending')){c.remove('intro-pending');e.setAttribute(s,'done')}},${INTRO_FALLBACK_MS})}` +
  `e.setAttribute(s,p?'pending':'done')})()`;
