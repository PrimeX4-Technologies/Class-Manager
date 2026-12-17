import { NextResponse } from "next/server";
import { CLASSES } from "@/lib/classes";

// ASSUMED path.
export async function GET() {
  return NextResponse.json({ items: CLASSES });
}
