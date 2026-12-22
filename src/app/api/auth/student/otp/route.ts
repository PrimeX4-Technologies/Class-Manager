import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. SRS FR-S1: student logs in with student ID + OTP sent to the GUARDIAN's phone (no password).
// Real server: rate-limit, send the OTP by SMS, never reveal whether an ID exists to anonymous callers.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    studentId?: string;
  } | null;
  const id = body?.studentId?.trim().toUpperCase();
  if (!id)
    return NextResponse.json(
      { error: "validation", reason: "id_required" },
      { status: 400 },
    );
  const s = db.getStudent(id);
  if (!s) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (s.enrollment === "pending")
    return NextResponse.json(
      { error: "access_denied", reason: "pending_approval" },
      { status: 403 },
    );
  const phone = s.guardianPhone.replace(/\s/g, "");
  return NextResponse.json({
    phoneMask: `${phone.slice(0, 3)} *** ${phone.slice(-4)}`,
  });
}
