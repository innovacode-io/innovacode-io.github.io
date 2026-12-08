import { afterEach, describe, expect, it, vi } from 'vitest';
import { INTRO_BOOT_SNIPPET, INTRO_KEY, shouldPlayIntro } from '../../src/lib/intro';

interface FakeEnv {
  reducedMotion: boolean;
  storage: 'empty' | 'played' | 'throws';
}

interface BootResult {
  classes: string[];
  state: string | null;
}

interface FakeRoot {
  classes: Set<string>;
  attributes: Map<string, string>;
}

function bootSnippet({ reducedMotion, storage }: FakeEnv): FakeRoot {
  const classes = new Set<string>();
  const attributes = new Map<string, string>();
  const documentElement = {
    classList: {
      add: (name: string) => classes.add(name),
      remove: (name: string) => classes.delete(name),
      contains: (name: string) => classes.has(name),
    },
    setAttribute: (name: string, value: string) => attributes.set(name, value),
  };
  const fakeWindow = {
    matchMedia: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') && reducedMotion,
    }),
    get sessionStorage() {
      if (storage === 'throws') throw new Error('SecurityError');
      return {
        getItem: (key: string) => (storage === 'played' && key === INTRO_KEY ? '1' : null),
      };
    },
  };
  const run = new Function(
    'window',
    'document',
    'sessionStorage',
    'matchMedia',
    INTRO_BOOT_SNIPPET,
  );
  const sessionStorageProxy = {
    getItem: (key: string) => fakeWindow.sessionStorage.getItem(key),
  };
  run(fakeWindow, { documentElement }, sessionStorageProxy, fakeWindow.matchMedia);
  return { classes, attributes };
}

function snapshot({ classes, attributes }: FakeRoot): BootResult {
  return { classes: [...classes], state: attributes.get('data-intro-state') ?? null };
}

function runSnippet(env: FakeEnv): BootResult {
  return snapshot(bootSnippet(env));
}

describe('shouldPlayIntro', () => {
  it.each([
    { reducedMotion: false, alreadyPlayed: false, expected: true },
    { reducedMotion: true, alreadyPlayed: false, expected: false },
    { reducedMotion: false, alreadyPlayed: true, expected: false },
    { reducedMotion: true, alreadyPlayed: true, expected: false },
  ])(
    'reducedMotion=$reducedMotion alreadyPlayed=$alreadyPlayed → $expected',
    ({ reducedMotion, alreadyPlayed, expected }) => {
      expect(shouldPlayIntro({ reducedMotion, alreadyPlayed })).toBe(expected);
    },
  );
});

describe('INTRO_BOOT_SNIPPET', () => {
  it('uses the ic:intro session key', () => {
    expect(INTRO_KEY).toBe('ic:intro');
    expect(INTRO_BOOT_SNIPPET).toContain(INTRO_KEY);
  });

  it('is valid JavaScript under 600 bytes', () => {
    expect(() => new Function(INTRO_BOOT_SNIPPET)).not.toThrow();
    expect(new TextEncoder().encode(INTRO_BOOT_SNIPPET).length).toBeLessThan(600);
  });

  it('marks the intro pending on a first visit with motion allowed', () => {
    expect(runSnippet({ reducedMotion: false, storage: 'empty' })).toEqual({
      classes: ['intro-pending'],
      state: 'pending',
    });
  });

  it.each([
    { reducedMotion: true, storage: 'empty' },
    { reducedMotion: false, storage: 'played' },
    { reducedMotion: true, storage: 'played' },
  ] as const)('is done at once when reducedMotion=$reducedMotion storage=$storage', (env) => {
    expect(runSnippet(env)).toEqual({ classes: [], state: 'done' });
  });

  it('still plays when sessionStorage throws', () => {
    expect(runSnippet({ reducedMotion: false, storage: 'throws' })).toEqual({
      classes: ['intro-pending'],
      state: 'pending',
    });
  });

  describe('fallback when the controller never runs', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('drops intro-pending and marks done after 3s', () => {
      vi.useFakeTimers();
      const root = bootSnippet({ reducedMotion: false, storage: 'empty' });
      vi.advanceTimersByTime(2_999);
      expect(snapshot(root)).toEqual({ classes: ['intro-pending'], state: 'pending' });
      vi.advanceTimersByTime(1);
      expect(snapshot(root)).toEqual({ classes: [], state: 'done' });
    });

    it('leaves a playing intro alone', () => {
      vi.useFakeTimers();
      const root = bootSnippet({ reducedMotion: false, storage: 'empty' });
      // What the controller does when it starts.
      root.classes.delete('intro-pending');
      root.classes.add('intro-playing');
      root.attributes.set('data-intro-state', 'playing');
      vi.advanceTimersByTime(5_000);
      expect(snapshot(root)).toEqual({ classes: ['intro-playing'], state: 'playing' });
    });

    it('schedules nothing when the intro is skipped at boot', () => {
      vi.useFakeTimers();
      bootSnippet({ reducedMotion: true, storage: 'empty' });
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
