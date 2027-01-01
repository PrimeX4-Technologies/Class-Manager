"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { ModalBody } from "@/components/ui/Modal";
import { startQuiz, submitQuiz } from "@/lib/api/my-quizzes";
import { confirm } from "@/lib/confirm";
import type { Answers, MyQuestion, MyQuiz } from "@/types/my-quizzes";

function Questions({
  student,
  quiz,
  questions,
  seconds,
  onClose,
}: {
  student: string;
  quiz: MyQuiz;
  questions: MyQuestion[];
  seconds: number | null;
  onClose: () => void;
}) {
  const key = `cm.quiz.${student}.${quiz.id}.${quiz.used}`;
  const [answers, setAnswers] = useState<Answers>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "{}");
    } catch {
      return {};
    }
  });
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(seconds);
  const [end] = useState(() =>
    seconds === null ? 0 : Date.now() + seconds * 1000,
  );
  const qc = useQueryClient();
  const submit = useMutation({
    meta: { success: "Quiz submitted." },
    mutationFn: () => submitQuiz(student, quiz.id, answers),
    onSuccess: () => {
      localStorage.removeItem(key);
      qc.invalidateQueries({ queryKey: ["me", student, "quizzes"] });
      onClose();
    },
  });

  useEffect(() => {
    if (seconds === null) return;
    const t = setInterval(
      () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))),
      500,
    );
    return () => clearInterval(t);
  }, [end, seconds]);
  const { mutate } = submit;
  useEffect(() => {
    if (left === 0) mutate(); // time is up
  }, [left, mutate]);

  const q = questions[i];
  const a = answers[q.id] ?? { picked: [], text: "" };
  const save = (next: Answers[string]) => {
    const all = { ...answers, [q.id]: next };
    setAnswers(all);
    localStorage.setItem(key, JSON.stringify(all));
  };
  const unanswered = questions.filter(
    (x) => !answers[x.id]?.picked.length && !answers[x.id]?.text.trim(),
  ).length;

  return (
    <ModalBody>
      <div className="rounded-xl border border-line p-3">
        <div className="flex items-center justify-between text-[13px] font-semibold">
          <span>
            Question {i + 1} of {questions.length}
          </span>
          {left !== null && (
            <span
              role="timer"
              className="rounded-full bg-warn-soft px-2.5 py-1 text-xs text-warn"
            >
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left
            </span>
          )}
        </div>
        <div className="mt-2 h-1 rounded-full bg-hover">
          <div
            className="h-full rounded-full bg-brand"
            style={{ width: `${((i + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-base font-bold">{q.prompt}</legend>
        <p className="text-xs text-muted">
          {q.type === "short"
            ? "Type your answer"
            : q.type === "multiple"
              ? "Choose all that apply"
              : "Choose one answer"}{" "}
          · {q.points} marks
        </p>
        {q.type === "short" ? (
          <Input
            aria-label="Your answer"
            value={a.text}
            onChange={(e) => save({ picked: [], text: e.target.value })}
          />
        ) : (
          q.options.map((o, n) => {
            const on = a.picked.includes(n);
            return (
              <label
                key={n}
                className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-[13px] ${on ? "border-brand bg-brand-soft" : "border-line"}`}
              >
                <input
                  type={q.type === "multiple" ? "checkbox" : "radio"}
                  name={q.id}
                  className="accent-brand"
                  checked={on}
                  onChange={() =>
                    save({
                      text: "",
                      picked:
                        q.type !== "multiple"
                          ? [n]
                          : on
                            ? a.picked.filter((p) => p !== n)
                            : [...a.picked, n],
                    })
                  }
                />
                {o}
              </label>
            );
          })
        )}
      </fieldset>

      <div className="flex gap-2">
        <Button disabled={i === 0} onClick={() => setI(i - 1)}>
          Previous
        </Button>
        {i < questions.length - 1 ? (
          <Button
            variant="primary"
            className="flex-1 sm:flex-none"
            onClick={() => setI(i + 1)}
          >
            Next question
          </Button>
        ) : (
          <Button
            variant="primary"
            className="flex-1 sm:flex-none"
            disabled={submit.isPending}
            onClick={async () => {
              const text = unanswered
                ? `${unanswered} question(s) have no answer. `
                : "";
              if (
                await confirm({
                  title: "Submit quiz?",
                  text: `${text}You cannot change answers after submitting.`,
                  action: "Submit",
                })
              )
                mutate();
            }}
          >
            Submit quiz
          </Button>
        )}
      </div>
      <p className="text-xs text-muted">
        Your answers are kept on this device until you submit.
      </p>
    </ModalBody>
  );
}

export function QuizAttempt({
  student,
  quiz,
  onClose,
}: {
  student: string;
  quiz: MyQuiz;
  onClose: () => void;
}) {
  const start = useQuery({
    queryKey: ["me", student, "attempt", quiz.id],
    queryFn: () => startQuiz(student, quiz.id),
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
  });
  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-base font-bold">Quiz attempt</h2>
          <p className="text-[13px] text-muted">{quiz.title}</p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-hover"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      {start.isSuccess ? (
        <Questions
          student={student}
          quiz={quiz}
          questions={start.data.questions}
          seconds={start.data.secondsLeft}
          onClose={onClose}
        />
      ) : (
        <p role="status" className="p-8 text-center text-[13px] text-muted">
          {start.isError ? "This quiz cannot be started." : "Loading…"}
        </p>
      )}
    </>
  );
}
