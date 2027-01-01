import { NextResponse, type NextRequest } from "next/server";
import { applyResult, quizResults } from "@/server/mock-results";

// Real server: teacher only, checked from the session.
export async function GET(req: NextRequest) {
  const result = quizResults(req.nextUrl.searchParams.get("quizId") ?? "");
  return result
    ? NextResponse.json(result)
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "validation" }, { status: 400 });
  const reason = applyResult(String(body.quizId), body);
  if (reason)
    return NextResponse.json({ error: "validation", reason }, { status: 400 });
  return NextResponse.json({ ok: true });
}
