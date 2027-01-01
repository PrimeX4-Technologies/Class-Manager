import { attemptsOf, released } from "@/server/mock-attempts";
import { db } from "@/server/mock-db";
import { quizzes } from "@/server/mock-quizzes";
import type {
  MarkItem,
  QuizResults,
  ResultAction,
  ResultRow,
} from "@/types/quiz-results";

const find = (id: string) => quizzes.list().find((q) => q.id === id);

export function quizResults(quizId: string): QuizResults | null {
  const quiz = find(quizId);
  if (!quiz) return null;
  const rows: ResultRow[] = [];
  const queue: MarkItem[] = [];
  for (const [studentId, all] of attemptsOf(quizId)) {
    const done = all.filter((a) => a.submittedOn);
    if (!done.length) continue;
    const name = db.getStudent(studentId)?.name ?? studentId;
    let waiting = false;
    for (const a of done)
      for (const q of quiz.questions)
        if (
          q.type === "short" &&
          !q.answer.trim() &&
          a.override === undefined &&
          a.marks[q.id] === undefined
        ) {
          waiting = true;
          queue.push({
            studentId,
            name,
            questionId: q.id,
            prompt: q.prompt,
            answer: a.answers[q.id]?.text ?? "",
            points: q.points,
          });
        }
    const total = (a: (typeof done)[number]) =>
      a.override ?? a.score + Object.values(a.marks).reduce((n, m) => n + m, 0);
    const best = done.reduce((x, y) => (total(y) > total(x) ? y : x)); // best attempt counts
    rows.push({
      studentId,
      name,
      score: total(best),
      seconds: best.took,
      used: done.length,
      status: waiting
        ? "pending"
        : best.override !== undefined
          ? "overridden"
          : "marked",
    });
  }
  return {
    max: quiz.questions.reduce((n, q) => n + q.points, 0),
    allowed: quiz.attempts,
    classSize: db.getClass(quiz.classId)?.studentCount ?? 0,
    released: released.has(quizId),
    rows,
    queue,
  };
}

export function applyResult(quizId: string, body: ResultAction): string | null {
  const now = quizResults(quizId);
  if (!now) return "not_found";
  if (body.action === "release") {
    if (body.released && now.queue.length) return "marking_left";
    if (body.released) released.add(quizId);
    else released.delete(quizId);
    return null;
  }
  const done = (
    attemptsOf(quizId).find(([s]) => s === body.studentId)?.[1] ?? []
  ).filter((a) => a.submittedOn);
  if (!done.length) return "not_found";
  const valid = (max: number) =>
    Number.isFinite(body.points) && body.points >= 0 && body.points <= max;
  if (body.action === "mark") {
    const item = now.queue.find(
      (x) => x.studentId === body.studentId && x.questionId === body.questionId,
    );
    if (!item || !valid(item.points)) return "points_invalid";
    done.find((a) => a.marks[body.questionId] === undefined)!.marks[
      body.questionId
    ] = body.points;
  } else {
    if (!body.reason?.trim()) return "reason_required";
    if (!valid(now.max)) return "points_invalid";
    for (const a of done) {
      a.override = body.points;
      a.reason = body.reason.trim(); // kept as the audit note
    }
  }
  return null;
}
