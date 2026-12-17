import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { priceCart, cartTotals } from "../../../lib/pricing";
import { resolveCoupon, normalizeCouponCode } from "../../../lib/coupons";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Pola, które klient może przekazać do metadanych zamówienia — same dane kontaktowe, dostawa
// i atrybucja. Wszystko, co wpływa na pieniądze (produkty, ceny, rabat, wysyłka), liczy serwer.
const CLIENT_METADATA_KEYS = [
  "customer_name", "customer_email", "customer_phone",
  "delivery_method", "address_line1", "city", "postal_code", "inpost_locker",
  "want_invoice", "company_name", "nip", "order_number",
  "affiliate_code", "ga_client_id", "ga_session_id", "ga_consent", "gclid",
] as const;

// Stripe przyjmuje wartości metadanych do 500 znaków.
const clip = (v: unknown) => String(v ?? "").slice(0, 500);

export async function POST(req: NextRequest) {
  try {
    const { cart, metadata } = await req.json();

    // Kwotę liczymy wyłącznie z ID produktów i ilości — cena przysłana przez przeglądarkę
    // byłaby do podmienienia w narzędziach deweloperskich (zapłata 1 zł za urządzenie).
    const lines = priceCart(cart?.items);
    if (!lines) {
      return NextResponse.json({ error: "Nieprawidłowy koszyk" }, { status: 400 });
    }

    const couponCode = normalizeCouponCode(cart?.couponCode);
    const coupon = couponCode ? await resolveCoupon(couponCode) : null;
    if (couponCode && !coupon) {
      return NextResponse.json({ error: "Nieprawidłowy kod rabatowy" }, { status: 400 });
    }

    const totals = cartTotals(lines, coupon?.discountPct ?? 0, coupon?.freeShipping === true);
    if (totals.totalGrosze < 100) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    const meta: Record<string, string> = {};
    const clientMeta = (metadata ?? {}) as Record<string, unknown>;
    for (const key of CLIENT_METADATA_KEYS) {
      if (clientMeta[key] != null && clientMeta[key] !== "") meta[key] = clip(clientMeta[key]);
    }
    // Kod partnera wpisany jako kupon ma pierwszeństwo przed partnerem z linku (cookie gs_ref).
    if (coupon?.affiliateCode) meta.affiliate_code = coupon.affiliateCode;
    meta.shipping_fee = String(totals.shipping);
    meta.coupon_code = coupon ? couponCode : "";
    meta.discount_pct = coupon ? String(coupon.discountPct) : "";
    // Nie przycinamy — ucięty JSON wywaliłby webhook po pobraniu pieniędzy. Za długi = odrzucamy.
    const itemsJson = JSON.stringify(lines.map((l) => ({
      name: l.product.name, subtitle: l.product.subtitle, qty: l.qty, price: l.unitPrice,
    })));
    if (itemsJson.length > 500) {
      console.error(`items_json za długi dla metadanych Stripe (${itemsJson.length} znaków)`);
      return NextResponse.json({ error: "Koszyk jest zbyt duży" }, { status: 400 });
    }
    meta.items_json = itemsJson;

    const intent = await stripe.paymentIntents.create({
      amount: totals.totalGrosze,
      currency: "pln",
      automatic_payment_methods: { enabled: true },
      metadata: meta,
    });

    // amount wraca do przeglądarki, żeby mogła się upewnić, że klient zapłaci tyle, ile widzi.
    return NextResponse.json({ clientSecret: intent.client_secret, amount: totals.totalGrosze });
  } catch (err) {
    console.error("Stripe intent error:", err);
    return NextResponse.json({ error: "Nie udało się przygotować płatności" }, { status: 500 });
  }
}
