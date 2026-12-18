import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. Marks (or clears) one student, returns the updated sheet.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const result = db.markAttendance(body);
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
