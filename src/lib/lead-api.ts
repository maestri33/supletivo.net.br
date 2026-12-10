import { API_BASE_URL } from './api-base';
import { parsePricing, type PricingTable } from './pricing';
import {
  extractBrazilPhoneDigits,
  extractCpfDigits,
  type EnrollmentFieldId,
  type EnrollmentFormInput,
} from './supletivo-data';

const ATTRIBUTION_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid',
] as const;

const ATTRIBUTION_MAX_LENGTH = 255;
const REQUEST_TIMEOUT_MS = 15000;
// The API looks the CPF up with its own retries (a few seconds each), so one register attempt can legitimately
// take longer than a plain write.
const REGISTER_TIMEOUT_MS = 25000;

/** The student portal, where someone who already has an account signs in. */
export const PORTAL_URL = 'https://app.supletivo.net.br';

export type LeadSubmission = EnrollmentFormInput;

/** Result of the fallback write (POST /v1/leads), used only after the automatic CPF lookup did not answer. */
export type LeadSubmitResult =
  | { ok: true; pricingSnapshot: PricingTable | null }
  /** `field` tells the modal which card the API message belongs to, when the API pointed at one. */
  | { ok: false; message: string; field?: EnrollmentFieldId };

/** Result of the registration (POST /v1/auth/register), after the automatic retry. */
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
  /** The lookup (or the API) did not answer twice in a row: the modal asks for the name instead. */
  | { status: 'lookup_unavailable' };

const GENERIC_ERROR =
  'Não conseguimos enviar seus dados agora. Confira sua conexão e tente novamente.';

/** Reads first-touch marketing params from the current URL. */
export function readAttribution(search: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const key of ATTRIBUTION_PARAMS) {
    const value = params.get(key)?.trim().slice(0, ATTRIBUTION_MAX_LENGTH);
    if (value) out[key] = value;
  }
  return out;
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
 * Maps an API refusal to the card that can fix it. The error code wins when the API sends one; the message is
 * the signal for the plain `Error(...)` refusals of POST /v1/leads, which carry no code.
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

function isServerFailure(answer: ApiAnswer): boolean {
  return answer.status === 0 || answer.status >= 500 || answer.body.code === 'CPFHUB_UNAVAILABLE';
}

/**
 * Registers the enrollment on the Supletivo API (POST /v1/auth/register). The API finds the name from the CPF,
 * so the body carries no name. A server failure is retried once with the same body; if it fails again the caller
 * gets `lookup_unavailable` and falls back to `submitLead` with a name. Nothing is stored when the lookup fails,
 * so repeating the request cannot create a second account.
 */
export async function registerEnrollment(
  input: Readonly<Omit<LeadSubmission, 'name'>>,
  options: { onRetry?: () => void } = {}
): Promise<RegisterResult> {
  const payload = {
    phone: extractBrazilPhoneDigits(input.whatsapp),
    cpf: extractCpfDigits(input.cpf),
    email: input.email.trim(),
    ...readAttribution(window.location.search),
  };

  let answer = await postJson('/v1/auth/register', payload, REGISTER_TIMEOUT_MS);
  if (isServerFailure(answer)) {
    options.onRetry?.();
    answer = await postJson('/v1/auth/register', payload, REGISTER_TIMEOUT_MS);
    if (isServerFailure(answer)) return { status: 'lookup_unavailable' };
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

/**
 * Registers the pre-enrollment as a lead (POST /v1/leads). Only used when `registerEnrollment` could not get
 * the name from the CPF, so this is the one write that carries a typed name.
 */
export async function submitLead(input: Readonly<LeadSubmission>): Promise<LeadSubmitResult> {
  const answer = await postJson(
    '/v1/leads',
    {
      phone: extractBrazilPhoneDigits(input.whatsapp),
      cpf: extractCpfDigits(input.cpf),
      name: input.name.trim(),
      email: input.email.trim(),
      ...readAttribution(window.location.search),
    },
    REQUEST_TIMEOUT_MS
  );

  if (answer.status >= 200 && answer.status < 300) {
    // The API answers with the price table frozen for this lead; the confirmation is built from it.
    return { ok: true, pricingSnapshot: parsePricing(answer.body.pricing_snapshot) };
  }

  const apiMessage = answer.body.message ?? answer.body.error;
  if (answer.status >= 400 && answer.status < 500 && typeof apiMessage === 'string') {
    return { ok: false, message: apiMessage, field: failedField(answer.body.code, apiMessage) };
  }
  return { ok: false, message: GENERIC_ERROR };
}
