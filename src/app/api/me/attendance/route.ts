import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. MOCK: the id comes from the query. The real API must read it from the session.
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("studentId")?.toUpperCase() ?? "";
  const items = db.myAttendance(id);
  if (!items) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ items });
}
