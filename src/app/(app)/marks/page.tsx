import type { Metadata } from "next";
import { MarksView } from "@/features/marks/MarksView";

export const metadata: Metadata = { title: "Marks" };

export default function Page() {
  return <MarksView />;
}
