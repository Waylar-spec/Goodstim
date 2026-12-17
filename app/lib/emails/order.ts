import { Resend } from "resend";
import { escapeHtml } from "./escape";

const resend = new Resend(process.env.RESEND_API_KEY);

type OrderItem = { name: string; subtitle: string; qty: number; price: number };

function orderEmailHtml(params: {
  firstName: string;
  orderNumber: string;
  items: OrderItem[];
  total: number;
  deliveryMethod?: string;
  lockerPoint?: string;
}) {
  const { total, deliveryMethod } = params;
  const firstName = escapeHtml(params.firstName);
  const orderNumber = escapeHtml(params.orderNumber);
  const lockerPoint = escapeHtml(params.lockerPoint);
  const items = params.items.map((i) => ({ ...i, name: escapeHtml(i.name), subtitle: escapeHtml(i.subtitle) }));
  const formatPLN = (n: number) =>
    new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(n);

  const rows = items
    .map(
      (i) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #E5F6EF">
          <strong style="color:#252537">${i.name}</strong><br/>
          <span style="color:#718096;font-size:13px">${i.subtitle} · szt. ${i.qty}</span>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #E5F6EF;text-align:right;font-weight:600;color:#252537">
          ${formatPLN(i.price * i.qty)}
        </td>
      </tr>`
    )
    .join("");

  const isPaczkomat = deliveryMethod === "inpost";
  const deliveryLabel = isPaczkomat ? "InPost Paczkomat" : "InPost Kurier";
  const deliveryNote = isPaczkomat
    ? `Paczkomat: <strong>${lockerPoint || "wybrany przez Ciebie"}</strong>`
    : "Kurier dostarczy pod wskazany adres";

  return `<!DOCTYPE html>
<html lang="pl">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f7fdf9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f7fdf9;padding:40px 0">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">

        <!-- Header -->
        <tr><td style="background:#252537;padding:32px 40px;border-radius:16px 16px 0 0;text-align:center">
          <span style="font-size:28px;font-weight:800;color:#2AE5A5;letter-spacing:-0.5px">GoodStim</span>
        </td></tr>

        <!-- Body -->
        <tr><td style="background:#ffffff;padding:40px;border-radius:0 0 16px 16px">
          <h1 style="font-size:24px;font-weight:700;color:#252537;margin:0 0 8px">
            Dziękujemy, ${firstName}! 🎉
          </h1>
          <p style="color:#718096;font-size:15px;margin:0 0 32px;line-height:1.6">
            Twoje zamówienie <strong style="color:#252537">#${orderNumber}</strong> zostało przyjęte i jest w realizacji.
          </p>

          <!-- Order table -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px">
            ${rows}
            <tr>
              <td style="padding-top:16px;font-size:18px;font-weight:700;color:#252537">Razem</td>
              <td style="padding-top:16px;text-align:right;font-size:18px;font-weight:700;color:#0057B8">${formatPLN(total)}</td>
            </tr>
          </table>

          <!-- Delivery info -->
          <div style="background:#f7fdf9;border:1px solid #E5F6EF;border-radius:12px;padding:20px;margin-bottom:20px">
            <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#718096;text-transform:uppercase;letter-spacing:0.5px">Dostawa</p>
            <p style="margin:0 0 4px;color:#252537;font-weight:600;font-size:15px">📦 ${deliveryLabel}</p>
            <p style="margin:0;color:#718096;font-size:14px">${deliveryNote}</p>
            <p style="margin:8px 0 0;color:#718096;font-size:13px">Wysyłka w ciągu <strong style="color:#252537">1–2 dni roboczych</strong></p>
          </div>

          <!-- Tracking placeholder -->
          <div style="background:#EEF4FF;border-left:4px solid #0057B8;padding:16px 20px;border-radius:8px;margin-bottom:32px">
            <p style="margin:0;color:#252537;font-size:14px;font-weight:600">🔍 Numer śledzenia</p>
            <p style="margin:6px 0 0;color:#4A5568;font-size:13px;line-height:1.6">
              Wyślemy Ci osobnego maila z numerem śledzenia InPost, gdy tylko nadamy paczkę.
            </p>
          </div>

          <!-- CTA -->
          <div style="text-align:center;margin-bottom:32px">
            <a href="https://goodstim.pl/the-science" style="display:inline-block;background:#0057B8;color:#ffffff;font-weight:700;font-size:14px;padding:16px 32px;border-radius:50px;text-decoration:none">
              Poznaj naukę za GoodStim →
            </a>
          </div>

          <p style="color:#a0aec0;font-size:13px;text-align:center;margin:0">
            Masz pytania? Napisz na <a href="mailto:kontakt@goodstim.pl" style="color:#2AE5A5">kontakt@goodstim.pl</a>
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="padding:24px 40px;text-align:center">
          <p style="color:#a0aec0;font-size:12px;margin:0">
            © 2025 GoodStim · Urządzenie do użytku wellness, nie medycznego
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// Wywoływane bezpośrednio z webhooka Stripe. Wcześniej był to publiczny endpoint
// /api/email/order, przez który każdy mógł wysłać dowolny „potwierdzenie zamówienia” na dowolny adres.
// Nie rzuca wyjątków — błąd maila nie może zatrzymać reszty webhooka.
export async function sendOrderConfirmationEmail(params: {
  email: string;
  firstName: string;
  orderNumber: string;
  items: OrderItem[];
  total: number;
  deliveryMethod?: string;
  lockerPoint?: string;
}) {
  const { email, firstName, orderNumber, items, total, deliveryMethod, lockerPoint } = params;
  if (!email || !items?.length) return;
  try {
    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM ?? "GoodStim <onboarding@resend.dev>",
      to: email,
      subject: `Potwierdzenie zamówienia #${orderNumber} — GoodStim`,
      html: orderEmailHtml({ firstName: firstName || "Kliencie", orderNumber, items, total, deliveryMethod, lockerPoint }),
    });
    if (error) console.error("Customer email error:", error);
  } catch (e) {
    console.error("Customer email error:", e);
  }
}
