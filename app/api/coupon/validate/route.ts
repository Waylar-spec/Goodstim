import { NextRequest, NextResponse } from "next/server";
import { resolveCoupon } from "../../../lib/coupons";

export async function POST(req: NextRequest) {
  const { code } = await req.json();
  if (!code) return NextResponse.json({ error: "Brak kodu" }, { status: 400 });

  const coupon = await resolveCoupon(code);
  if (coupon) return NextResponse.json({ valid: true, ...coupon });

  return NextResponse.json({ error: "Nieprawidłowy kod rabatowy" }, { status: 404 });
}
