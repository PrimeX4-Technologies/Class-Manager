import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path. Marks every unmarked student present, returns the updated sheet.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    classId?: string;
    date?: string;
  };
  const result = db.markAllPresent(body.classId ?? "", body.date ?? "");
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
