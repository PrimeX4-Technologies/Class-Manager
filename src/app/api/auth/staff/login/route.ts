import { NextResponse, type NextRequest } from "next/server";
import { users } from "@/server/mock-users";

// ASSUMED path. MOCK: the real server issues a session here.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const result = users.login(
    String(body?.email ?? ""),
    String(body?.password ?? ""),
  );
  if ("error" in result) return NextResponse.json(result, { status: 401 });
  return NextResponse.json(result);
}