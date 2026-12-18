"use client";

import { useState } from "react";
import {
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import Icon from "./Icon";
import { rememberPendingPurchase, type PendingPurchase } from "../lib/analytics";

interface Props {
  totalGrosze: number;
  email: string;
  firstName: string;
  metadata?: Record<string, string>;
  // Same ID produktów, ilości i kod rabatowy — kwotę liczy serwer (/api/stripe/intent).
  cart: { items: { id: string; qty: number }[]; couponCode: string };
  // Dane do zdarzenia GA4 „purchase” wysyłanego z przeglądarki po udanej płatności.
  purchase: PendingPurchase;
  onBeforeSubmit?: () => boolean;
  onSuccess: () => void;
}

export default function StripeCheckoutForm({ totalGrosze, email, firstName, metadata, cart, purchase, onBeforeSubmit, onSuccess }: Props) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    if (onBeforeSubmit && !onBeforeSubmit()) return;
    setLoading(true);
    setError(null);

    const { error: submitErr } = await elements.submit();
    if (submitErr) {
      setError(submitErr.message ?? "Sprawdź dane karty");
      setLoading(false);
      return;
    }

    const intentRes = await fetch("/api/stripe/intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cart, metadata }),
    });
    const { clientSecret, amount, error: intentErr } = await intentRes.json();
    if (intentErr || !clientSecret) {
      setError(intentErr === "Nieprawidłowy kod rabatowy"
        ? "Kod rabatowy jest już nieaktywny. Usuń go i spróbuj ponownie."
        : "Nie udało się przygotować płatności. Spróbuj ponownie.");
      setLoading(false);
      return;
    }
    // Serwer policzył inną kwotę niż widzi klient (np. zmiana ceny w trakcie) — nie pobieraj
    // pieniędzy „po cichu” w innej wysokości niż na ekranie.
    if (amount !== totalGrosze) {
      setError("Ceny w koszyku się zmieniły. Odśwież stronę i spróbuj ponownie.");
      setLoading(false);
      return;
    }

    rememberPendingPurchase(purchase);

    const { error: confirmErr } = await stripe.confirmPayment({
      elements,
      clientSecret,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/success`,
        payment_method_data: { billing_details: { name: firstName, email } },
      },
      redirect: "if_required",
    });

    if (confirmErr) {
      setError(confirmErr.message ?? "Błąd płatności. Spróbuj ponownie.");
      setLoading(false);
    } else {
      onSuccess();
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <PaymentElement
          options={{
            layout: "tabs",
            fields: { billingDetails: { name: "never", email: "never" } },
            wallets: { applePay: "auto", googlePay: "auto" },
            terms: { card: "never" },
          }}
        />
        {error && (
          <p className="text-sm text-red-500 flex items-center gap-2">
            <Icon name="error_outline" className="text-[16px]" />
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={!stripe || !elements || loading}
          className="w-full bg-tech-blue text-white py-5 rounded-2xl font-semibold text-sm tracking-wide transition-all shadow-lg hover:bg-primary flex items-center justify-center gap-2 active:scale-[0.98] btn-press disabled:opacity-60"
        >
          <Icon name={loading ? "hourglass_empty" : "lock"} className="text-[20px]" />
          {loading ? "Przetwarzam płatność..." : "Zapłać bezpiecznie"}
        </button>
      </form>
    </div>
  );
}
