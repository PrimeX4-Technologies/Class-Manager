import { NextResponse, type NextRequest } from "next/server";
import { CURRENT_MONTH } from "@/lib/dates";
import { db } from "@/server/mock-db";

// ASSUMED path. GET /api/fees?month=YYYY-MM&q=&class=&status=paid|due|overdue|unpaid|review&page=&pageSize=
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  await new Promise((r) => setTimeout(r, 200)); // simulate latency
  const result = db.listFees({
    month: p.get("month") ?? CURRENT_MONTH,
    q: p.get("q") ?? "",
    classId: p.get("class") ?? "",
    status: p.get("status") ?? "",
    page: Number(p.get("page") ?? 1),
    pageSize: Number(p.get("pageSize") ?? 10),
  });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
