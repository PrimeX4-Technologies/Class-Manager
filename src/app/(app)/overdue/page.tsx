import type { Metadata } from "next";
import { OverdueView } from "@/features/overdue/OverdueView";

export const metadata: Metadata = { title: "Overdue Payments" };

export default function Page() {
  return <OverdueView />;
}
