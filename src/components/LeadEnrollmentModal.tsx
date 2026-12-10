'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import {
  ENROLLMENT_STEPS,
  NAME_FALLBACK_STEP,
  formatBrazilPhone,
  formatCpf,
  validateEnrollmentField,
  validateEnrollmentForm,
  type EnrollmentFieldId,
  type EnrollmentFormInput,
} from '../lib/supletivo-data';
import { registerEnrollment, submitLead } from '../lib/lead-api';
import { buildOffer, pixOfferLabel, type Offer } from '../lib/pricing';

/** What the visitor is told after the API accepted the data; each kind says only what that path really does. */
type EnrollmentConfirmation =
  | {
      kind: 'registered';
      whatsapp: string;
      email: string;
      /** Payment link from the register answer; the button is shown only when there is one. */
      checkoutUrl: string | null;
    }
  | {
      kind: 'lead';
      whatsapp: string;
      /** Offer built from the `pricing_snapshot` the API returned for this lead; null when it did not return a usable one. */
      offer: Offer | null;
    };

type FieldErrors = Partial<Record<EnrollmentFieldId, string>>;

const EMPTY_VALUES: EnrollmentFormInput = { name: '', whatsapp: '', cpf: '', email: '' };
const FOCUSABLE =
  'button:not([disabled]):not([aria-disabled="true"]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

interface LeadEnrollmentModalProps {
  open: boolean;
  onClose: () => void;
  /** Where focus goes on close when the element that opened the modal is gone (e.g. it lived in a closed dialog). */
  fallbackFocusRef?: { readonly current: HTMLElement | null };
}

/**
 * Step-by-step pre-enrollment: one card per field (see ENROLLMENT_STEPS), then the confirmation.
 * The name card exists only after the registration did not get an answer. Requests go through
 * `registerEnrollment` and `submitLead`, the only places that know the API destinations.
 */
