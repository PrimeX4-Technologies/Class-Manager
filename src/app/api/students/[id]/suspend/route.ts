import { NextResponse } from "next/server";
import { db } from "@/server/mock-db";

// SRS §7: POST /api/students/:id/suspend (suspend / unsuspend)
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { suspended?: boolean };
  const s = db.setSuspended(id, body.suspended ?? true);
  return s
    ? NextResponse.json(s)
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}
