import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/mock-db";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  return NextResponse.json({
    duplicate: db.isDuplicate(p.get("name") ?? "", p.get("phone") ?? ""),
  });
}
