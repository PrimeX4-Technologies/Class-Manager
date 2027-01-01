export interface ResultRow {
  studentId: string;
  name: string;
  score: number;
  seconds: number;
  used: number;
  status: "marked" | "pending" | "overridden";
}
export interface MarkItem {
  studentId: string;
  name: string;
  questionId: string;
  prompt: string;
  answer: string;
  points: number;
}
export interface QuizResults {
  max: number;
  allowed: number;
  classSize: number;
  released: boolean;
  rows: ResultRow[];
  queue: MarkItem[];
}
export type ResultAction =
  | { action: "release"; released: boolean }
  | { action: "mark"; studentId: string; questionId: string; points: number }
  | { action: "override"; studentId: string; points: number; reason: string };
