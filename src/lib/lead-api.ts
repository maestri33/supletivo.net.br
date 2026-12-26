import { API_BASE_URL } from './api-base';
import { parsePricing, type PricingTable } from './pricing';
import { captureAttribution } from './attribution';
import {
  extractBrazilPhoneDigits,
  extractCpfDigits,
  type EnrollmentFieldId,
  type EnrollmentFormInput,
} from './supletivo-data';

const REQUEST_TIMEOUT_MS = 15000;
// The API retries the CPF lookup by itself, so a register call can run longer than a plain write, and this limit
// can be shorter than the API's own worst case.
const REGISTER_TIMEOUT_MS = 25000;
// The retry waits less than the first call: the modal cannot be closed while a request runs, and the lead fallback
// comes next.
const REGISTER_RETRY_TIMEOUT_MS = 12000;
// The only answer the browser repeats: the API sends this code before it creates the checkout or writes
// the account, so nothing was stored.
const LOOKUP_REFUSED_CODE = 'CPFHUB_UNAVAILABLE';

/** The student portal, where someone who already has an account signs in. */
export const PORTAL_URL = 'https://app.supletivo.net.br';

export type LeadSubmission = EnrollmentFormInput;

/** Result of the fallback write (POST /v1/leads), used only after the registration could not be completed. */
export type LeadSubmitResult =
  | { ok: true; pricingSnapshot: PricingTable | null }
  /** `field` tells the modal which card the API message belongs to, when the API pointed at one. */
  | { ok: false; message: string; field?: EnrollmentFieldId };

/** Result of the registration (POST /v1/auth/register), after the single retry that follows a refused CPF lookup. */
export type RegisterResult =
  | {
      status: 'registered';
      /** Payment link from the API answer; null when the answer carried none the page can safely open. */
      checkoutUrl: string | null;
    }
  | {
      status: 'refused';
      message: string;
      /** The card that can fix the refusal, when the API pointed at one. */
      field?: EnrollmentFieldId;
      /** Set when the phone already has an account, so the modal can offer the way to the portal login. */
      portalLoginUrl?: string;
    }
  /**
   * The CPF lookup was refused twice ('refused': nothing was written), or the API failed or did not answer
   * ('uncertain': the account may already exist). The lead write that follows is safe in both cases, because the
   * API finds the existing user.
   */
  | { status: 'lookup_unavailable'; reason: 'refused' | 'uncertain' };

const GENERIC_ERROR =
  'Não conseguimos enviar seus dados agora. Confira sua conexão e tente novamente.';

function enrollmentPayload(input: Readonly<LeadSubmission>) {
  return {
    phone: extractBrazilPhoneDigits(input.whatsapp),
    cpf: extractCpfDigits(input.cpf),
    email: input.email.trim(),
    ...captureAttribution(),
  };
}

const FIELD_BY_ERROR_CODE: Readonly<Record<string, EnrollmentFieldId>> = {
  INVALID_CPF: 'cpf',
  CPF_NOT_FOUND: 'cpf',
  CPF_CONFLICT: 'cpf',
  INVALID_PHONE: 'whatsapp',
  WHATSAPP_INVALID: 'whatsapp',
  PHONE_ALREADY_REGISTERED: 'whatsapp',
  EMAIL_INVALID: 'email',
  EMAIL_CONFLICT: 'email',
};

/**
 * Maps an API refusal to the card that can fix it. The error code wins when the API sends one; without a known
 * code the message is the signal. That covers the plain `Error(...)` refusals of POST /v1/leads, which carry no
 * code, and any register refusal whose code is not in the table.
 */
function failedField(code: unknown, message: string): EnrollmentFieldId | undefined {
  if (typeof code === 'string' && code in FIELD_BY_ERROR_CODE) return FIELD_BY_ERROR_CODE[code];
  if (/cpf/i.test(message)) return 'cpf';
  if (/telefone|whatsapp/i.test(message)) return 'whatsapp';
  if (/e-?mail/i.test(message)) return 'email';
  return undefined;
}

interface ApiAnswer {
  /** HTTP status; 0 when the request never got an answer (network failure or timeout). */
  status: number;
  body: Record<string, unknown>;
}

async function postJson(path: string, payload: unknown, timeoutMs: number): Promise<ApiAnswer> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const parsed: unknown = await response.json().catch(() => null);
    return {
      status: response.status,
      body: parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {},
    };
  } catch {
    return { status: 0, body: {} };
  } finally {
    window.clearTimeout(timeout);
  }
}

function isLookupRefused(answer: ApiAnswer): boolean {
  return answer.body.code === LOOKUP_REFUSED_CODE;
}

function isServerFailure(answer: ApiAnswer): boolean {
  return answer.status === 0 || answer.status >= 500 || isLookupRefused(answer);
}

/**
 * Registers the enrollment (POST /v1/auth/register); the API finds the name from the CPF, so the body carries no name.
 * Only a refused CPF lookup is repeated, once: the API answers it before writing anything. A timeout or other server
 * error is not repeated, because the write may have finished and the repeat would be refused as an existing phone.
 * Those cases and a second refusal return `lookup_unavailable`; the caller then falls back to `submitLead`.
 */
export async function registerEnrollment(
  input: Readonly<LeadSubmission>,
  options: { onRetry?: () => void } = {}
): Promise<RegisterResult> {
  const payload = enrollmentPayload(input);

  let answer = await postJson('/v1/auth/register', payload, REGISTER_TIMEOUT_MS);
  if (isLookupRefused(answer)) {
    options.onRetry?.();
    answer = await postJson('/v1/auth/register', payload, REGISTER_RETRY_TIMEOUT_MS);
  }
  if (isServerFailure(answer)) {
    return { status: 'lookup_unavailable', reason: isLookupRefused(answer) ? 'refused' : 'uncertain' };
  }

  if (answer.status >= 200 && answer.status < 300) {
    const url = answer.body.checkout_url;
    return {
      status: 'registered',
      checkoutUrl: typeof url === 'string' && /^https:\/\//i.test(url.trim()) ? url.trim() : null,
    };
  }

  // 4xx messages from the API are user-facing PT-BR texts.
  const apiMessage = answer.body.message ?? answer.body.error;
  const message = typeof apiMessage === 'string' ? apiMessage : GENERIC_ERROR;
  return {
    status: 'refused',
    message,
    field: failedField(answer.body.code, message),
    ...(answer.body.code === 'PHONE_ALREADY_REGISTERED' ? { portalLoginUrl: PORTAL_URL } : {}),
  };
}

export async function submitLead(input: Readonly<LeadSubmission>): Promise<LeadSubmitResult> {
  const answer = await postJson('/v1/leads', enrollmentPayload(input), REQUEST_TIMEOUT_MS);
  if (answer.status >= 200 && answer.status < 300) {
    return { ok: true, pricingSnapshot: parsePricing(answer.body.pricing_snapshot) };
  }

  const apiMessage = answer.body.message ?? answer.body.error;
  if (answer.status >= 400 && answer.status < 500 && typeof apiMessage === 'string') {
    return { ok: false, message: apiMessage, field: failedField(answer.body.code, apiMessage) };
  }
  return { ok: false, message: GENERIC_ERROR };
}
