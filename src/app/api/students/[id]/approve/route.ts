import { NextResponse } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. Teacher only (assistants cannot approve, SRS §3). Enforce server-side.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const s = db.approve(id);
  return s
    ? NextResponse.json(s)
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}
