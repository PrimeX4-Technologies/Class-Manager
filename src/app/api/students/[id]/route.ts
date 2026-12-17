import { NextResponse } from "next/server";
import { db } from "@/server/mock-db";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const s = db.getStudent(id);
  return s
    ? NextResponse.json(s)
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}
