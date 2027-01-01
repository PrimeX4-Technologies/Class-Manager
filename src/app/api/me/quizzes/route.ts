import { NextResponse, type NextRequest } from "next/server";
import { attempts } from "@/server/mock-attempts";
import { db } from "@/server/mock-db";

// MOCK: the id comes from the request. The real API must read it from the session.
function gate(id: string) {
  const s = db.getStudent(id.toUpperCase());
  if (!s)
    return { res: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  const reason =
    s.enrollment === "suspended"
      ? "suspended"
      : s.enrollment === "pending"
        ? "not_enrolled"
        : s.access === "locked"
          ? "overdue"
          : null;
  if (reason)
    return {
      res: NextResponse.json(
        { error: "access_denied", reason },
        { status: 403 },
      ),
    };
  return { s };
}

export async function GET(req: NextRequest) {
  const { s, res } = gate(req.nextUrl.searchParams.get("studentId") ?? "");
  if (!s) return res;
  return NextResponse.json({
    className: s.className,
    items: attempts.list(s.id, s.classId),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const { s, res } = gate(String(body?.studentId ?? ""));
  if (!s) return res;
  const result = body.answers
    ? attempts.submit(s.id, s.classId, body.quizId, body.answers)
    : attempts.start(s.id, s.classId, body.quizId);
  if (!result)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(result, { status: "error" in result ? 400 : 200 });
}
