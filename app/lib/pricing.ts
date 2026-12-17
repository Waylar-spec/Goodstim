import {
  PRODUCTS,
  DEVICE_ID,
  DEVICE_ADDITIONAL_ID,
  TRAVEL_CASE_ID,
  TRAVEL_CASE_BUNDLE_PRICE,
  DEVICE_ADDITIONAL_PRICE,
  SHIPPING_FEE,
  type Product,
} from "./products";

// Jedno źródło prawdy o cenach koszyka — używa go koszyk w przeglądarce (do wyświetlania)
// i /api/stripe/intent (do pobrania pieniędzy). Serwer NIGDY nie bierze kwoty od klienta.

export type CartLine = { id: string; qty: number };
export type PricedLine = { product: Product; qty: number; unitPrice: number };

export const MAX_QTY_PER_LINE = 20;

// Etui i dodatkowe urządzenie mają cenę zestawu tylko wtedy, gdy główne urządzenie jest w koszyku.
export function unitPrice(product: Product, hasDevice: boolean): number {
  if (hasDevice && product.id === TRAVEL_CASE_ID) return TRAVEL_CASE_BUNDLE_PRICE;
  if (hasDevice && product.id === DEVICE_ADDITIONAL_ID) return DEVICE_ADDITIONAL_PRICE;
  return product.price;
}

// Zwraca null, gdy koszyk jest nieprawidłowy (nieznany lub niedostępny produkt, zła ilość).
export function priceCart(lines: unknown): PricedLine[] | null {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > PRODUCTS.length) return null;

  const seen = new Set<string>();
  const parsed: { product: Product; qty: number }[] = [];
  for (const line of lines) {
    const id = (line as CartLine)?.id;
    const qty = (line as CartLine)?.qty;
    if (typeof id !== "string" || seen.has(id)) return null;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_LINE) return null;
    const product = PRODUCTS.find((p) => p.id === id);
    if (!product || product.comingSoon) return null;
    seen.add(id);
    parsed.push({ product, qty });
  }

  const hasDevice = parsed.some((l) => l.product.id === DEVICE_ID);
  return parsed.map((l) => ({ ...l, unitPrice: unitPrice(l.product, hasDevice) }));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function cartTotals(lines: PricedLine[], discountPct: number, freeShipping: boolean) {
  const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.qty, 0));
  const discount = round2((subtotal * discountPct) / 100);
  const shipping = freeShipping ? 0 : SHIPPING_FEE;
  const total = round2(Math.max(0, subtotal - discount) + shipping);
  return { subtotal, discount, shipping, total, totalGrosze: Math.round(total * 100) };
}
