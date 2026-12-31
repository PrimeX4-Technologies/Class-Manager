"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, inputClass } from "@/components/ui/Field";
import { ModalBody } from "@/components/ui/Modal";
import { useClassOptions } from "@/features/classes/useClasses";
import { saveQuiz } from "@/lib/api/quizzes";
import { confirm } from "@/lib/confirm";
import type { Question, Quiz, QuestionType, QuizInput } from "@/types/quizzes";

const TYPES = [
  { value: "single", label: "Single choice" },
  { value: "multiple", label: "Multiple choice" },
  { value: "boolean", label: "True or false" },
  { value: "short", label: "Short answer" },
];
const ERRORS: Record<string, string> = {
  title_required: "Enter a title.",
  class_required: "Choose a class.",
  window_invalid: "Set an open time and a later close time.",
  questions_required: "Add at least one question.",
  question_incomplete: "Every question needs text and points.",
  answer_required: "Fill in all options and mark the correct answer.",
  has_submissions:
    "Students have already answered, so this quiz cannot be changed.",
};
const blank = (type: QuestionType): Question => ({
  id: `q${Date.now()}`,
  type,
  prompt: "",
  points: 1,
  options:
    type === "short"
      ? []
      : type === "boolean"
        ? ["True", "False"]
        : ["", "", ""],
  correct: [],
  answer: "",
});
const EMPTY: QuizInput = {
  classId: "",
  title: "",
  instructions: "",
  opensAt: "",
  closesAt: "",
  timeLimit: 20,
  attempts: 1,
  status: "draft",
  questions: [],
};

