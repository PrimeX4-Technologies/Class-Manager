import type { Metadata } from "next";
import { StudentAttendance } from "@/features/student-portal/StudentAttendance";

export const metadata: Metadata = { title: "Attendance" };

export default function Page() {
  return <StudentAttendance />;
}
