import type { Answers, MyQuestion, MyQuiz } from "@/types/my-quizzes";
import { api } from "./client";

const post = <T>(body: object) =>
  api<T>("/api/me/quizzes", { method: "POST", body: JSON.stringify(body) });

export const getMyQuizzes = (studentId: string) =>
  api<{ className: string; items: MyQuiz[] }>(
    `/api/me/quizzes?${new URLSearchParams({ studentId })}`,
  );
export const startQuiz = (studentId: string, quizId: string) =>
  post<{ secondsLeft: number | null; questions: MyQuestion[] }>({
    studentId,
    quizId,
  });
export const submitQuiz = (
  studentId: string,
  quizId: string,
  answers: Answers,
) => post<{ ok: boolean; late: boolean }>({ studentId, quizId, answers });
