import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. Records a cash/bank/online payment. Teacher only: enforce server-side.
export async function POST(req: NextRequest) {
  const result = db.recordPayment(await req.json().catch(() => null));
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
