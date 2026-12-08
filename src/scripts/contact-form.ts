// Progressive enhancement for src/components/ContactForm.astro (contract: docs/contact-form.md).
// State machine: idle → submitting → success | error; error → submitting on retry.
// User input is only ever read, never written back into the DOM.
import {
  CONTACT_TIMEOUT_MS,
  FORMSPREE_ORIGIN,
  isHoneypotTripped,
  submitContact,
  validateContact,
  type ContactError,
  type ContactField,
  type ContactFields,
  type SubmitFailure,
  type SubmitResult,
} from '../lib/contact';

const FIELDS: readonly ContactField[] = ['name', 'email', 'message'];

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
}

function readFields(data: FormData): ContactFields {
  return {
    name: text(data, 'name'),
    email: text(data, 'email'),
    company: text(data, 'company'),
    message: text(data, 'message'),
    _gotcha: text(data, '_gotcha'),
  };
}

function describedBy(control: HTMLElement, id: string, on: boolean): void {
  const ids = (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
  const next = on ? [...new Set([...ids, id])] : ids.filter((existing) => existing !== id);
  if (next.length > 0) control.setAttribute('aria-describedby', next.join(' '));
  else control.removeAttribute('aria-describedby');
}

interface Parts {
  root: HTMLElement;
  form: HTMLFormElement;
  button: HTMLButtonElement;
  errorPanels: Record<SubmitFailure, HTMLElement>;
  status: HTMLElement;
  successPanel: HTMLElement;
}

function findParts(root: HTMLElement): Parts | null {
  const form = root.querySelector<HTMLFormElement>('form[data-contact-form]');
  const button = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  const server = root.querySelector<HTMLElement>('[data-contact-error="server"]');
  const unknown = root.querySelector<HTMLElement>('[data-contact-error="unknown"]');
  const status = root.querySelector<HTMLElement>('[role="status"]');
  const successPanel = root.querySelector<HTMLElement>('[data-contact-success]');
  if (!form || !button || !server || !unknown || !status || !successPanel) return null;
  return { root, form, button, errorPanels: { server, unknown }, status, successPanel };
}

function showError({ errorPanels }: Parts, reason: SubmitFailure | null): void {
  for (const [key, panel] of Object.entries(errorPanels)) panel.hidden = key !== reason;
}

/**
 * Request timeout. `data-timeout-ms` on the form overrides the default; nothing in the markup sets
 * it, so it only exists for e2e tests that set it at runtime (docs/contact-form.md).
 */
function timeoutMs(form: HTMLFormElement): number {
  const override = Number(form.dataset.timeoutMs);
  return Number.isInteger(override) && override > 0 ? override : CONTACT_TIMEOUT_MS;
}

/** True only when the form posts to Formspree; any other action is never sent to. */
function postsToFormspree(form: HTMLFormElement): boolean {
  try {
    return new URL(form.action).origin === FORMSPREE_ORIGIN;
  } catch {
    return false;
  }
}

/** The message for an error code, rendered in the page language as `data-error-<code>` on the form. */
function errorMessage(form: HTMLFormElement, code: ContactError | undefined): string {
  if (!code) return '';
  return form.getAttribute(`data-error-${code}`) || code;
}

function showFieldErrors(
  { root, form }: Parts,
  errors: Partial<Record<ContactField, ContactError>>,
): void {
  for (const field of FIELDS) {
    const control = form.elements.namedItem(field);
    const error = root.querySelector<HTMLElement>(`[data-error-for="${field}"]`);
    if (!(control instanceof HTMLElement) || !error) continue;
    const message = errorMessage(form, errors[field]);
    error.textContent = message ?? '';
    error.hidden = !message;
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
    describedBy(control, error.id, Boolean(message));
  }
}

function setBusy({ button }: Parts, busy: boolean, idleLabel: string): void {
  button.disabled = busy;
  if (busy) button.setAttribute('aria-busy', 'true');
  else button.removeAttribute('aria-busy');
  // Both labels come from the markup, in the page language.
  button.textContent = busy ? button.dataset.sendingLabel || idleLabel : idleLabel;
}

function showSuccess(parts: Parts): void {
  const { form, status, successPanel } = parts;
  form.reset();
  form.hidden = true;
  showError(parts, null);
  successPanel.hidden = false;
  status.focus();
}

function enhance(root: HTMLElement): void {
  const parts = findParts(root);
  if (!parts) return;
  const { form, button } = parts;
  const idleLabel = button.textContent?.trim() ?? '';
  let submitting = false;
  // Custom inline errors replace the browser bubbles; native constraints still apply without JS.
  form.noValidate = true;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;
    showError(parts, null);

    const data = new FormData(form);
    const fields = readFields(data);
    const validation = validateContact(fields);
    if (!validation.ok) {
      showFieldErrors(parts, validation.errors);
      const first = FIELDS.find((field) => validation.errors[field]);
      const control = first ? form.elements.namedItem(first) : null;
      if (control instanceof HTMLElement) control.focus();
      return;
    }
    showFieldErrors(parts, {});

    // Honeypot: pretend success and send nothing, so bots get no signal to adapt to.
    if (isHoneypotTripped(fields)) {
      showSuccess(parts);
      return;
    }

    // Only ever post to Formspree, whatever the action attribute was changed to.
    if (!postsToFormspree(form)) {
      showError(parts, 'server');
      button.focus();
      return;
    }

    submitting = true;
    setBusy(parts, true, idleLabel);
    let result: SubmitResult;
    try {
      result = await submitContact(window.fetch.bind(window), form.action, data, timeoutMs(form));
    } catch {
      // The outcome of a request that threw is unknown: it may have arrived.
      result = { ok: false, reason: 'unknown' };
    } finally {
      submitting = false;
      setBusy(parts, false, idleLabel);
    }
    if (result.ok) {
      showSuccess(parts);
      return;
    }
    // Typed values stay; focus returns to the button so a retry is one key press away.
    showError(parts, result.reason);
    button.focus();
  });
}

/** Enhances every contact form on the page. Safe to call when none is rendered. */
export function enhanceContactForms(): void {
  document.querySelectorAll<HTMLElement>('[data-contact-root]').forEach(enhance);
}
