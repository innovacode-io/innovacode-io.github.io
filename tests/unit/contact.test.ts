import { describe, expect, it, vi } from 'vitest';
import {
  buildEndpoint,
  CONTACT_TIMEOUT_MS,
  isHoneypotTripped,
  parseFormId,
  submitContact,
  validateContact,
  type ContactFields,
} from '../../src/lib/contact';

const valid: ContactFields = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  company: '',
  message: 'We need help shipping an LLM feature.',
};

describe('validateContact', () => {
  it('accepts valid fields', () => {
    expect(validateContact(valid)).toEqual({ ok: true });
  });

  it('accepts a message of exactly 20 characters after trimming', () => {
    expect(validateContact({ ...valid, message: `  ${'x'.repeat(20)}  ` })).toEqual({ ok: true });
  });

  it.each([
    ['empty name', { name: '' }, 'name'],
    ['whitespace-only name', { name: '   \t ' }, 'name'],
    ['empty email', { email: '' }, 'email'],
    ['email without @', { email: 'ada.example.com' }, 'email'],
    ['email without domain dot', { email: 'ada@example' }, 'email'],
    ['email without local part', { email: '@example.com' }, 'email'],
    ['email with spaces', { email: 'ada lovelace@example.com' }, 'email'],
    ['email with two @', { email: 'ada@@example.com' }, 'email'],
    ['empty message', { message: '' }, 'message'],
    ['short message', { message: 'Too short.' }, 'message'],
    ['message short after trimming', { message: `   ${'x'.repeat(19)}     ` }, 'message'],
  ] as const)('rejects %s', (_label, patch, field) => {
    const result = validateContact({ ...valid, ...patch });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors)).toEqual([field]);
    expect(result.errors[field]).toMatch(/\S/);
  });

  it('reports every invalid field at once, in form order', () => {
    const result = validateContact({ name: ' ', email: 'nope', message: 'short' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors)).toEqual(['name', 'email', 'message']);
  });

  it('does not require company', () => {
    expect(validateContact({ name: 'A', email: 'a@b.co', message: 'x'.repeat(25) })).toEqual({
      ok: true,
    });
  });
});

describe('isHoneypotTripped', () => {
  it.each([
    [undefined, false],
    ['', false],
    ['spam', true],
    ['   ', true],
  ])('_gotcha=%j → %s', (gotcha, expected) => {
    expect(isHoneypotTripped({ ...valid, _gotcha: gotcha })).toBe(expected);
  });
});

describe('buildEndpoint', () => {
  it('builds the Formspree form URL', () => {
    expect(buildEndpoint('testform123')).toBe('https://formspree.io/f/testform123');
  });

  it.each(['', ' testform123', 'abc/def', '../x', 'id-with-dash', 'https://x.y', 'a?b=c'])(
    'throws on the unparsed id %j',
    (id) => {
      expect(() => buildEndpoint(id)).toThrow();
    },
  );
});

describe('parseFormId', () => {
  it.each([
    ['testform123', 'testform123'],
    ['  xyzABC09  ', 'xyzABC09'],
  ])('accepts %j', (raw, expected) => {
    expect(parseFormId(raw)).toBe(expected);
  });

  it.each([undefined, '', '   ', 'abc/def', 'abc def', '../x', 'id-with-dash', 'https://x.y'])(
    'treats %j as not configured',
    (raw) => {
      expect(parseFormId(raw)).toBeNull();
    },
  );
});

/** Removes `AbortSignal.timeout` (older Safari) and returns a function that puts it back. */
function removeAbortSignalTimeout(): () => void {
  const original = Object.getOwnPropertyDescriptor(AbortSignal, 'timeout');
  Object.defineProperty(AbortSignal, 'timeout', { value: undefined, configurable: true });
  return () => {
    if (original) Object.defineProperty(AbortSignal, 'timeout', original);
  };
}

describe('submitContact', () => {
  const endpoint = 'https://formspree.io/f/testform123';

  function body(): FormData {
    const data = new FormData();
    data.set('name', valid.name);
    data.set('email', valid.email);
    data.set('message', valid.message);
    return data;
  }

  it('POSTs the FormData with Accept: application/json', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
    const data = body();
    await submitContact(fetchFn, endpoint, data);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(endpoint);
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(data);
    expect(new Headers(init?.headers).get('Accept')).toBe('application/json');
  });

  it.each([
    [200, { ok: true }],
    [204, { ok: true }],
    [422, { ok: false, reason: 'server' }],
    [500, { ok: false, reason: 'server' }],
  ])('maps HTTP %i', async (status, expected) => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(status === 204 ? null : '{}', { status }));
    expect(await submitContact(fetchFn, endpoint, body())).toEqual(expected);
  });

  it('maps a rejected fetch to an unknown outcome (the request may have arrived)', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await submitContact(fetchFn, endpoint, body())).toEqual({
      ok: false,
      reason: 'unknown',
    });
  });

  it('passes an abort signal to fetch', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
    await submitContact(fetchFn, endpoint, body());
    expect(fetchFn.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('maps a fetch that honours the signal but never answers to unknown after the timeout', async () => {
    const fetchFn = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );
    expect(await submitContact(fetchFn, endpoint, body(), 20)).toEqual({
      ok: false,
      reason: 'unknown',
    });
  });

  it('gives up on a fetch that ignores the signal and never settles', async () => {
    const fetchFn = vi.fn<typeof fetch>(() => new Promise<Response>(() => {}));
    const started = Date.now();
    expect(await submitContact(fetchFn, endpoint, body(), 20)).toEqual({
      ok: false,
      reason: 'unknown',
    });
    expect(Date.now() - started).toBeLessThan(1_000);
  });

  it('still times out when AbortSignal.timeout is unavailable', async () => {
    const restore = removeAbortSignalTimeout();
    try {
      expect(AbortSignal.timeout).toBeUndefined();
      const fetchFn = vi.fn<typeof fetch>(() => new Promise<Response>(() => {}));
      expect(await submitContact(fetchFn, endpoint, body(), 20)).toEqual({
        ok: false,
        reason: 'unknown',
      });
      expect(fetchFn.mock.calls[0][1]?.signal?.aborted).toBe(true);
    } finally {
      restore();
    }
  });

  it('still answers a fast fetch when AbortSignal.timeout is unavailable', async () => {
    const restore = removeAbortSignalTimeout();
    try {
      const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
      expect(await submitContact(fetchFn, endpoint, body())).toEqual({ ok: true });
    } finally {
      restore();
    }
  });

  it('defaults to a 15s timeout', () => {
    expect(CONTACT_TIMEOUT_MS).toBe(15_000);
  });
});
