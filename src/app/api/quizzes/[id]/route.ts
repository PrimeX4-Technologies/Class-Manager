import { NextResponse, type NextRequest } from "next/server";
import { quizzes } from "@/server/mock-quizzes";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const result = quizzes.save(await req.json().catch(() => null), id);
  if (!result)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(result, { status: "error" in result ? 400 : 200 });
}
