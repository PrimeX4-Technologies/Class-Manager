import type { Metadata } from "next";
import { StudentFees } from "@/features/student-portal/StudentFees";

export const metadata: Metadata = { title: "Fees" };

export default function Page() {
  return <StudentFees />;
}
