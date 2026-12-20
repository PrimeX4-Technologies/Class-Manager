import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. GET /api/attendance?class=<slug>&date=YYYY-MM-DD
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const result = db.attendanceSheet(p.get("class") ?? "", p.get("date") ?? "");
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
