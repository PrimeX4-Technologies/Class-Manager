import { NextResponse, type NextRequest } from "next/server";
import { sendMessages } from "@/server/mock-messages";

// ASSUMED path. Sends queued or failed messages: { ids: string[] } or { all: true }. Teacher and assistant (SRS §3).
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    ids?: unknown;
    all?: unknown;
  } | null;
  if (body?.all === true) return NextResponse.json(sendMessages("all"));
  const ids = body?.ids;
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.some((i) => typeof i !== "string")
  )
    return NextResponse.json(
      { error: "validation", reason: "ids_required" },
      { status: 400 },
    );
  return NextResponse.json(sendMessages(ids as string[]));
}
