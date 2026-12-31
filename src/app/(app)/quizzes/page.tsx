import type { Metadata } from "next";
import { QuizzesView } from "@/features/quizzes/QuizzesView";

export const metadata: Metadata = { title: "Quizzes" };

export default function Page() {
  return <QuizzesView />;
}
