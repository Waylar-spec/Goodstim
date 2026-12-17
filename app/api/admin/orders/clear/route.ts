import { NextResponse } from "next/server";
import { getDb } from "../../../../lib/db";
import { cookies } from "next/headers";
import { verifyAdminToken, ADMIN_COOKIE } from "../../../../lib/adminAuth";

async function isAuthed() {
  const jar = await cookies();
  return verifyAdminToken(jar.get(ADMIN_COOKIE)?.value);
}

export async function DELETE() {
  if (!await isAuthed()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const sql = getDb();
  const result = await sql`DELETE FROM orders RETURNING id`;
  return NextResponse.json({ deleted: result.length });
}
