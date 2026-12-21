import { NextResponse, type NextRequest } from "next/server";
import { listMessages } from "@/server/mock-messages";

// ASSUMED path. GET /api/messages?q=&template=&status=sent|queued|failed|unsent&channel=sms|whatsapp&page=&pageSize=
// Cost fields are for the teacher only (SRS §3, NFR-10): hide them server-side for assistants.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  await new Promise((r) => setTimeout(r, 200)); // simulate latency
  return NextResponse.json(
    listMessages({
      q: p.get("q") ?? "",
      template: p.get("template") ?? "",
      status: p.get("status") ?? "",
      channel: p.get("channel") ?? "",
      page: Number(p.get("page") ?? 1),
      pageSize: Number(p.get("pageSize") ?? 10),
    }),
  );
}