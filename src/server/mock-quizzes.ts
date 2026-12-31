import type { Quiz, QuizInput } from "@/types/quizzes";

// MOCK STORE. Real backend: database, teacher-only checks, and never send correct answers to students.
const g = globalThis as unknown as { __cmQuizzes?: Quiz[] };
const rows = (g.__cmQuizzes ??= [
  {
    id: "quiz1",
    classId: "grade-10-maths",
    title: "Unit 04 Quick Check",
    instructions: "Choose one answer.",
    opensAt: "2026-12-16T16:00",
    closesAt: "2026-12-18T23:59",
    timeLimit: 20,
    attempts: 1,
    status: "published",
    submitted: 0,
    questions: [
      {
        id: "q1",
        type: "single",
        prompt: "What are the roots of x² − 5x + 6 = 0?",
        points: 2,
        options: ["x = 2 and x = 3", "x = −2 and x = −3", "x = 1 and x = 6"],
        correct: [0],
        answer: "",
      },
    ],
  },
]);

function problem(q: QuizInput) {
  if (!q?.title?.trim()) return "title_required";
  if (!q.classId) return "class_required";
  if (q.status !== "published") return null; // drafts may be incomplete
  if (!q.opensAt || !q.closesAt || q.closesAt <= q.opensAt)
    return "window_invalid";
  if (!q.questions.length) return "questions_required";
  for (const x of q.questions) {
    if (!x.prompt.trim() || !(x.points > 0)) return "question_incomplete";
    if (
      x.type !== "short" &&
      (x.options.some((o) => !o.trim()) || !x.correct.length)
    )
      return "answer_required";
  }
  return null;
}

export const quizzes = {
  list: () => rows,
  save(input: QuizInput, id?: string) {
    const i = rows.findIndex((r) => r.id === id);
    if (id && i < 0) return null;
    if (i >= 0 && rows[i].submitted > 0)
      return { error: "validation", reason: "has_submissions" };
    const reason = problem(input);
    if (reason) return { error: "validation", reason };
    const row: Quiz = {
      ...input,
      title: input.title.trim(),
      id: id ?? `quiz${Date.now()}`,
      submitted: 0,
    };
    if (id) rows[i] = row;
    else rows.push(row);
    return row;
  },
};
