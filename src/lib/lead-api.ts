import { API_BASE_URL } from './api-base';
import { parsePricing, type PricingTable } from './pricing';
import {
  extractBrazilPhoneDigits,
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

export type LeadSubmission = EnrollmentFormInput;

export type LeadSubmitResult =
  | { ok: true; pricingSnapshot: PricingTable | null }
  /** `field` tells the modal which card the API message belongs to, when the API pointed at one. */
  | { ok: false; message: string; field?: EnrollmentFieldId };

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

/**
 * Maps an API refusal to the card that can fix it. The error code wins when the API sends one (EMAIL_CONFLICT);
 * an invalid phone is a plain `Error("Telefone inválido.")` on the API side, i.e. a 400 with no code, so the message
 * is the only signal for that one.
 */
function failedField(code: unknown, message: string): EnrollmentFieldId | undefined {
  if (code === 'EMAIL_CONFLICT') return 'email';
  if (/telefone|whatsapp/i.test(message)) return 'whatsapp';
  return undefined;
}

/**
 * Registers the pre-enrollment as a lead on the Supletivo API (POST /v1/leads).
 * This is the single place that knows the destination and payload: moving to POST /v1/auth/register
 * (which also needs a CPF) only changes this function and adds one step to ENROLLMENT_STEPS.
 */
export async function submitLead(input: Readonly<LeadSubmission>): Promise<LeadSubmitResult> {
  const body = {
    phone: extractBrazilPhoneDigits(input.whatsapp),
    name: input.name.trim(),
    email: input.email.trim(),
    ...readAttribution(window.location.search),
  };

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}/v1/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (response.ok) {
      // The API answers with the price table frozen for this lead; the confirmation is built from it.
      const created: unknown = await response.json().catch(() => null);
      const snapshot =
        created && typeof created === 'object'
          ? (created as Record<string, unknown>).pricing_snapshot
          : null;
      return { ok: true, pricingSnapshot: parsePricing(snapshot) };
    }

    const payload: unknown = await response.json().catch(() => null);
    const record =
      payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
    const apiMessage = record.message ?? record.error;

    // 4xx messages from the API are user-facing PT-BR validation texts.
    if (response.status >= 400 && response.status < 500 && typeof apiMessage === 'string') {
      return { ok: false, message: apiMessage, field: failedField(record.code, apiMessage) };
    }
    return { ok: false, message: GENERIC_ERROR };
  } catch {
    return { ok: false, message: GENERIC_ERROR };
  } finally {
    window.clearTimeout(timeout);
  }
}
