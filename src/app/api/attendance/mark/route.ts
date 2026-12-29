import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";
import { syncAbsenceAlert } from "@/server/mock-messages";

// ASSUMED path. Marks (or clears) one student, returns the updated sheet.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const result = db.markAttendance(body);
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  const s = db.getStudent(body.studentId);
  if (s)
    syncAbsenceAlert(
      {
        templateKey: "absence",
        guardianName: s.guardianName,
        guardianPhone: s.guardianPhone,
        studentId: s.id,
        studentName: s.name,
        classId: body.classId,
        className: result.className,
        date: body.date,
      },
      body.status === "absent",
    );
  return NextResponse.json(result);
}
