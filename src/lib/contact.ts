// Pure contact form logic shared by the enhancement script and the unit tests.
// Contract: docs/contact-form.md.

export type ContactField = 'name' | 'email' | 'message';

export interface ContactFields {
  name: string;
  email: string;
  message: string;
  company?: string;
  /** Honeypot. Humans never see it, so it must stay empty. */
  _gotcha?: string;
}

/**
 * Validation error codes. The page renders one message per code in its own language (data
 * attributes on the form, docs/contact-form.md), so this module stays language-free.
 */
export const CONTACT_ERRORS = [
  'name-required',
  'email-required',
  'email-invalid',
  'message-too-short',
] as const;

export type ContactError = (typeof CONTACT_ERRORS)[number];

export type ContactValidation =
  { ok: true } | { ok: false; errors: Partial<Record<ContactField, ContactError>> };

/**
 * `server`: Formspree answered with a non-2xx status, so the message was definitely not accepted.
 * `unknown`: network failure or timeout; the request may still have arrived.
 */
export type SubmitFailure = 'server' | 'unknown';

export type SubmitResult = { ok: true } | { ok: false; reason: SubmitFailure };

export const MESSAGE_MIN_LENGTH = 20;

/** How long a submit may take before the outcome is reported as unknown. */
export const CONTACT_TIMEOUT_MS = 15_000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORM_ID = /^[A-Za-z0-9]+$/;

/** Returns every invalid field (in form order) with its error code. */
export function validateContact(fields: ContactFields): ContactValidation {
  const errors: Partial<Record<ContactField, ContactError>> = {};
  if (fields.name.trim() === '') errors.name = 'name-required';
  const email = fields.email.trim();
  if (email === '') errors.email = 'email-required';
  else if (!EMAIL.test(email)) errors.email = 'email-invalid';
  if (fields.message.trim().length < MESSAGE_MIN_LENGTH) errors.message = 'message-too-short';
  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors };
}

/** True when a bot filled the hidden `_gotcha` field. */
export function isHoneypotTripped(fields: ContactFields): boolean {
  return (fields._gotcha ?? '') !== '';
}

/** Origin every submit must go to; the enhancement script refuses any other form action. */
export const FORMSPREE_ORIGIN = 'https://formspree.io';

/** Builds the Formspree URL for an id already accepted by `parseFormId`; throws on anything else. */
export function buildEndpoint(id: string): string {
  if (!FORM_ID.test(id)) throw new Error('Invalid Formspree form id');
  return `${FORMSPREE_ORIGIN}/f/${id}`;
}

/** Trims the raw env value; returns null when it is empty or not a plain alphanumeric id. */
export function parseFormId(raw: string | undefined): string | null {
  const id = (raw ?? '').trim();
  return FORM_ID.test(id) ? id : null;
}

/**
 * POSTs the form to Formspree. 2xx → ok, other status → server, thrown fetch or no answer within
 * `timeoutMs` → unknown. The abort signal cancels the request; the race also covers a fetch that
 * ignores it.
 */
export async function submitContact(
  fetchFn: typeof fetch,
  endpoint: string,
  data: FormData,
  timeoutMs: number = CONTACT_TIMEOUT_MS,
): Promise<SubmitResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const signal = timeoutSignal(timeoutMs, (id) => {
      timer = id;
    });
    const timedOut = new Promise<never>((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
    // The race may settle first; a later timeout rejection must not surface as unhandled.
    timedOut.catch(() => {});
    const response = await Promise.race([
      fetchFn(endpoint, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal,
      }),
      timedOut,
    ]);
    return response.ok ? { ok: true } : { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'unknown' };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * `AbortSignal.timeout` where available; otherwise an `AbortController` aborted by `setTimeout`
 * (older Safari). The fallback timer id is handed to `onTimer` so the caller can clear it.
 */
function timeoutSignal(
  timeoutMs: number,
  onTimer: (id: ReturnType<typeof setTimeout>) => void,
): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(timeoutMs);
  const controller = new AbortController();
  onTimer(
    setTimeout(
      () => controller.abort(new DOMException('The operation timed out.', 'TimeoutError')),
      timeoutMs,
    ),
  );
  return controller.signal;
}
