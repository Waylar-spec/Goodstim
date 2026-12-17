import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Sesja admina: cookie gs_admin trzyma podpisany token „<wygaśnięcie>.<podpis>”, a nie samo hasło.
// Wyciek cookie (np. z kopii przeglądarki) nie zdradza hasła, token sam wygasa, a zmiana
// ADMIN_PASSWORD w Vercel od razu unieważnia wszystkie wydane sesje.

export const ADMIN_COOKIE = "gs_admin";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 30; // 30 dni

function signingKey(): Buffer | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return createHash("sha256").update(`gs-admin-session:${password}`).digest();
}

function sign(key: Buffer, payload: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkAdminPassword(candidate: unknown): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || typeof candidate !== "string") return false;
  // Porównanie skrótów: stała długość, więc czas porównania nie zdradza długości ani prefiksu hasła.
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(password).digest();
  return timingSafeEqual(a, b);
}

export function createAdminToken(): string {
  const key = signingKey();
  if (!key) throw new Error("ADMIN_PASSWORD not set");
  const expires = String(Date.now() + ADMIN_SESSION_SECONDS * 1000);
  return `${expires}.${sign(key, expires)}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  const key = signingKey();
  if (!key || !token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || !/^\d+$/.test(expires)) return false;
  if (Number(expires) < Date.now()) return false;
  return safeEqual(signature, sign(key, expires));
}
