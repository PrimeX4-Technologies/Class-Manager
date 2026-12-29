import { NextResponse } from "next/server";
import { db } from "@/server/mock-db";
import { deleteMessagesOf } from "@/server/mock-messages";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const s = db.getStudent(id);
  return s
    ? NextResponse.json(s)
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}

// NFR-6: delete on request. Teacher only: enforce server-side.
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!db.deleteStudent(id))
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  deleteMessagesOf(id);
  return NextResponse.json({ ok: true });
}
