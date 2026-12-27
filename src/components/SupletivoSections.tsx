'use client';

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  MessageCircle,
  Plus,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  evaluateEligibility,
  FAQ_ITEMS,
  STORY_CARDS,
  STUDENT_OUTCOMES,
  SUPLETIVO_ASSETS,
  type AgeBracket,
  type StoryCardCategory,
} from '../lib/supletivo-data';
import { PHOTO_SIZES } from '../lib/photos';
import { TilePhoto } from './Photo';
import {
  cardOfferLabel,
  usePricing,
} from '../lib/pricing';
import { SupletivoBrandMark } from './TidewellIcons';

interface CardExplorerModalProps {
  open: boolean;
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
  onStartEnrollment: () => void;
}

/**
 * Roving-tabindex keyboard handling for radiogroups and tablists: arrows, Home and End move
 * focus to the neighbouring item and activate it (selection follows focus).
 */
function handleRovingKeys(
  e: ReactKeyboardEvent<HTMLElement>,
  itemSelector: string,
) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(e.key)) return;
  const items = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>(itemSelector),
  );
  const current = items.indexOf(document.activeElement as HTMLElement);
  if (current < 0 || items.length === 0) return;
  e.preventDefault();
  let next = current;
  if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = items.length - 1;
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
    next = (current + 1) % items.length;
  else next = (current - 1 + items.length) % items.length;
  items[next].focus();
  items[next].click();
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function StoryCardExplorerModal({
  open,
  activeIndex,
  onSelectIndex,
  onClose,
  onStartEnrollment,
}: CardExplorerModalProps) {
  const [filter, setFilter] = useState<'all' | StoryCardCategory>('all');
  const { offer } = usePricing();
  const drawerRef = useRef<HTMLDivElement>(null);

  // The parent passes an inline onClose; keep the latest in a ref so the
  // focus effect below runs only when the drawer opens or closes.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    drawerRef.current
      ?.querySelector<HTMLElement>('.sb-icon-close')
      ?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const focusables = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => el.getClientRects().length > 0);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !drawerRef.current.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  const filtered =
    filter === 'all'
      ? STORY_CARDS
      : STORY_CARDS.filter((c) => c.category === filter);

  const selected = STORY_CARDS[activeIndex] ?? STORY_CARDS[0];

  const handleStep = (delta: number) => {
    const pos = filtered.findIndex((item) => item.index === selected.index);
    const nextIdx =
      pos >= 0 ? (pos + delta + filtered.length) % filtered.length : 0;
    onSelectIndex(filtered[nextIdx].index);
  };

  return (
    <div
      className="sb-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Jornada Supletivo Brasil"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sb-drawer" ref={drawerRef}>
        <div className="sb-drawer-header">
          <div>
            <p className="sb-eyebrow">ACERVO COMPLETO · 12 ETAPAS E HISTÓRIAS</p>
            <h2 className="sb-drawer-title">Do primeiro passo ao diploma oficial</h2>
            <p className="sb-drawer-sub">
              Explore cada etapa do supletivo online, histórias reais de conclusão e o amparo legal completo do certificado.
            </p>
          </div>
          <button
            type="button"
            className="sb-icon-close"
            onClick={onClose}
            aria-label="Fechar janela"
          >
            <X size={20} />
          </button>
        </div>

        <div
          className="sb-filter-row"
          role="tablist"
          aria-label="Filtrar cartões"
          onKeyDown={(e) => handleRovingKeys(e, '[role="tab"]')}
        >
          {(
            [
              ['all', 'Todos (12)'],
              ['passos', 'Passo a Passo'],
              ['historias', 'Histórias Reais'],
              ['seguranca', 'Segurança Legal'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`explorer-tab-${key}`}
              aria-selected={filter === key}
              aria-controls="explorer-thumbs"
              tabIndex={filter === key ? 0 : -1}
              className={`sb-filter-btn${filter === key ? ' is-active' : ''}`}
              onClick={() => {
                setFilter(key);
                const first =
                  key === 'all'
                    ? STORY_CARDS[0]
                    : STORY_CARDS.find((c) => c.category === key);
                if (first) onSelectIndex(first.index);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="sb-drawer-body">
          <div className="sb-showcase-panel">
            <div className="sb-showcase-art" aria-label={selected.title}>
              <TilePhoto
                key={selected.id}
                sheet={selected.url}
                col={selected.col}
                row={selected.row}
                sizes={PHOTO_SIZES.showcase}
              />
              <span className="sb-art-index">
                {String(selected.index + 1).padStart(2, '0')} / 12
              </span>
            </div>

            <div className="sb-showcase-meta">
              <div>
                <div className="sb-showcase-nav-row">
                  <span className="sb-meta-kicker">
                    {selected.tag} · {selected.categoryLabel}
                  </span>
                  <div className="sb-showcase-arrows">
                    <button
                      type="button"
                      className="sb-round-btn"
                      onClick={() => handleStep(-1)}
                      aria-label="Cartão anterior"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="sb-round-btn"
                      onClick={() => handleStep(1)}
                      aria-label="Próximo cartão"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>

                <h3 className="sb-showcase-title">{selected.title}</h3>
                <p className="sb-showcase-subtitle">{selected.subtitle}</p>
                <p className="sb-showcase-summary">{selected.summary}</p>
              </div>

              <div className="sb-showcase-points">
                <div className="sb-metric-line">
                  <span className="sb-metric-label">{selected.metricLabel}</span>
                  <strong className="sb-metric-val">
                    {selected.metricValueFromPricing && offer
                      ? `${cardOfferLabel(offer)} ou ${offer.pix.price} no Pix`
                      : selected.metricValue}
                  </strong>
                </div>
                <ul className="sb-point-list">
                  {selected.detailPoints.map((pt) => (
                    <li key={pt}>
                      <Check size={15} className="sb-point-check" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                className="sb-primary-btn"
                onClick={onStartEnrollment}
              >
                <span>{selected.ctaLabel}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div
            className="sb-thumb-grid"
            id="explorer-thumbs"
            role="tabpanel"
            aria-labelledby={`explorer-tab-${filter}`}
          >
            {filtered.map((item) => {
              const isSelected = item.index === selected.index;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sb-thumb-card${isSelected ? ' is-selected' : ''}`}
                  onClick={() => onSelectIndex(item.index)}
                >
                  <span className="sb-thumb-img">
                    <TilePhoto
                      sheet={item.url}
                      col={item.col}
                      row={item.row}
                      sizes={PHOTO_SIZES.thumb}
                    />
                  </span>
                  <span className="sb-thumb-caption">
                    <span className="sb-thumb-title">{item.title}</span>
                    <span className="sb-thumb-sub">{item.tag}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface JourneyStep {
  num: string;
  tag: string;
  title: string;
  body: string;
  detail: string;
  photoUrl: string;
  col: 0 | 1;
  row: 0 | 1;
  caption: string;
  cardIndex: number;
}

const EDITORIAL_STEPS: readonly JourneyStep[] = [
  {
    num: '01',
    tag: 'MATRÍCULA EM 5 MINUTOS',
    title: 'Inscrição direta pelo celular, sem fila e sem julgamento.',
    body: 'Você envia seus dados direto pelo smartphone, sem precisar enfrentar secretaria de escola nem esperar início de semestre. A liberação à plataforma de estudos é imediata, com acolhimento humano do primeiro contato ao diploma.',
    detail: 'Acesso imediato · Plataforma leve até no 4G',
    photoUrl: SUPLETIVO_ASSETS.gridA,
    col: 0,
    row: 0,
    caption: '01 · Estudo e matrícula direto no smartphone',
    cardIndex: 0,
  },
  {
    num: '02',
    tag: 'ESTUDO NO SEU RITMO',
    title: 'Trinta minutos à noite ou no intervalo já fazem você avançar.',
    body: 'Esqueça três anos de aulas expositivas e deslocamento noturno. Nosso conteúdo foi desenhado para adultos que trabalham: apostilas diretas ao ponto e simulados fiéis ao formato da avaliação oficial.',
    detail: '100% digital · Avance rápido no que já domina',
    photoUrl: SUPLETIVO_ASSETS.gridB,
    col: 1,
    row: 0,
    caption: '02 · Rotina flexível pensada para adultos',
    cardIndex: 5,
  },
  {
    num: '03',
    tag: 'PROVA PRESENCIAL & CERTIFICADO',
    title: 'Avaliação oficial no polo credenciado e diploma válido em todo o Brasil.',
    body: 'Quando estiver confiante, você agenda a prova presencial oficial exigida pela legislação federal. Aprovado(a), recebe certificado e histórico escolar com registro e publicação em Diário Oficial.',
    detail: 'Lei Federal nº 9.394/96 · Instituição credenciada CEE',
    photoUrl: SUPLETIVO_ASSETS.gridB,
    col: 0,
    row: 1,
    caption: '03 · Prova presencial oficial que garante 100% de legitimidade',
    cardIndex: 6,
  },
] as const;

const OFFER_DELIVERABLES = [
  {
    num: '01',
    title: 'Matrícula online e liberação imediata no celular',
    note: 'Acesso 24h sem burocracia ou filas',
  },
  {
    num: '02',
    title: 'Material completo de Ensino Médio ou Fundamental',
    note: 'Linguagem clara, objetiva e feita para adultos',
  },
  {
    num: '03',
    title: 'Simulados práticos no formato da avaliação oficial',
    note: 'Treine no seu tempo até se sentir seguro(a)',
  },
  {
    num: '04',
    title: 'Agendamento orientado da prova presencial no polo CEE',
    note: 'Avaliação exigida pela Lei Federal nº 9.394/96',
  },
  {
    num: '05',
    title: 'Certificado nacional + histórico + publicação em Diário Oficial',
    note: 'Aceito em faculdades, empresas, cursos técnicos e concursos',
  },
] as const;

interface ConversionSectionsProps {
  selectedPayment: 'parcelado' | 'pix';
  onChangePayment: (payment: 'parcelado' | 'pix') => void;
  onOpenExplorer: (cardIdx: number) => void;
  /** Opens the step-by-step pre-enrollment modal (rendered by the story shell). */
  onOpenEnrollment: () => void;
  onJumpSection: (
    target:
      | 'top'
      | 'como-funciona'
      | 'requisitos'
      | 'preco'
      | 'duvidas'
      | 'matricula'
  ) => void;
}

export function SupletivoConversionSections({
  selectedPayment,
  onChangePayment,
  onOpenExplorer,
  onOpenEnrollment,
  onJumpSection,
}: ConversionSectionsProps) {
  const [ageBracket, setAgeBracket] = useState<AgeBracket>('18plus');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  const { status: pricingStatus, offer } = usePricing();

  const eligibility = evaluateEligibility(ageBracket);
  const currentStep = EDITORIAL_STEPS[activeStepIdx] ?? EDITORIAL_STEPS[0];

  return (
    <div className="ed-wrap">
      {/* ============================================================
          CHAPTER 01 — REQUISITOS LDB (Editorial Swiss Magazine Spread)
          ============================================================ */}
      <section
        id="requisitos"
        className="ed-section ed-ivory"
        aria-labelledby="requisitos-title"
      >
        <div className="ed-container">
          <div className="ed-chapter-bar">
            <span>01 · AMPARO LEGAL</span>
            <span>LEI FEDERAL Nº 9.394/96 · ART. 37 E 38</span>
          </div>

          <div className="ed-elig-spread">
            {/* Left: Monumental Title + Tactile Index Selector */}
            <div className="ed-elig-left">
              <h2 id="requisitos-title" className="ed-display-h2">
                Você já tem direito a concluir seus estudos hoje?
              </h2>
              <p className="ed-lead">
                A legislação brasileira define uma idade mínima exata para concluir cada etapa pelo supletivo. Toque na sua faixa etária para consultar seu enquadramento na LDB:
              </p>

              <div
                className="ed-index-list"
                role="radiogroup"
                aria-label="Faixa etária"
                onKeyDown={(e) => handleRovingKeys(e, '[role="radio"]')}
              >
                {(
                  [
                    {
                      id: '18plus' as const,
                      num: '01',
                      title: '18 anos completos ou mais',
                      sub: 'Ensino Médio e Ensino Fundamental',
                    },
                    {
                      id: '15to17' as const,
                      num: '02',
                      title: 'Entre 15 e 17 anos completos',
                      sub: 'Ensino Fundamental',
                    },
                    {
                      id: 'under15' as const,
                      num: '03',
                      title: 'Menos de 15 anos',
                      sub: 'Regra da Lei Federal nº 9.394/96',
                    },
                  ] as const
                ).map((opt) => {
                  const active = ageBracket === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      tabIndex={active ? 0 : -1}
                      data-testid={`age-btn-${opt.id}`}
                      className={`ed-index-row${active ? ' is-active' : ''}`}
                      onClick={() => setAgeBracket(opt.id)}
                    >
                      {active && (
                        <motion.span
                          layoutId="elig-active-bar"
                          className="ed-index-indicator"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 34,
                          }}
                        />
                      )}
                      <span className="ed-index-num">{opt.num}</span>
                      <span className="ed-index-body">
                        <strong>{opt.title}</strong>
                        <span>{opt.sub}</span>
                      </span>
                      <span className="ed-index-arrow" aria-hidden="true">
                        <ArrowRight size={16} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Tactile Official Declaration Document + Overlapping 35mm Wax-Seal Photo */}
            <div className="ed-elig-right">
              {/* No entrance on first render, so the server HTML shows the eligibility result at rest. */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={eligibility.bracket}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className={`ed-declaration${
                    eligibility.eligible ? ' is-eligible' : ' is-ineligible'
                  }`}
                  data-testid="eligibility-result"
                  aria-live="polite"
                >
                  <div className="ed-decl-head">
                    <span className="ed-decl-stamp">
                      <Scale size={14} aria-hidden="true" />
                      <span>PARECER LDB · LEI Nº 9.394/96</span>
                    </span>
                    <span className="ed-decl-badge">{eligibility.badge}</span>
                  </div>

                  <h3 className="ed-decl-title">{eligibility.headline}</h3>
                  <p className="ed-decl-copy">{eligibility.explanation}</p>

                  <div className="ed-decl-foot">
                    <p className="ed-decl-legal">{eligibility.legalNote}</p>
                    {eligibility.eligible && eligibility.ctaLabel && (
                      <button
                        type="button"
                        className="ed-btn-emerald"
                        onClick={onOpenEnrollment}
                      >
                        <span>{eligibility.ctaLabel}</span>
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Editorial photographic accent anchoring visual continuity */}
              <div className="ed-decl-photo-strip">
                <div
                  className="ed-decl-photo"
                  role="img"
                  aria-label="Envelope oficial de diploma com selo dourado em alto relevo"
                >
                  <TilePhoto
                    sheet={SUPLETIVO_ASSETS.gridA}
                    col={1}
                    row={1}
                    sizes={PHOTO_SIZES.declaration}
                  />
                </div>
                <div className="ed-decl-photo-meta">
                  <strong>Certificação com registro público</strong>
                  <span>
                    Emitida por instituição parceira autorizada pelo Conselho Estadual de Educação (CEE) com publicação consultável em Diário Oficial.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          CHAPTER 02 — COMO FUNCIONA (Interactive Photographic Split)
          ============================================================ */}
      <section
        id="como-funciona"
        className="ed-section ed-white"
        aria-labelledby="como-funciona-title"
      >
        <div className="ed-container">
          <div className="ed-chapter-bar">
            <span>02 · A JORNADA NA PRÁTICA</span>
            <span>DO CELULAR AO DIPLOMA OFICIAL</span>
          </div>

          <div className="ed-split-header">
            <h2 id="como-funciona-title" className="ed-display-h2">
              Três etapas diretas, desenhadas para quem trabalha.
            </h2>
            <button
              type="button"
              className="ed-link-action"
              onClick={() => onOpenExplorer(0)}
            >
              <span>Abrir acervo completo (12 etapas)</span>
              <ArrowUpRight size={17} />
            </button>
          </div>

          {/* Interactive Sticky Photo + Numbered Editorial List */}
          <div className="ed-journey-grid">
            <div className="ed-journey-visual">
              <div className="ed-photo-frame">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep.num}
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="ed-photo-canvas"
                    role="img"
                    aria-label={currentStep.caption}
                  >
                    <TilePhoto
                      sheet={currentStep.photoUrl}
                      col={currentStep.col}
                      row={currentStep.row}
                      sizes={PHOTO_SIZES.stepCanvas}
                    />
                  </motion.div>
                </AnimatePresence>
                <div className="ed-photo-scrim" aria-hidden="true" />
                <div className="ed-photo-overlay">
                  <span className="ed-photo-index">
                    ETAPA {currentStep.num} / 03
                  </span>
                  <p className="ed-photo-caption">{currentStep.caption}</p>
                </div>
              </div>
            </div>

            <div className="ed-journey-steps">
              {EDITORIAL_STEPS.map((step, idx) => {
                const isActive = idx === activeStepIdx;
                return (
                  <div
                    key={step.num}
                    className={`ed-step-row${isActive ? ' is-active' : ''}`}
                  >
                    <button
                      type="button"
                      className="ed-step-trigger"
                      aria-expanded={isActive}
                      aria-controls={isActive ? `step-panel-${idx}` : undefined}
                      onClick={() => setActiveStepIdx(idx)}
                    >
                      <span className="ed-step-big-num" aria-hidden="true">
                        {step.num}
                      </span>
                      <span className="ed-step-heading-col">
                        <span className="ed-step-tag">{step.tag}</span>
                        <span className="ed-step-title">{step.title}</span>
                      </span>
                      <span className="ed-step-plus" aria-hidden="true">
                        <Plus size={20} />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isActive && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.32,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="ed-step-collapse"
                          id={`step-panel-${idx}`}
                        >
                          <div className="ed-step-detail-inner">
                            <p>{step.body}</p>
                            <div className="ed-step-meta-row">
                              <span>{step.detail}</span>
                              <button
                                type="button"
                                className="ed-inline-link"
                                onClick={() => onOpenExplorer(step.cardIndex)}
                              >
                                Ver detalhes <ArrowRight size={14} />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ============================================================
              FULL-BLEED EDITORIAL PORTRAIT STORIES (Zero tiny avatar boxes!)
              ============================================================ */}
          <div id="historias" className="ed-stories-band">
            <div className="ed-stories-head">
              <div>
                <p className="ed-kicker">HISTÓRIAS REAIS DE QUEM RECOMEÇOU</p>
                <h3 className="ed-display-h3">
                  Faculdade, promoção e concurso destravados.
                </h3>
              </div>
              <p className="ed-stories-note">
                Pessoas reais que precisaram interromper os estudos e fecharam esse ciclo no próprio tempo.
              </p>
            </div>

            <div className="ed-portrait-grid">
              {STUDENT_OUTCOMES.map((student, idx) => (
                <article key={student.id} className="ed-portrait-card">
                  <button
                    type="button"
                    className="ed-portrait-photo-btn"
                    onClick={() => onOpenExplorer(student.cardIndex)}
                    aria-label={`0${idx + 1}, ${student.location.replace(' · ', ', ')}, ${student.name}, ${student.age}, ${student.achievement}. Ler história completa`}
                  >
                    <span className="ed-portrait-img">
                      <TilePhoto
                        sheet={student.photoUrl}
                        col={student.col}
                        row={student.row}
                        sizes={PHOTO_SIZES.portrait}
                      />
                    </span>
                    <span className="ed-portrait-scrim" aria-hidden="true" />
                    <span className="ed-portrait-top-meta">
                      <span>0{idx + 1}</span>{' '}
                      <span>{student.location}</span>
                    </span>{' '}
                    <span className="ed-portrait-bottom-meta">
                      <strong>{student.name}</strong>{' '}
                      <span>
                        {student.age} · {student.achievement}
                      </span>
                    </span>
                  </button>

                  <blockquote className="ed-portrait-quote">
                    {student.quote}
                  </blockquote>
                </article>
              ))}
            </div>

            {/* Pure Swiss Typographic Legal Ledger (Zero boxed cards) */}
            <div className="ed-legal-ledger" aria-label="Pilares jurídicos">
              <div className="ed-ledger-col">
                <span className="ed-ledger-code">01 / LDB</span>
                <strong>Lei Federal nº 9.394/96</strong>
                <span>Direito ao supletivo previsto nos Art. 37 e 38.</span>
              </div>
              <div className="ed-ledger-col">
                <span className="ed-ledger-code">02 / CREDENCIAMENTO</span>
                <strong>Autorizado pelo CEE</strong>
                <span>Instituição parceira credenciada pelo Conselho Estadual.</span>
              </div>
              <div className="ed-ledger-col">
                <span className="ed-ledger-code">03 / PUBLICAÇÃO</span>
                <strong>Diário Oficial</strong>
                <span>Certificado e histórico auditáveis em todo o Brasil.</span>
              </div>
              <div className="ed-ledger-col">
                <span className="ed-ledger-code">04 / PROTEÇÃO</span>
                <strong>Garantia 7 dias + LGPD</strong>
                <span>Art. 49 do Código de Defesa do Consumidor e Lei 13.709/18.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          CHAPTER 03 — INVESTIMENTO (Dark Obsidian Architectural Ledger)
          ============================================================ */}
      <section
        id="preco"
        className="ed-section ed-obsidian"
        aria-labelledby="preco-title"
        tabIndex={-1}
      >
        <div className="ed-container">
          <div className="ed-chapter-bar ed-chapter-bar-dark">
            <span>03 · INVESTIMENTO TRANSPARENTE</span>
            <span>VALOR FECHADO · SEM MENSALIDADES</span>
          </div>

          <div className="ed-offer-grid">
            {/* Left: Interactive Payment Toggle + Monumental Price */}
            <div className="ed-offer-left">
              <h2 id="preco-title" className="ed-display-h2 ed-text-white">
                Um valor fechado, sem surpresas no caminho.
              </h2>
              <p className="ed-lead ed-lead-dark">
                {offer?.pix.saving
                  ? `Escolha parcelar no cartão ou pagar à vista no Pix com desconto imediato de ${offer.pix.saving}. Sem mensalidades recorrentes.`
                  : 'Escolha parcelar no cartão ou pagar à vista no Pix. Sem mensalidades recorrentes.'}
              </p>

              {/* Editorial Segmented Toggle */}
              <div
                className="ed-pay-toggle"
                role="tablist"
                aria-label="Forma de pagamento"
                onKeyDown={(e) => handleRovingKeys(e, '[role="tab"]')}
              >
                <button
                  type="button"
                  role="tab"
                  id="pay-tab-parcelado"
                  aria-controls="pay-panel"
                  tabIndex={selectedPayment === 'parcelado' ? 0 : -1}
                  aria-selected={selectedPayment === 'parcelado'}
                  data-testid="pay-toggle-parcelado"
                  className={`ed-pay-tab${
                    selectedPayment === 'parcelado' ? ' is-active' : ''
                  }`}
                  onClick={() => onChangePayment('parcelado')}
                >
                  {selectedPayment === 'parcelado' && (
                    <motion.span
                      layoutId="pay-tab-bg"
                      className="ed-pay-tab-bg"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  <span className="ed-pay-tab-label">
                    {cardOfferLabel(offer)}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="pay-tab-pix"
                  aria-controls="pay-panel"
                  tabIndex={selectedPayment === 'pix' ? 0 : -1}
                  aria-selected={selectedPayment === 'pix'}
                  data-testid="pay-toggle-pix"
                  className={`ed-pay-tab${
                    selectedPayment === 'pix' ? ' is-active' : ''
                  }`}
                  onClick={() => onChangePayment('pix')}
                >
                  {selectedPayment === 'pix' && (
                    <motion.span
                      layoutId="pay-tab-bg"
                      className="ed-pay-tab-bg"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  <span className="ed-pay-tab-label">
                    Pix à vista{offer?.pix.saving ? ` · -${offer.pix.saving}` : ''}
                  </span>
                </button>
              </div>

              {/* Monumental Price Display */}
              <div
                className="ed-price-stage"
                id="pay-panel"
                role="tabpanel"
                aria-labelledby={`pay-tab-${selectedPayment}`}
                aria-live="polite"
              >
                <AnimatePresence mode="wait">
                  {!offer ? (
                    <motion.div
                      key="unavailable"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.24 }}
                      data-testid="pricing-unavailable"
                    >
                      <span className="ed-price-eyebrow">
                        {pricingStatus === 'loading'
                          ? 'CARREGANDO OS VALORES VIGENTES'
                          : 'VALORES INDISPONÍVEIS NO MOMENTO'}
                      </span>
                      <p className="ed-price-sub">
                        {pricingStatus === 'loading'
                          ? 'Buscando a tabela de valores atual…'
                          : 'Não conseguimos carregar os valores agora. Atualize a página ou envie sua pré-matrícula: nossa equipe confirma o valor vigente no WhatsApp.'}
                      </p>
                    </motion.div>
                  ) : selectedPayment === 'parcelado' ? (
                    <motion.div
                      key="parcelado"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.24 }}
                    >
                      <span className="ed-price-eyebrow">
                        MAIS ESCOLHIDO · PARCELAMENTO NO CARTÃO
                      </span>
                      <div className="ed-price-hero">
                        <span className="ed-price-mul">Cartão de crédito</span>
                        <strong>em até {offer.card.installments}x</strong>
                      </div>
                      <p className="ed-price-sub">
                        O valor das parcelas aparece no checkout, antes de você confirmar · Liberação imediata após confirmação · Sem mensalidades extras.
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="pix"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.24 }}
                    >
                      <span className="ed-price-eyebrow ed-eyebrow-emerald">
                        {offer.pix.saving
                          ? `ECONOMIA DIRETA DE ${offer.pix.saving} NO PIX`
                          : 'PAGAMENTO À VISTA NO PIX'}
                      </span>
                      <div className="ed-price-hero">
                        {offer.pix.strike && (
                          <span className="ed-price-strike">{offer.pix.strike}</span>
                        )}
                        <strong>{offer.pix.price}</strong>
                      </div>
                      <p className="ed-price-sub">
                        Pagamento único à vista no Pix · Sem comprometer limite do cartão · Liberação instantânea.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="ed-offer-cta-row">
                <button
                  type="button"
                  className="ed-btn-gold"
                  data-testid="offer-primary-cta"
                  onClick={onOpenEnrollment}
                >
                  <span>
                    {!offer
                      ? 'Garantir minha vaga'
                      : selectedPayment === 'parcelado'
                        ? 'Garantir minha vaga no cartão'
                        : `Garantir por ${offer.pix.price} no Pix`}
                  </span>
                  <ArrowRight size={17} />
                </button>

                <button
                  type="button"
                  className="ed-btn-ghost-dark"
                  onClick={() =>
                    onChangePayment(selectedPayment === 'parcelado' ? 'pix' : 'parcelado')
                  }
                >
                  {selectedPayment === 'parcelado'
                    ? `Ou pagar${offer ? ` ${offer.pix.price}` : ''} no Pix${
                        offer?.pix.saving ? ` (-${offer.pix.saving})` : ''
                      }`
                    : `Ou parcelar no cartão${offer ? ` em até ${offer.card.installments}x` : ''}`}
                </button>
              </div>
            </div>

            {/* Right: Architectural Inclusion Ledger (Zero SaaS box clutter) */}
            <div className="ed-offer-right">
              <div className="ed-ledger-header">
                <span>TUDO O QUE ESTÁ INCLUÍDO NO PROGRAMA</span>
                <span>ENSINO MÉDIO OU FUNDAMENTAL</span>
              </div>

              <ol className="ed-deliverables-list">
                {OFFER_DELIVERABLES.map((item) => (
                  <li key={item.num} className="ed-deliverable-row">
                    <span className="ed-deliv-num">{item.num}</span>
                    <div className="ed-deliv-text">
                      <strong>{item.title}</strong>
                      <span>{item.note}</span>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="ed-guarantee-band">
                <ShieldCheck size={20} className="ed-guarantee-ic" aria-hidden="true" />
                <div>
                  <strong>Garantia legal incondicional de 7 dias (Art. 49 CDC)</strong>
                  <span>
                    Explore a plataforma sem pressão. Se decidir que ainda não é o momento, devolvemos 100% do valor pago.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          CHAPTER 04 — DÚVIDAS FREQUENTES (Asymmetric Sticky Editorial)
          ============================================================ */}
      <section
        id="duvidas"
        className="ed-section ed-ivory"
        aria-labelledby="duvidas-title"
      >
        <div className="ed-container">
          <div className="ed-chapter-bar">
            <span>04 · TRANSPARÊNCIA TOTAL</span>
            <span>PERGUNTAS FREQUENTES</span>
          </div>

          <div className="ed-faq-spread">
            <div className="ed-faq-left">
              <h2 id="duvidas-title" className="ed-display-h2">
                Sem letra miúda.
              </h2>
              <p className="ed-lead">
                Respostas diretas sobre validade nacional, prova presencial, prazos e garantia legal, exatamente como deve ser.
              </p>
              <button
                type="button"
                className="ed-link-action"
                onClick={onOpenEnrollment}
              >
                <span>Falar com um orientador na pré-matrícula</span>
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="ed-faq-right">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`ed-faq-row${isOpen ? ' is-open' : ''}`}
                  >
                    <button
                      type="button"
                      className="ed-faq-trigger"
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? `faq-panel-${item.id}` : undefined}
                      data-testid={`faq-${item.id}`}
                      onClick={() =>
                        setOpenFaqId((prev) => (prev === item.id ? '' : item.id))
                      }
                    >
                      <span className="ed-faq-num">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="ed-faq-q">{item.question}</span>
                      <span className="ed-faq-icon" aria-hidden="true">
                        <Plus size={19} />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.28,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="ed-faq-collapse"
                          id={`faq-panel-${item.id}`}
                        >
                          <p className="ed-faq-answer">{item.answer}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          CHAPTER 05 — PRÉ-MATRÍCULA (Architectural Closing Desk)
          ============================================================ */}
      <section
        id="matricula"
        className="ed-section ed-white"
        aria-labelledby="matricula-title"
      >
        <div className="ed-container">
          <div className="ed-chapter-bar">
            <span>05 · PRÓXIMO CAPÍTULO</span>
            <span>PRÉ-MATRÍCULA ONLINE · SEM COMPROMISSO</span>
          </div>

          <div className="ed-enroll-spread">
            {/* Left: Editorial Rolled-Diploma Photo + Closing Message + Live Summary */}
            <div className="ed-enroll-left">
              <div className="ed-enroll-photo-wrap">
                <div
                  className="ed-enroll-photo"
                  role="img"
                  aria-label="Diploma oficial enrolado com laço verde esmeralda e selo dourado"
                >
                  <TilePhoto
                    sheet={SUPLETIVO_ASSETS.gridC}
                    col={0}
                    row={0}
                    sizes={PHOTO_SIZES.enroll}
                  />
                </div>
                <span className="ed-enroll-photo-tag">
                  DIPLOMA VÁLIDO EM TODO O BRASIL
                </span>
              </div>

              <h2 id="matricula-title" className="ed-display-h2">
                Você parou. Hoje você recomeça.
              </h2>
              <p className="ed-lead">
                Envie sua pré-matrícula em menos de um minuto. Nossa equipe orienta você no WhatsApp com calma, clareza e respeito total à sua trajetória.
              </p>

              <div className="ed-trust-notes">
                <span>
                  <Clock size={15} aria-hidden="true" />
                  Retorno rápido em horário comercial no WhatsApp
                </span>
                <span>
                  <MessageCircle size={15} aria-hidden="true" />
                  Orientação humana sobre documentos e polo da prova
                </span>
                <span>
                  <Lock size={15} aria-hidden="true" />
                  Protegido pela LGPD (Lei nº 13.709/18)
                </span>
              </div>
            </div>

            {/* Right: Architectural Warm-Ivory Pre-Enrollment Desk */}
            <div className="ed-enroll-desk">
              <div className="ed-form-header">
                <h3>Solicitar pré-matrícula oficial</h3>
                <p>Três perguntas rápidas, uma de cada vez: WhatsApp, CPF e e-mail.</p>
              </div>
              <button
                type="button"
                className="ed-btn-emerald ed-btn-full"
                onClick={onOpenEnrollment}
                data-testid="enrollment-open"
              >
                <span>Quero meu diploma</span>
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          MONUMENTAL QUIET INSTITUTIONAL FOOTER
          ============================================================ */}
      <footer className="ed-footer">
        <div className="ed-container">
          <div className="ed-footer-signature" aria-hidden="true">
            Você parou. <span>Mas não acabou.</span>
          </div>

          <div className="ed-footer-row">
            <div className="ed-footer-brand-col">
              <a
                href="#top"
                className="ed-footer-brand"
                onClick={(e) => {
                  e.preventDefault();
                  onJumpSection('top');
                }}
              >
                <SupletivoBrandMark />
              </a>
              <p>
                Conclusão do Ensino Médio e do Ensino Fundamental com estudo 100% digital no celular, prova presencial oficial e certificação válida em todo o Brasil.
              </p>
            </div>

            <nav className="ed-footer-nav" aria-label="Links do rodapé">
              <button
                type="button"
                onClick={() => onJumpSection('requisitos')}
              >
                Requisitos (LDB)
              </button>
              <button
                type="button"
                onClick={() => onJumpSection('como-funciona')}
              >
                Como funciona
              </button>
              <button type="button" onClick={() => onJumpSection('preco')}>
                Investimento
              </button>
              <button type="button" onClick={() => onJumpSection('duvidas')}>
                Dúvidas
              </button>
              <button type="button" onClick={onOpenEnrollment}>
                Matrícula
              </button>
              <a href="/termos/">Termos de Uso</a>
              <a href="/privacidade/">Política de Privacidade</a>
            </nav>
          </div>

          <div className="ed-footer-legal">
            <span>
              © {__BUILD_YEAR__} Supletivo Brasil · Conclusão do Ensino Médio e do Ensino Fundamental amparada pela Lei Federal nº 9.394/96 (LDB, Art. 37 e 38), com certificação emitida por instituição parceira credenciada pelo CEE mediante prova presencial oficial e publicação em Diário Oficial.
            </span>
            <span>
              Garantia legal de 7 dias (Art. 49 CDC) · LGPD Lei nº 13.709/18
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
