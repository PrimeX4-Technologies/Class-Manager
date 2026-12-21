import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED paths. GET: any signed-in user (receipts need it). PATCH: teacher only, enforce server-side.
export async function GET() {
  return NextResponse.json(db.getShop());
}

export async function PATCH(req: NextRequest) {
  const result = db.updateShop(await req.json().catch(() => null));
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
