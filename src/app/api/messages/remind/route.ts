import { NextResponse, type NextRequest } from "next/server";
import { CURRENT_MONTH } from "@/lib/dates";
import { formatMonth, formatRs } from "@/lib/format";
import { db } from "@/server/mock-db";
import { sendNow } from "@/server/mock-messages";

// ASSUMED path. Sends the "Fee reminder" template to one student's guardian. Teacher and assistant (SRS §3).
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    studentId?: string;
    month?: string;
  } | null;
  const s = body?.studentId ? db.getStudent(body.studentId) : null;
  if (!s) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const result = sendNow({
    templateKey: "fee_reminder",
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    studentId: s.id,
    studentName: s.name,
    classId: s.classId,
    className: s.className,
    vars: {
      month: formatMonth(body?.month ?? CURRENT_MONTH),
      amount: formatRs(s.monthlyFee),
    },
  });
  if ("error" in result)
    return NextResponse.json(
      { error: "validation", reason: result.error },
      { status: 400 },
    );
  return NextResponse.json(result, { status: 201 });
}
