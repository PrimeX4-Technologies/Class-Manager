import { quizNow } from "@/lib/quiz-time";
import { quizzes } from "@/server/mock-quizzes";
import type { Answers, MyQuiz } from "@/types/my-quizzes";
import type { Quiz } from "@/types/quizzes";

// MOCK STORE. Quiz windows use the real clock, not the demo date.
export interface Attempt {
  startedAt: number;
  submittedOn: string | null;
  answers: Answers;
  score: number;
  took: number;
  marks: Record<string, number>;
  override?: number;
  reason?: string;
}
const g = globalThis as unknown as {
  __cmAttempts?: Record<string, Attempt[]>;
  __cmReleased?: Set<string>;
};
const store = (g.__cmAttempts ??= {});
export const released = (g.__cmReleased ??= new Set<string>());

/** Every student's attempts at one quiz, for the teacher. */
export const attemptsOf = (quizId: string) =>
  Object.entries(store)
    .filter(([key]) => key.startsWith(`${quizId}|`))
    .map(([key, all]) => [key.split("|")[1], all] as const);

const mine = (q: Quiz, student: string) => (store[`${q.id}|${student}`] ??= []);
const stateOf = (q: Quiz): MyQuiz["state"] =>
  q.opensAt > quizNow()
    ? "upcoming"
    : q.closesAt < quizNow()
      ? "closed"
      : "available";
const published = (classId: string) =>
  quizzes
    .list()
    .filter((q) => q.status === "published" && q.classId === classId);

export const attempts = {
  list(student: string, classId: string): MyQuiz[] {
    return published(classId).map((q) => {
      const all = mine(q, student);
      const done = all.filter((a) => a.submittedOn);
      return {
        id: q.id,
        title: q.title,
        instructions: q.instructions,
        opensAt: q.opensAt,
        closesAt: q.closesAt,
        timeLimit: q.timeLimit,
        attempts: q.attempts,
        used: done.length,
        marks: q.questions.reduce((n, x) => n + x.points, 0),
        questionCount: q.questions.length,
        state: stateOf(q),
        inProgress: all.length > done.length,
        submittedAt: done.at(-1)?.submittedOn ?? null,
        score:
          released.has(q.id) && done.length
            ? Math.max(
                ...done.map(
                  (a) =>
                    a.override ??
                    a.score +
                      Object.values(a.marks ?? {}).reduce((n, m) => n + m, 0),
                ),
              )
            : null,
      };
    });
  },

  start(student: string, classId: string, quizId: string) {
    const q = published(classId).find((x) => x.id === quizId);
    if (!q) return null;
    if (stateOf(q) !== "available") return { error: "not_open" };
    const all = mine(q, student);
    let a = all.find((x) => !x.submittedOn);
    if (!a) {
      if (all.length >= q.attempts) return { error: "no_attempts" };
      all.push(
        (a = {
          startedAt: Date.now(),
          submittedOn: null,
          answers: {},
          score: 0,
          took: 0,
          marks: {},
        }),
      );
    }
    const secondsLeft = q.timeLimit
      ? Math.max(
          0,
          Math.round(q.timeLimit * 60 - (Date.now() - a.startedAt) / 1000),
        )
      : null;
    return {
      secondsLeft,
      questions: q.questions.map(({ id, type, prompt, points, options }) => ({
        id,
        type,
        prompt,
        points,
        options,
      })),
    };
  },

  submit(student: string, classId: string, quizId: string, answers: Answers) {
    const q = published(classId).find((x) => x.id === quizId);
    const a = q && mine(q, student).find((x) => !x.submittedOn);
    if (!q || !a) return null;
    const late =
      q.timeLimit > 0 &&
      Date.now() - a.startedAt > (q.timeLimit * 60 + 30) * 1000;
    if (mine(q, student).length === 1) q.submitted += 1;
    a.answers = late ? {} : (answers ?? {});
    a.submittedOn = quizNow().slice(0, 10);
    a.took = Math.round((Date.now() - a.startedAt) / 1000);
    for (const x of q.questions) {
      const given = a.answers[x.id];
      if (x.type === "short" && !x.answer.trim()) continue; // the teacher marks it
      if (x.type === "short") {
        if (given?.text?.trim().toLowerCase() === x.answer.trim().toLowerCase())
          a.score += x.points;
      } else if (
        given?.picked?.length === x.correct.length &&
        x.correct.every((c) => given.picked.includes(c))
      )
        a.score += x.points;
    }
    return { ok: true, late };
  },
};
