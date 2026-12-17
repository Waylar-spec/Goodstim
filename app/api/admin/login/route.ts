import { NextRequest, NextResponse } from "next/server";
import { getDb } from "../../../lib/db";
import { checkAdminPassword, createAdminToken, ADMIN_COOKIE, ADMIN_SESSION_SECONDS } from "../../../lib/adminAuth";

// Limit nieudanych prób z jednego IP — bez niego hasło dałoby się zgadywać bez końca.
const MAX_FAILED = 5;
const WINDOW_MINUTES = 15;

function clientIp(req: NextRequest): string {
  // Na Vercelu x-real-ip / x-forwarded-for ustawia platforma, klient nie może ich podmienić.
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

async function ensureTable() {
  const sql = getDb();
  await sql`
    CREATE TABLE IF NOT EXISTS admin_login_attempts (
      id SERIAL PRIMARY KEY,
      ip TEXT NOT NULL,
      attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  return sql;
}

// Gdy baza nie odpowiada, nie blokujemy logowania (inaczej awaria bazy zamknęłaby panel) —
// samo hasło dalej obowiązuje, a błąd trafia do logów.
async function failedAttempts(ip: string): Promise<number> {
  try {
    const sql = await ensureTable();
    const rows = await sql`
      SELECT COUNT(*)::int AS n FROM admin_login_attempts
      WHERE ip = ${ip} AND attempted_at > NOW() - make_interval(mins => ${WINDOW_MINUTES})
    `;
    return rows[0]?.n ?? 0;
  } catch (e) {
    console.error("Admin login rate-limit check failed:", e);
    return 0;
  }
}

async function recordFailure(ip: string) {
  try {
    const sql = await ensureTable();
    await sql`INSERT INTO admin_login_attempts (ip) VALUES (${ip})`;
    await sql`DELETE FROM admin_login_attempts WHERE attempted_at < NOW() - INTERVAL '1 day'`;
  } catch (e) {
    console.error("Admin login rate-limit record failed:", e);
  }
}

async function clearFailures(ip: string) {
  try {
    const sql = await ensureTable();
    await sql`DELETE FROM admin_login_attempts WHERE ip = ${ip}`;
  } catch (e) {
    console.error("Admin login rate-limit clear failed:", e);
  }
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);

  if ((await failedAttempts(ip)) >= MAX_FAILED) {
    console.warn(`Admin login zablokowany dla IP ${ip} (za dużo nieudanych prób)`);
    return NextResponse.json(
      { error: `Za dużo nieudanych prób. Spróbuj ponownie za ${WINDOW_MINUTES} minut.` },
      { status: 429 }
    );
  }

  const { password } = await req.json().catch(() => ({ password: undefined }));
  if (!checkAdminPassword(password)) {
    await recordFailure(ip);
    return NextResponse.json({ error: "Błędne hasło" }, { status: 401 });
  }

  await clearFailures(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createAdminToken(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: ADMIN_SESSION_SECONDS,
    path: "/",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
