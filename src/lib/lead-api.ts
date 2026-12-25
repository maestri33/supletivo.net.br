import { API_BASE_URL } from './api-base';
import {
  extractBrazilPhoneDigits,
  extractCpfDigits,
  parseBirthDate,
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
// The API looks the CPF up for at most 11 s (two attempts of 5 s with a 1 s pause). It checks the WhatsApp before
// that and creates the payment link and writes the account after it, so the call needs more than the lookup alone.
// A call the browser cuts off may still finish on the API, so this code never repeats it by itself.
const REGISTER_TIMEOUT_MS = 25000;
// Sent when the API could not look the CPF up and no identity was declared with the request.
const LOOKUP_REFUSED_CODE = 'CPFHUB_UNAVAILABLE';

/** The student portal, where someone who already has an account signs in. */
export const PORTAL_URL = 'https://app.supletivo.net.br';

/** Result of the registration (POST /v1/auth/register). */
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
   * The API could not look the CPF up (code CPFHUB_UNAVAILABLE), answered with a server error or did
   * not answer in time. Without a declared identity the modal then asks for it; with one, the modal asks the
   * visitor to try again.
   */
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
  INVALID_DECLARED_NAME: 'name',
  INVALID_DECLARED_BIRTH_DATE: 'birthDate',
  INVALID_DECLARED_GENDER: 'gender',
  INVALID_PHONE: 'whatsapp',
  WHATSAPP_INVALID: 'whatsapp',
  PHONE_ALREADY_REGISTERED: 'whatsapp',
  EMAIL_INVALID: 'email',
  EMAIL_CONFLICT: 'email',
};

/**
 * Maps an API refusal to the card that can fix it. The error code wins when the API sends one; without a known
 * code the message is the signal, which covers any refusal whose code is not in the table.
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
  return answer.status === 0 || answer.status >= 500 || answer.body.code === LOOKUP_REFUSED_CODE;
}

/**
 * Registers the enrollment on the Supletivo API (POST /v1/auth/register). The API finds the name, birth date and
 * gender from the CPF, so the body carries them only when `declareIdentity` is true, after that search failed.
 * The API then registers the person with the declared values and creates the same rows, payment link and welcome
 * messages as after a successful search.
 *
 * Nothing is repeated here: the API already repeats its own CPF search, and a call the browser stopped waiting
 * for may have finished on the API, so a repeat could be refused as a phone that is already registered. A refused
 * search, a server error and a missing answer all return `lookup_unavailable`.
 */
export async function registerEnrollment(
  input: Readonly<EnrollmentFormInput>,
  options: { declareIdentity: boolean }
): Promise<RegisterResult> {
  const payload: Record<string, unknown> = {
    phone: extractBrazilPhoneDigits(input.whatsapp),
    cpf: extractCpfDigits(input.cpf),
    email: input.email.trim(),
    ...readAttribution(window.location.search),
  };
  if (options.declareIdentity) {
    payload.declared_identity = {
      full_name: input.name.trim(),
      birth_date: parseBirthDate(input.birthDate),
      gender: input.gender,
    };
  }

  const answer = await postJson('/v1/auth/register', payload, REGISTER_TIMEOUT_MS);
  if (isServerFailure(answer)) return { status: 'lookup_unavailable' };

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