function Form({
  initial,
  id,
  onClose,
}: {
  initial: QuizInput;
  id?: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const classes = useClassOptions();
  const [f, setF] = useState(initial);
  const [type, setType] = useState<QuestionType>("single");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const points = f.questions.reduce((n, q) => n + q.points, 0);
  const set = (patch: Partial<QuizInput>) => {
    setF((cur) => ({ ...cur, ...patch }));
    setError("");
  };
  const edit = (i: number, patch: Partial<Question>) =>
    set({
      questions: f.questions.map((q, n) => (n === i ? { ...q, ...patch } : q)),
    });
  const move = (i: number, d: number) => {
    const list = [...f.questions];
    [list[i], list[i + d]] = [list[i + d], list[i]];
    set({ questions: list });
  };
  const save = useMutation({
    meta: { success: "Quiz saved.", error: false },
    mutationFn: (status: QuizInput["status"]) => saveQuiz({ ...f, status }, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quizzes"] });
      onClose();
    },
    onError: (e) =>
      setError(ERRORS[e.message] ?? "Could not save. Please try again."),
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="space-y-3 border-b border-line px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted">
              Quizzes / {f.questions.length} questions · {points} total points
            </p>
            <h2 className="text-base font-bold">
              {id ? "Edit quiz" : "Quiz builder"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-hover"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="flex gap-2 sm:justify-end">
          <Button
            className="flex-1 sm:flex-none"
            aria-pressed={preview}
            onClick={() => setPreview((p) => !p)}
          >
            <Eye size={15} aria-hidden /> {preview ? "Edit" : "Preview"}
          </Button>
          <Button
            className="flex-1 whitespace-nowrap sm:flex-none"
            disabled={save.isPending}
            onClick={() => save.mutate("draft")}
          >
            Save draft
          </Button>
          <Button
            variant="primary"
            className="flex-1 sm:flex-none"
            disabled={save.isPending}
            onClick={async () => {
              if (
                await confirm({
                  title: "Publish quiz?",
                  text: "Students in this class will be able to see it.",
                  action: "Publish",
                })
              )
                save.mutate("published");
            }}
          >
            Publish
          </Button>
        </div>
      </header>

      <ModalBody>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </p>
        )}
        {preview ? (
          <div className="space-y-4">
            <h3 className="text-base font-bold">
              {f.title || "Untitled quiz"}
            </h3>
            {f.instructions && (
              <p className="text-[13px] text-muted">{f.instructions}</p>
            )}
            {f.questions.length === 0 && (
              <p className="text-[13px] text-muted">No questions yet.</p>
            )}
            {f.questions.map((q, i) => (
              <fieldset key={q.id} className="space-y-2 text-[13px]">
                <legend className="font-semibold">
                  {i + 1}. {q.prompt || "(no text)"} ({q.points} marks)
                </legend>
                {q.options.map((o, n) => (
                  <label key={n} className="flex items-center gap-2">
                    <input
                      type={q.type === "multiple" ? "checkbox" : "radio"}
                      name={`preview-${q.id}`}
                      className="accent-brand"
                    />
                    {o}
                  </label>
                ))}
                {q.type === "short" && (
                  <Input aria-label="Your answer" placeholder="Your answer" />
                )}
              </fieldset>
            ))}
          </div>
        ) : (
          <>
            <Card className="grid gap-4 p-4 md:grid-cols-6">
              <h2 className="text-base font-bold md:col-span-6">
                Quiz settings
              </h2>
              <div className="md:col-span-4">
                <Field label="Title *" htmlFor="qe-title">
                  <Input
                    id="qe-title"
                    value={f.title}
                    onChange={(e) => set({ title: e.target.value })}
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Attempts allowed" htmlFor="qe-tries">
                  <Input
                    id="qe-tries"
                    type="number"
                    min={1}
                    value={f.attempts}
                    onChange={(e) =>
                      set({ attempts: Math.max(1, +e.target.value) })
                    }
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Open date & time" htmlFor="qe-open">
                  <Input
                    id="qe-open"
                    type="datetime-local"
                    value={f.opensAt}
                    onChange={(e) => set({ opensAt: e.target.value })}
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Close date & time" htmlFor="qe-close">
                  <Input
                    id="qe-close"
                    type="datetime-local"
                    value={f.closesAt}
                    onChange={(e) => set({ closesAt: e.target.value })}
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Time limit (optional)" htmlFor="qe-limit">
                  <Dropdown
                    id="qe-limit"
                    fullWidth
                    value={String(f.timeLimit)}
                    onChange={(v) => set({ timeLimit: +v })}
                    options={[
                      ...new Set([0, 10, 15, 20, 30, 45, 60, f.timeLimit]),
                    ]
                      .sort((a, b) => a - b)
                      .map((n) => ({
                        value: String(n),
                        label: n ? `${n} minutes` : "No limit",
                      }))}
                  />
                </Field>
              </div>
              <div className="md:col-span-3">
                <Field label="Class *" htmlFor="qe-class">
                  <Dropdown
                    id="qe-class"
                    fullWidth
                    value={f.classId}
                    options={classes}
                    placeholder="Choose a class"
                    onChange={(classId) => set({ classId })}
                  />
                </Field>
              </div>
              <div className="md:col-span-3">
                <Field label="Instructions" htmlFor="qe-info">
                  <Input
                    id="qe-info"
                    value={f.instructions}
                    onChange={(e) => set({ instructions: e.target.value })}
                  />
                </Field>
              </div>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">Questions</h2>
              <div className="flex gap-2">
                <Dropdown
                  id="qe-type"
                  aria-label="Question type"
                  value={type}
                  options={TYPES}
                  onChange={(v) => setType(v as QuestionType)}
                />
                <Button
                  variant="primary"
                  onClick={() =>
                    set({ questions: [...f.questions, blank(type)] })
                  }
                >
                  <Plus size={14} aria-hidden /> Add question
                </Button>
              </div>
            </div>

            {f.questions.map((q, i) => (
              <Card key={q.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="font-bold">Q{i + 1}</span>
                  <span className="rounded-full bg-neutral-soft px-2 py-0.5 text-xs">
                    {TYPES.find((t) => t.value === q.type)?.label}
                  </span>
                  <label className="ml-auto flex items-center gap-1.5 text-muted">
                    Points
                    <input
                      type="number"
                      min={1}
                      className={`${inputClass} !w-16`}
                      value={q.points}
                      onChange={(e) => edit(i, { points: +e.target.value })}
                    />
                  </label>
                  <Button
                    size="sm"
                    aria-label="Move up"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp size={14} aria-hidden />
                  </Button>
                  <Button
                    size="sm"
                    aria-label="Move down"
                    disabled={i === f.questions.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown size={14} aria-hidden />
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    aria-label={`Delete question ${i + 1}`}
                    onClick={() =>
                      set({ questions: f.questions.filter((_, n) => n !== i) })
                    }
                  >
                    <Trash2 size={14} aria-hidden />
                  </Button>
                </div>
                <Input
                  aria-label={`Question ${i + 1} text`}
                  placeholder="Question"
                  value={q.prompt}
                  onChange={(e) => edit(i, { prompt: e.target.value })}
                />
                {q.options.map((o, n) => (
                  <div key={n} className="flex items-center gap-2">
                    <input
                      type={q.type === "multiple" ? "checkbox" : "radio"}
                      name={q.id}
                      aria-label={`Option ${n + 1} is correct`}
                      className="size-4 shrink-0 accent-brand"
                      checked={q.correct.includes(n)}
                      onChange={() =>
                        edit(i, {
                          correct:
                            q.type !== "multiple"
                              ? [n]
                              : q.correct.includes(n)
                                ? q.correct.filter((c) => c !== n)
                                : [...q.correct, n],
                        })
                      }
                    />
                    <Input
                      aria-label={`Option ${n + 1}`}
                      readOnly={q.type === "boolean"}
                      value={o}
                      onChange={(e) =>
                        edit(i, {
                          options: q.options.map((v, k) =>
                            k === n ? e.target.value : v,
                          ),
                        })
                      }
                    />
                  </div>
                ))}
                {q.type === "short" && (
                  <Input
                    aria-label="Accepted answer"
                    placeholder="Accepted answer (leave empty to mark it yourself)"
                    value={q.answer}
                    onChange={(e) => edit(i, { answer: e.target.value })}
                  />
                )}
              </Card>
            ))}
          </>
        )}
      </ModalBody>
    </div>
  );
}

/** The builder, shown inside a pop-up. Pass no quiz to create one. */
export function QuizEditor({
  quiz,
  onClose,
}: {
  quiz?: Quiz;
  onClose: () => void;
}) {
  return <Form initial={quiz ?? EMPTY} id={quiz?.id} onClose={onClose} />;
}
