import { NextResponse } from "next/server";
import { db } from "@/server/mock-db";

// SRS §7: POST /api/students/:id/grace-extend (reason required)
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as {
    reason?: string;
    days?: number;
  };
  if (!body.reason?.trim())
    return NextResponse.json(
      { error: "validation", reason: "reason_required" },
      { status: 400 },
    );
  const s = db.extendGrace(id, Math.min(30, Math.max(1, body.days ?? 7)));
  return s
    ? NextResponse.json(s)
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}
