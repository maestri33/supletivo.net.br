import { useEffect, useState } from 'react';
import { API_BASE_URL } from './api-base';

/** Price table as served by `GET /v1/catalog/pricing` and frozen in `POST /v1/leads` (`pricing_snapshot`). */
export interface PricingTable {
  pix: string;
  card: { installments: number; installment: string; total: string };
  promo_pix: string;
  promo_card?: { installments: number; installment: string; total: string } | null;
  anchor_full: string;
  updated_at?: string;
}

/**
 * Display-ready offer derived from a price table. Nothing in here is hard-coded.
 * The only price the page shows is the Pix / cash one: card installments are shown as a count only,
 * because the card interest is paid by the buyer and the final installment value is only known at checkout.
 */
export interface Offer {
  card: { installments: number };
  pix: { price: string; strike: string | null; saving: string | null };
}

export type PricingStatus = 'loading' | 'ready' | 'unavailable';

const PRICING_TIMEOUT_MS = 8000;

/** "159.90" -> 15990. Anything that is not a plain positive decimal is rejected. */
function toCents(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(raw.trim())) return null;
  const [reais, cents = ''] = raw.trim().split('.');
  const value = Number(reais) * 100 + Number(cents.padEnd(2, '0'));
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function formatCents(cents: number): string {
  const reais = Math.floor(cents / 100);
  const rest = cents % 100;
  const base = new Intl.NumberFormat('pt-BR').format(reais);
  return rest === 0 ? `R$ ${base}` : `R$ ${base},${String(rest).padStart(2, '0')}`;
}

function parseCardOption(raw: unknown): PricingTable['card'] | null {
  if (!raw || typeof raw !== 'object') return null;
  const { installments, installment, total } = raw as Record<string, unknown>;
  if (
    typeof installments !== 'number' ||
    !Number.isInteger(installments) ||
    installments < 1 ||
    installments > 24 ||
    toCents(installment) === null ||
    toCents(total) === null
  ) {
    return null;
  }
  return { installments, installment: installment as string, total: total as string };
}

/** Validates an unknown API payload; returns `null` when it is not a usable price table. */
export function parsePricing(raw: unknown): PricingTable | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const card = parseCardOption(data.card);
  if (!card || toCents(data.pix) === null || toCents(data.promo_pix) === null) return null;
  const promoCard = data.promo_card == null ? null : parseCardOption(data.promo_card);
  if (data.promo_card != null && !promoCard) return null;
  return {
    pix: data.pix as string,
    card,
    promo_pix: data.promo_pix as string,
    promo_card: promoCard,
    anchor_full: typeof data.anchor_full === 'string' ? data.anchor_full : '',
    updated_at: typeof data.updated_at === 'string' ? data.updated_at : undefined,
  };
}

/**
 * Derives what the page shows from the table: the promotional card/Pix price wins when the table has one,
 * and the strike-through / saving only exist when `anchor_full` is above the Pix price actually offered.
 */
export function buildOffer(table: PricingTable | null): Offer | null {
  if (!table) return null;
  const card = table.promo_card ?? table.card;
  const pixCents = toCents(table.pix);
  const promoPixCents = toCents(table.promo_pix);
  const anchorCents = toCents(table.anchor_full);
  if (pixCents === null || promoPixCents === null) return null;
  const priceCents = promoPixCents <= pixCents ? promoPixCents : pixCents;
  const hasStrike = anchorCents !== null && anchorCents > priceCents;
  return {
    card: { installments: card.installments },
    pix: {
      price: formatCents(priceCents),
      strike: hasStrike ? formatCents(anchorCents) : null,
      saving: hasStrike ? formatCents(anchorCents - priceCents) : null,
    },
  };
}

/** "Cartão de crédito em até Nx" (no amount), or a neutral label while the table is not available. */
export function cardOfferLabel(offer: Offer | null): string {
  return offer ? `Cartão de crédito em até ${offer.card.installments}x` : 'Cartão de crédito';
}

/** "R$ x à vista no Pix", or a neutral label while the table is not available. */
export function pixOfferLabel(offer: Offer | null): string {
  return offer ? `${offer.pix.price} à vista no Pix` : 'Pix à vista';
}

async function fetchPricing(): Promise<PricingTable | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), PRICING_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE_URL}/v1/catalog/pricing`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return parsePricing(await response.json().catch(() => null));
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

let pricingRequest: Promise<PricingTable | null> | null = null;

/** One shared request per page load; a failed request is retried by the next caller. */
export function loadPricing(): Promise<PricingTable | null> {
  if (!pricingRequest) {
    pricingRequest = fetchPricing().then((table) => {
      if (!table) pricingRequest = null;
      return table;
    });
  }
  return pricingRequest;
}

/** Current offer from the API price table; `offer` stays `null` until (and unless) the API answers. */
export function usePricing(): { status: PricingStatus; offer: Offer | null } {
  const [state, setState] = useState<{ status: PricingStatus; offer: Offer | null }>({
    status: 'loading',
    offer: null,
  });
  useEffect(() => {
    let active = true;
    loadPricing().then((table) => {
      if (!active) return;
      const offer = buildOffer(table);
      setState({ status: offer ? 'ready' : 'unavailable', offer });
    });
    return () => {
      active = false;
    };
  }, []);
  return state;
}
