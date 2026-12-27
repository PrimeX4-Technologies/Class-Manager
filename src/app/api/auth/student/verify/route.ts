import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. MOCK: any 6-digit code is accepted. The real server checks the code it sent,
// then issues a 7-day session bound to the device (FR-S1, risks table).
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    studentId?: string;
    code?: string;
  } | null;
  const id = body?.studentId?.trim().toUpperCase() ?? "";
  const s = db.getStudent(id);
  if (!s) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!/^\d{6}$/.test(body?.code ?? ""))
    return NextResponse.json(
      { error: "validation", reason: "invalid_code" },
      { status: 400 },
    );
  return NextResponse.json({ name: s.name, studentId: s.id });
}
