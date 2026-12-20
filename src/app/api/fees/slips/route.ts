import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. Upload a bank slip for review. Teachers and assistants may upload (SRS §3).
export async function POST(req: NextRequest) {
  const result = db.uploadSlip(await req.json().catch(() => null));
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
