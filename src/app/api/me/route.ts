import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. The signed-in student's own record (SRS FR-S2, FR-S8).
// Deliberately leaves out fees and amounts: students must not see them. MOCK: the id comes from the query.
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("studentId")?.toUpperCase() ?? "";
  const s = db.getStudent(id);
  if (!s) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({
    id: s.id,
    name: s.name,
    classId: s.classId,
    className: s.className,
    enrollment: s.enrollment,
    access: s.access,
    graceLeft: s.graceLeft,
  });
}
