export type QuestionType = "single" | "multiple" | "boolean" | "short";
export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  options: string[];
  /** Indexes of the correct options. */
  correct: number[];
  /** Short answer: accepted text. Empty means the teacher marks it. */
  answer: string;
}
export interface Quiz {
  id: string;
  classId: string;
  title: string;
  instructions: string;
  opensAt: string; // "YYYY-MM-DDTHH:MM" or ""
  closesAt: string;
  timeLimit: number; // minutes, 0 = none
  attempts: number;
  status: "draft" | "published";
  questions: Question[];
  submitted: number;
}
export type QuizInput = Omit<Quiz, "id" | "submitted">;
