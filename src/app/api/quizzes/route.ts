import { NextResponse, type NextRequest } from "next/server";
import { quizzes } from "@/server/mock-quizzes";

// Real server: staff only; only the teacher may create quizzes.
export async function GET() {
  return NextResponse.json({ items: quizzes.list() });
}

export async function POST(req: NextRequest) {
  const result = quizzes.save(await req.json().catch(() => null));
  if (result && "error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}