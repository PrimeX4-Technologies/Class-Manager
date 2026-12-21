import { NextResponse } from "next/server";
import { listTemplates } from "@/server/mock-messages";

export async function GET() {
  return NextResponse.json({ items: listTemplates() });
}
