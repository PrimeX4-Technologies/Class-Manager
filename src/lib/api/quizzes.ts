import type { Quiz, QuizInput } from "@/types/quizzes";
import { api } from "./client";

export const listQuizzes = () => api<{ items: Quiz[] }>("/api/quizzes");
export const saveQuiz = (input: QuizInput, id?: string) =>
  api<Quiz>(id ? `/api/quizzes/${id}` : "/api/quizzes", {
    method: id ? "PATCH" : "POST",
    body: JSON.stringify(input),
  });
