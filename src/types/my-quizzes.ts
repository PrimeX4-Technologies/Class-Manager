import type { Question } from "./quizzes";

/** What a student may see: never the correct answers. */
export type MyQuestion = Pick<
  Question,
  "id" | "type" | "prompt" | "points" | "options"
>;
export interface MyQuiz {
  id: string;
  title: string;
  instructions: string;
  opensAt: string;
  closesAt: string;
  timeLimit: number;
  attempts: number;
  used: number;
  marks: number;
  questionCount: number;
  state: "available" | "upcoming" | "closed";
  inProgress: boolean;
  submittedAt: string | null;
  /** Only set once the teacher releases results. */
  score: number | null;
}
export type Answers = Record<string, { picked: number[]; text: string }>;
