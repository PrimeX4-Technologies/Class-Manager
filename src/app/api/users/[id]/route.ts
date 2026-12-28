import { NextResponse, type NextRequest } from "next/server";
import { users } from "@/server/mock-users";

// ASSUMED path. Teacher only: enforce server-side.
type Ctx = { params: Promise<{ id: string }> };

function reply(result: object | true | null) {
  if (result === null)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (result === true) return new NextResponse(null, { status: 204 });
  return NextResponse.json(result, { status: "error" in result ? 400 : 200 });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return reply(users.update(id, await req.json().catch(() => null)));
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return reply(users.remove(id));
}
