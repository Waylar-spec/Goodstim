import { getDb } from "./db";

export interface Coupon {
  discountPct: number;
  label: string;
  freeShipping?: boolean;
  affiliateCode?: string;
}

// Promocyjne kody (PREMIERA10, GOODSTIM10) tymczasowo wyłączone. Testowy GSTEST99
// (99% + darmowa wysyłka) usunięty po teście atrybucji GA4 — dodaj go tu ponownie na czas
// kolejnego testu checkoutu i usuń zaraz po nim, bo działa dla każdego, kto go zna.
const COUPONS: Record<string, Coupon> = {};

const AFFILIATE_DISCOUNT_PCT = 10;

export const normalizeCouponCode = (code: unknown) => String(code ?? "").trim().toUpperCase();

// Używane przez /api/coupon/validate (podgląd rabatu w koszyku) i /api/stripe/intent
// (faktyczna kwota) — dzięki temu rabat przy płatności jest zawsze ten, który zna serwer.
export async function resolveCoupon(code: unknown): Promise<Coupon | null> {
  const normalized = normalizeCouponCode(code);
  if (!normalized) return null;

  const coupon = COUPONS[normalized];
  if (coupon) return coupon;

  // Kod afilianta wpisany ręcznie działa jak kod rabatowy — daje 10% i przypisuje sprzedaż afiliantowi
  const sql = getDb();
  const rows = await sql`SELECT code, name FROM affiliates WHERE code = ${normalized} AND status = 'active'`;
  if (rows.length > 0) {
    return {
      discountPct: AFFILIATE_DISCOUNT_PCT,
      label: `Kod partnera ${String(rows[0].name).split(" ")[0]} — rabat ${AFFILIATE_DISCOUNT_PCT}%`,
      affiliateCode: rows[0].code as string,
    };
  }
  return null;
}
