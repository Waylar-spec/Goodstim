declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

function gtag(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined" || !window.gtag) return;
  window.gtag("event", event, params);
}

// Consent Mode v2 — wywoływane z bannera cookies. Domyślne „denied” ustawia skrypt w layout.tsx.
export function updateConsent(granted: boolean) {
  if (typeof window === "undefined") return;
  const v = granted ? "granted" : "denied";
  window.gtag?.("consent", "update", {
    ad_storage: v,
    ad_user_data: v,
    ad_personalization: v,
    analytics_storage: v,
  });
  window.fbq?.("consent", granted ? "grant" : "revoke");
}

export function trackViewItem(item: { id: string; name: string; price: number }) {
  gtag("view_item", {
    currency: "PLN",
    value: item.price,
    items: [{ item_id: item.id, item_name: item.name, price: item.price, quantity: 1 }],
  });
}

export function trackAddToCart(item: { id: string; name: string; price: number; qty?: number }) {
  gtag("add_to_cart", {
    currency: "PLN",
    value: item.price * (item.qty ?? 1),
    items: [{ item_id: item.id, item_name: item.name, price: item.price, quantity: item.qty ?? 1 }],
  });
}

export function trackBeginCheckout(
  items: Array<{ product: { id: string; name: string; price: number }; qty: number }>,
  value: number
) {
  gtag("begin_checkout", {
    currency: "PLN",
    value,
    items: items.map(({ product, qty }) => ({
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      quantity: qty,
    })),
  });
}

export type PendingPurchase = {
  orderId: string;
  value: number;
  items: Array<{ id: string; name: string; qty: number; price: number }>;
};

export function trackPurchase(purchase: PendingPurchase) {
  gtag("purchase", {
    transaction_id: purchase.orderId,
    currency: "PLN",
    value: purchase.value,
    items: purchase.items.map((item) => ({
      item_id: item.id,
      item_name: item.name,
      price: item.price,
      quantity: item.qty,
    })),
  });
}

// Zakup wysyłamy z przeglądarki, bo tylko tak GA4 na pewno przypisze go do sesji, z której klient
// przyszedł (reklama, ChatGPT, wyszukiwarka) — zakup z serwera (webhook, Measurement Protocol) potrafi
// wylądować jako „(unassigned imported)”. Webhook wysyła ten sam transaction_id z opóźnieniem jako
// zapas; GA4 usuwa duplikat i zostawia wcześniejszy, czyli ten z przeglądarki.
//
// Dane zakupu zapisujemy przed potwierdzeniem płatności, bo BLIK / Przelewy24 / 3D Secure mogą
// przekierować na /checkout/success i wtedy strona kasy już nie istnieje.
const PENDING_PURCHASE_KEY = "gs_pending_purchase";
const SENT_PURCHASES_KEY = "gs_sent_purchases";

export function rememberPendingPurchase(purchase: PendingPurchase) {
  try {
    sessionStorage.setItem(PENDING_PURCHASE_KEY, JSON.stringify(purchase));
  } catch {}
}

// Wysyła zapamiętany zakup raz — odświeżenie strony sukcesu nie zdubluje go.
export function flushPendingPurchase() {
  if (typeof window === "undefined") return;
  try {
    const raw = sessionStorage.getItem(PENDING_PURCHASE_KEY);
    sessionStorage.removeItem(PENDING_PURCHASE_KEY);
    if (!raw) return;
    const purchase = JSON.parse(raw) as PendingPurchase;
    if (!purchase?.orderId) return;
    const sent: string[] = JSON.parse(localStorage.getItem(SENT_PURCHASES_KEY) ?? "[]");
    if (sent.includes(purchase.orderId)) return;
    trackPurchase(purchase);
    localStorage.setItem(SENT_PURCHASES_KEY, JSON.stringify([...sent, purchase.orderId].slice(-20)));
  } catch {}
}

export function trackViewCart(
  items: Array<{ product: { id: string; name: string; price: number }; qty: number }>,
  value: number
) {
  gtag("view_cart", {
    currency: "PLN",
    value,
    items: items.map(({ product, qty }) => ({
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      quantity: qty,
    })),
  });
}
