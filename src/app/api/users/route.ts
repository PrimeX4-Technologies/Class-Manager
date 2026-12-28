import { NextResponse, type NextRequest } from "next/server";
import { users } from "@/server/mock-users";

// ASSUMED path. Teacher only: enforce server-side.
export async function GET() {
  return NextResponse.json({ items: users.list() });
}

export async function POST(req: NextRequest) {
  const result = users.create(await req.json().catch(() => null));
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
