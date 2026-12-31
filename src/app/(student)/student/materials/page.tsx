import type { Metadata } from "next";
import { StudentMaterials } from "@/features/student-portal/StudentMaterials";

export const metadata: Metadata = { title: "Materials" };

export default function Page() {
  return <StudentMaterials />;
}
