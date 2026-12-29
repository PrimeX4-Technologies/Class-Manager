import { NextResponse } from "next/server";
import { db } from "@/server/mock-db";
import { messagesOf } from "@/server/mock-messages";

// NFR-6: everything held about one student. Teacher only: enforce server-side.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const student = db.getStudent(id);
  if (!student)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({
    student,
    consentAt: db.consentOf(student.id),
    fees: db.myFees(student.id),
    attendance: db.myAttendance(student.id),
    messages: messagesOf(student.id),
  });
}
