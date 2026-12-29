// Offer prices ("3 pieces for 99", "shampoo for 30 with a soap").
// Used by BOTH the website (cart, product pages) and the payment functions, so
// the price a customer sees is always the price they are charged. Keep this
// file free of imports: it runs in the browser and in Deno.

export interface OffersConfig {
  enabled: boolean;
  /** Total price of `qty` pieces of one product. More pieces cost the same per piece as the best tier. */
  tiers: { productId: string; qty: number; price: number; off?: true }[];
  /** Lower price of a product when bought with another one (one for each piece of the other product). */
  together: { productId: string; withProductId: string; price: number; off?: true }[];
}

export interface PricedLine {
  productId: string;
  quantity: number;
  /** At the normal single price. */
  subtotal: number;
  /** What the customer pays. */
  total: number;
}

export interface PricedCart {
  lines: PricedLine[];
  subtotal: number;
  total: number;
  saved: number;
}

/** Row of the site_content table that holds the offers (edited in Admin → العروض). */
export const OFFERS_SECTION = "offers";
export const NO_OFFERS: OffersConfig = { enabled: false, tiers: [], together: [] };

const round2 = (n: number) => Math.round(n * 100) / 100;
const validPrice = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n > 0;

const off = (t: { off?: unknown }) => (t.off === true ? { off: true as const } : {});

/**
 * The saved offers, including the ones switched off one by one (only the admin
 * panel needs those). Anything unreadable is dropped: a bad row must never give
 * a wrong price.
 */
export function readOffers(raw: unknown): OffersConfig {
  const r = (raw ?? {}) as Partial<OffersConfig>;
  return {
    enabled: r.enabled === true,
    tiers: (Array.isArray(r.tiers) ? r.tiers : [])
      .filter((t) => typeof t?.productId === "string" && Number.isInteger(t.qty) && t.qty > 1 && validPrice(t.price))
      .map((t) => ({ productId: t.productId, qty: t.qty, price: round2(t.price), ...off(t) })),
    together: (Array.isArray(r.together) ? r.together : [])
      .filter((t) => typeof t?.productId === "string" && typeof t.withProductId === "string" && t.productId !== t.withProductId && validPrice(t.price))
      .map((t) => ({ productId: t.productId, withProductId: t.withProductId, price: round2(t.price), ...off(t) })),
  };
}

/** The offers that are switched on: what the website shows and the customer pays. */
export function normalizeOffers(raw: unknown): OffersConfig {
  const saved = readOffers(raw);
  return { ...saved, tiers: saved.tiers.filter((t) => !t.off), together: saved.together.filter((t) => !t.off) };
}

/**
 * The quantity offers that really help at today's single price: each step must
 * cost more in total and less per piece than the one before. If the single
 * price is changed so that an offer makes no sense, it disappears by itself.
 */
export function activeTiers(offers: OffersConfig, productId: string, unitPrice: number): { qty: number; price: number }[] {
  if (!offers.enabled) return [];
  const active: { qty: number; price: number }[] = [];
  let previous = { qty: 1, price: unitPrice };
  for (const { qty, price } of offers.tiers.filter((t) => t.productId === productId).sort((a, b) => a.qty - b.qty)) {
    if (qty > previous.qty && price > previous.price && price / qty < previous.price / previous.qty) {
      previous = { qty, price };
      active.push(previous);
    }
  }
  return active;
}

export function priceCart(
  items: { productId: string; quantity: number; unitPrice: number }[],
  offers: OffersConfig,
): PricedCart {
  const lines = items.map(({ productId, quantity, unitPrice }): PricedLine => {
    const subtotal = round2(unitPrice * quantity);
    let total = subtotal;

    const tier = activeTiers(offers, productId, unitPrice).filter((t) => t.qty <= quantity).pop();
    if (tier) total = Math.min(total, round2((tier.price * quantity) / tier.qty));

    for (const rule of offers.enabled ? offers.together : []) {
      if (rule.productId !== productId || rule.price >= unitPrice) continue;
      const others = items.filter((i) => i.productId === rule.withProductId).reduce((s, i) => s + i.quantity, 0);
      const reduced = Math.min(quantity, others);
      total = Math.min(total, round2(rule.price * reduced + unitPrice * (quantity - reduced)));
    }
    return { productId, quantity, subtotal, total };
  });

  const subtotal = round2(lines.reduce((s, l) => s + l.subtotal, 0));
  const total = round2(lines.reduce((s, l) => s + l.total, 0));
  return { lines, subtotal, total, saved: round2(subtotal - total) };
}