export function LeadEnrollmentModal({ open, onClose, fallbackFocusRef }: LeadEnrollmentModalProps) {
  const [values, setValues] = useState<EnrollmentFormInput>(EMPTY_VALUES);
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  // True once the registration did not get an answer: the name card is part of the flow and the lead write finishes it.
  const [nameStepOpen, setNameStepOpen] = useState(false);
  // Set when the phone already has an account, to offer the way to the portal login under the error.
  const [portalLoginUrl, setPortalLoginUrl] = useState<string | null>(null);
  // Set only after the API accepted the lead; built from the frozen data that was sent and the API answer.
  const [confirmation, setConfirmation] = useState<Readonly<EnrollmentConfirmation> | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const confirmationTitleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const hintId = useId();
  const errorId = useId();

  const steps = nameStepOpen ? [...ENROLLMENT_STEPS, NAME_FALLBACK_STEP] : ENROLLMENT_STEPS;
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;
  const fieldError = errors[step.field];

  const reset = () => {
    setValues(EMPTY_VALUES);
    setStepIndex(0);
    setErrors({});
    setSubmitError(null);
    setNameStepOpen(false);
    setPortalLoginUrl(null);
    setConfirmation(null);
  };

  const requestClose = () => {
    // The request cannot be cancelled once sent: closing now would hide the outcome (confirmation or error).
    if (isSubmitting) return;
    // A finished enrollment is cleared on close; an unfinished draft is kept so an accidental Esc loses nothing.
    if (confirmation) reset();
    onClose();
  };
  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;

  // Remember the opener (declared first so it runs before focus moves into the dialog) and give focus back on close.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    return () => {
      const target =
        opener instanceof HTMLElement && opener !== document.body && opener.isConnected
          ? opener
          : fallbackFocusRef?.current;
      if (target?.isConnected) target.focus();
    };
  }, [open]);

  // Page scroll behind the dialog is locked by the story shell (TidewellStory), which owns every modal flag.

  // Esc closes; Tab and focus are kept inside the dialog.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const dialog = dialogRef.current;
      if (dialog && event.target instanceof Node && !dialog.contains(event.target)) {
        (dialog.querySelector<HTMLElement>(FOCUSABLE) ?? dialog).focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [open]);

  // Focus the field of the current card (or the confirmation title) whenever the card changes.
  useEffect(() => {
    if (!open) return;
    if (confirmation) confirmationTitleRef.current?.focus();
    else inputRef.current?.focus();
  }, [open, stepIndex, confirmation]);

  if (!open) return null;

  const goToField = (field: EnrollmentFieldId) => {
    const index = steps.findIndex((candidate) => candidate.field === field);
    if (index >= 0) setStepIndex(index);
  };

  const handleChange = (raw: string) => {
    const value =
      step.field === 'whatsapp' ? formatBrazilPhone(raw) : step.field === 'cpf' ? formatCpf(raw) : raw;
    setValues((current) => ({ ...current, [step.field]: value }));
    setErrors((current) => (current[step.field] ? { ...current, [step.field]: undefined } : current));
    setSubmitError(null);
    setPortalLoginUrl(null);
  };

  const showRefusal = (message: string, field?: EnrollmentFieldId) => {
    if (field) {
      // The API pointed at a card (e.g. EMAIL_CONFLICT): send the user back to it with the API message.
      setErrors({ [field]: message });
      goToField(field);
    } else {
      setSubmitError(message);
    }
    // When the card stays the same, no step change refocuses the field: put the cursor back on it.
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const submit = async () => {
    // Frozen copy of what is validated and sent: nothing typed while the request is in flight can reach it.
    const sent: Readonly<EnrollmentFormInput> = Object.freeze({ ...values });
    const result = validateEnrollmentForm(sent, steps);
    if (!result.valid) {
      setErrors(result.errors);
      const firstInvalid = steps.find((candidate) => result.errors[candidate.field]);
      if (firstInvalid) goToField(firstInvalid.field);
      return;
    }
    setErrors({});
    setSubmitError(null);
    setPortalLoginUrl(null);
    setIsSubmitting(true);

    if (nameStepOpen) {
      // The registration did not get an answer, so the typed name goes with the lead.
      const lead = await submitLead(sent);
      setIsSubmitting(false);
      if (!lead.ok) {
        showRefusal(lead.message, lead.field);
        return;
      }
      setConfirmation(
        Object.freeze({
          kind: 'lead' as const,
          whatsapp: sent.whatsapp,
          offer: buildOffer(lead.pricingSnapshot),
        })
      );
      return;
    }

    const registration = await registerEnrollment(sent, { onRetry: () => setIsRetrying(true) });
    setIsSubmitting(false);
    setIsRetrying(false);
    if (registration.status === 'lookup_unavailable') {
      setNameStepOpen(true);
      setStepIndex(ENROLLMENT_STEPS.length);
      return;
    }
    if (registration.status === 'refused') {
      setPortalLoginUrl(registration.portalLoginUrl ?? null);
      showRefusal(registration.message, registration.field);
      return;
    }
    setConfirmation(
      Object.freeze({
        kind: 'registered' as const,
        whatsapp: sent.whatsapp,
        email: sent.email.trim(),
        checkoutUrl: registration.checkoutUrl,
      })
    );
  };

  const handleNext = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (isSubmitting) return;
    const message = validateEnrollmentField(step.field, values);
    if (message) {
      setErrors((current) => ({ ...current, [step.field]: message }));
      inputRef.current?.focus();
      return;
    }
    if (isLastStep) {
      void submit();
      return;
    }
    setStepIndex(stepIndex + 1);
  };

  const handleBack = () => {
    if (isSubmitting || stepIndex === 0) return;
    setSubmitError(null);
    setPortalLoginUrl(null);
    setStepIndex(stepIndex - 1);
  };

  const describedBy = [hintId, fieldError ? errorId : null].filter(Boolean).join(' ');

  return (
    <div
      className="sb-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        className="ed-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={confirmation ? `${titleId}-done` : titleId}
        tabIndex={-1}
        data-testid="enrollment-modal"
      >
        <button
          type="button"
          className="sb-icon-close ed-modal-close"
          onClick={requestClose}
          aria-label="Fechar pré-matrícula"
          aria-disabled={isSubmitting}
        >
          <X size={18} aria-hidden="true" />
        </button>

        {confirmation ? (
          <div className="ed-protocol-sheet ed-modal-step" data-testid="enrollment-success">
            <div className="ed-proto-top">
              <span className="ed-proto-check">
                <Check size={22} strokeWidth={2.5} />
              </span>
              <div>
                <span className="ed-kicker">PRÉ-MATRÍCULA REGISTRADA</span>
                <strong className="ed-proto-code">Recebemos seus dados</strong>
              </div>
            </div>

            <h3
              id={`${titleId}-done`}
              ref={confirmationTitleRef}
              tabIndex={-1}
              className="ed-proto-title"
            >
              Parabéns pelo primeiro passo.
            </h3>
            {confirmation.kind === 'registered' ? (
              <p className="ed-proto-desc">
                Vamos enviar o link de pagamento da sua matrícula para o WhatsApp{' '}
                <strong className="ed-nowrap">{confirmation.whatsapp}</strong> e para o e-mail{' '}
                <strong className="ed-wrap-anywhere">{confirmation.email}</strong>.
              </p>
            ) : (
              <p className="ed-proto-desc">
                Nossa equipe pedagógica recebeu sua solicitação e entrará em contato pelo WhatsApp{' '}
                <strong className="ed-nowrap">{confirmation.whatsapp}</strong>. Os detalhes seguem para o e-mail do seu
                cadastro.
              </p>
            )}

            {confirmation.kind === 'lead' && confirmation.offer && (
              <div className="ed-proto-table ed-proto-table-single" data-testid="enrollment-offer">
                <div>
                  <span>Oferta para você</span>
                  <strong>{pixOfferLabel(confirmation.offer)}</strong>
                  <small>ou parcelado no cartão</small>
                </div>
              </div>
            )}

            <div className="ed-modal-actions">
              {confirmation.kind === 'registered' && confirmation.checkoutUrl && (
                <a
                  className="ed-btn-emerald"
                  href={confirmation.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="enrollment-checkout"
                >
                  <span>
                    Pagar agora
                    <span className="sb-visually-hidden"> (abre em outra aba)</span>
                  </span>
                </a>
              )}
              <button
                type="button"
                className={
                  confirmation.kind === 'registered' && confirmation.checkoutUrl
                    ? 'ed-btn-outline'
                    : 'ed-btn-emerald'
                }
                onClick={requestClose}
              >
                <span>Fechar</span>
              </button>
              <button type="button" className="ed-btn-outline" onClick={reset}>
                Enviar outro cadastro
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleNext} noValidate data-testid="enrollment-form" aria-busy={isSubmitting}>
            <div className="ed-modal-progress">
              <span className="sb-eyebrow" aria-live="polite">
                PASSO {stepIndex + 1} DE {steps.length}
              </span>
              <div
                className="ed-modal-bar"
                role="progressbar"
                aria-label="Progresso da pré-matrícula"
                aria-valuemin={1}
                aria-valuemax={steps.length}
                aria-valuenow={stepIndex + 1}
                aria-valuetext={`Passo ${stepIndex + 1} de ${steps.length}`}
              >
                {steps.map((candidate, index) => (
                  <span
                    key={candidate.field}
                    className={index <= stepIndex ? 'is-done' : undefined}
                  />
                ))}
              </div>
            </div>

            <div className="ed-modal-step" key={step.field}>
              <h2 id={titleId} className="ed-modal-title">
                {step.title}
              </h2>
              <p id={hintId} className="ed-modal-hint">
                {step.hint}
              </p>

              <div className="ed-field">
                <label htmlFor={`${titleId}-input`}>{step.label}</label>
                <input
                  id={`${titleId}-input`}
                  ref={inputRef}
                  type={step.type}
                  inputMode={step.inputMode}
                  autoComplete={step.autoComplete}
                  enterKeyHint={isLastStep ? 'send' : 'next'}
                  placeholder={step.placeholder}
                  value={values[step.field]}
                  readOnly={isSubmitting}
                  onChange={(event) => handleChange(event.target.value)}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={describedBy}
                  data-testid={`enrollment-${step.field}`}
                />
                {fieldError && (
                  <span id={errorId} className="ed-error" role="alert" data-testid="enrollment-field-error">
                    {fieldError}
                  </span>
                )}
                {fieldError && portalLoginUrl && (
                  <a
                    className="ed-error-link"
                    href={portalLoginUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="enrollment-portal-login"
                  >
                    Entrar no portal do aluno
                    <span className="sb-visually-hidden"> (abre em outra aba)</span>
                  </a>
                )}
              </div>

              {submitError && (
                <span className="ed-error" role="alert" data-testid="enrollment-submit-error">
                  {submitError}
                </span>
              )}
            </div>

            {/* Always rendered so assistive technology registers the region before its text changes. */}
            <p role="status" className="ed-modal-status">
              {isRetrying
                ? 'Tentando de novo…'
                : isSubmitting
                  ? 'Enviando seus dados. Pode levar até um minuto.'
                  : ''}
            </p>

            <div className="ed-modal-actions">
              {stepIndex > 0 && (
                <button
                  type="button"
                  className="ed-btn-outline"
                  onClick={handleBack}
                  aria-disabled={isSubmitting}
                  data-testid="enrollment-back"
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Voltar
                </button>
              )}
              <button
                type="submit"
                className="ed-btn-emerald ed-modal-next"
                aria-disabled={isSubmitting}
                data-testid="enrollment-next"
              >
                <span>
                  {isRetrying
                    ? 'Tentando de novo…'
                    : isSubmitting
                      ? 'Enviando…'
                      : isLastStep
                        ? 'Enviar pré-matrícula'
                        : 'Continuar'}
                </span>
                {!isSubmitting && <ArrowRight size={17} aria-hidden="true" />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
