import type { Metadata } from "next";
import { StudentQuizzes } from "@/features/student-portal/StudentQuizzes";

export const metadata: Metadata = { title: "Quizzes" };

export default function Page() {
  return <StudentQuizzes />;
}
