import { NextResponse, type NextRequest } from "next/server";
import { materials } from "@/server/mock-materials";

// Real server: staff only; assistants may create drafts only (SRS §3).
export async function GET() {
  return NextResponse.json({ items: materials.list() });
}

export async function POST(req: NextRequest) {
  const result = materials.save(await req.json().catch(() => null));
  if (result && "error" in result)
    return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
