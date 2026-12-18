import type { Metadata } from "next";
import { FeesView } from "@/features/fees/FeesView";

export const metadata: Metadata = { title: "Fees" };

export default function Page() {
  return <FeesView />;
}
