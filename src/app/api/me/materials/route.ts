import { NextResponse, type NextRequest } from "next/server";
import { TODAY_ISO } from "@/lib/dates";
import { db } from "@/server/mock-db";
import { materials } from "@/server/mock-materials";

// MOCK: the id comes from the query. The real API must read it from the session.
export async function GET(req: NextRequest) {
  const s = db.getStudent(
    req.nextUrl.searchParams.get("studentId")?.toUpperCase() ?? "",
  );
  if (!s) return NextResponse.json({ error: "not_found" }, { status: 404 });
  // Access gate (SRS FR-A1): blocked students receive no material data at all.
  const reason =
    s.enrollment === "suspended"
      ? "suspended"
      : s.enrollment === "pending"
        ? "not_enrolled"
        : s.access === "locked"
          ? "overdue"
          : null;
  if (reason)
    return NextResponse.json(
      { error: "access_denied", reason },
      { status: 403 },
    );
  const items = materials
    .list()
    .filter((m) => m.classId === s.classId)
    .filter(
      (m) =>
        m.status === "published" ||
        (m.status === "scheduled" && !!m.publishOn && m.publishOn <= TODAY_ISO),
    );
  return NextResponse.json({
    items,
    className: s.className,
    graceLeft: s.access === "grace" ? s.graceLeft : null,
  });
}
