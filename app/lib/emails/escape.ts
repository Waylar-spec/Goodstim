// Dane z formularza zamówienia (imię, paczkomat, nazwy) trafiają do HTML maili — bez escapowania
// ktoś mógłby wstrzyknąć własne linki lub treść do maila wysyłanego z domeny GoodStim.
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
