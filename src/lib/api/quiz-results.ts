import type { QuizResults, ResultAction } from "@/types/quiz-results";
import { api } from "./client";

export const getQuizResults = (quizId: string) =>
  api<QuizResults>(`/api/quizzes/results?${new URLSearchParams({ quizId })}`);
export const changeResults = (quizId: string, body: ResultAction) =>
  api<{ ok: boolean }>("/api/quizzes/results", {
    method: "POST",
    body: JSON.stringify({ quizId, ...body }),
  });
