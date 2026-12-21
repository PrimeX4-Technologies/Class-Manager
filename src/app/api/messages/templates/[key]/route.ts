import { NextResponse, type NextRequest } from "next/server";
import { updateTemplate } from "@/server/mock-messages";

// ASSUMED path. Teacher only (assistants can only view templates): enforce server-side.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  const result = updateTemplate(key, await req.json().catch(() => null));
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
