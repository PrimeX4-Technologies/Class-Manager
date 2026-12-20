import type { Metadata } from "next";
import { ClassesView } from "@/features/classes/ClassesView";

export const metadata: Metadata = { title: "Classes" };

export default function Page() {
  return <ClassesView />;
}
