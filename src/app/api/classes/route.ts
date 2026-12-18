import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED paths (v1.0 API list not in the SRS yet). Create/edit: teacher only, enforce server-side.
export async function GET() {
  return NextResponse.json({ items: db.listClasses() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const result = db.createClass(body);
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
