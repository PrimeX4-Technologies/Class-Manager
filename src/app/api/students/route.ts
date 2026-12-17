import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

// ASSUMED path (v1.0 API list not in the SRS yet).
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  await new Promise((r) => setTimeout(r, 250)); // simulate latency so loading states are visible
  return NextResponse.json(
    db.listStudents({
      q: p.get("q") ?? "",
      classId: p.get("class") ?? "",
      status: p.get("status") ?? "",
      page: Number(p.get("page") ?? 1),
      pageSize: Number(p.get("pageSize") ?? 8),
    }),
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const result = db.createStudent(body);
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
