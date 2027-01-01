"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { listQuizzes } from "@/lib/api/quizzes";
import { formatDate } from "@/lib/format";
import { quizNow } from "@/lib/quiz-time";
import type { Quiz } from "@/types/quizzes";
import { QuizEditor } from "./QuizEditor";
import { QuizResults } from "./QuizResults";

const statusOf = (q: Quiz) =>
  q.status === "draft"
    ? "draft"
    : q.closesAt < quizNow()
      ? "closed"
      : "published";
const TONE = { draft: "warn", published: "ok", closed: "neutral" } as const;
const LABEL = { draft: "Draft", published: "Published", closed: "Closed" };

export function QuizzesView() {
  const teacher = useAuth().session?.role === "teacher";
  const query = useQuery({ queryKey: ["quizzes"], queryFn: listQuizzes });
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [results, setResults] = useState<Quiz | null>(null);
  const [editing, setEditing] = useState<{ quiz?: Quiz } | null>(null);
  const items = query.data?.items ?? [];
  const rows = items.filter(
    (x) =>
      x.title.toLowerCase().includes(q.trim().toLowerCase()) &&
      (status === "all" || statusOf(x) === status),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-brand-dark">
            Teacher workspace
          </p>
          <h2 className="text-2xl font-bold">Quizzes</h2>
          <p className="text-[13px] text-muted">
            Create quizzes, set due dates and review submissions.
          </p>
        </div>
        {teacher && (
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            onClick={() => setEditing({})}
          >
            <Plus size={15} aria-hidden /> Create quiz
          </Button>
        )}
      </div>

      <section aria-label="Summary" className="grid grid-cols-3 gap-3">
        {(["Quizzes", "Published", "Drafts"] as const).map((label) => (
          <Card key={label} className="p-4">
            <div className="text-xs text-muted">{label}</div>
            <div className="mt-1 text-2xl font-bold">
              {label === "Quizzes"
                ? items.length
                : items.filter(
                    (x) =>
                      statusOf(x) ===
                      (label === "Drafts" ? "draft" : "published"),
                  ).length}
            </div>
          </Card>
        ))}
      </section>

      <Card>
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <input
            type="search"
            aria-label="Search quizzes"
            placeholder="Search quizzes..."
            className={`${inputClass} sm:!w-64`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Dropdown
            id="qz-status"
            aria-label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All statuses" },
              ...Object.entries(LABEL).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
        </div>
        {query.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load quizzes.</p>
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            {query.isPending ? "Loading…" : "No quizzes found."}
          </p>
        ) : (
          <ul>
            {rows.map((x) => (
              <li
                key={x.id}
                className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
              >
                <div className="min-w-0 flex-1 basis-52">
                  <div className="break-words text-[13px] font-semibold">
                    {x.title}
                  </div>
                  <div className="text-xs text-muted">
                    {x.questions.length} questions ·{" "}
                    {x.questions.reduce((n, y) => n + y.points, 0)} marks ·{" "}
                    {x.closesAt
                      ? `Due ${formatDate(x.closesAt.slice(0, 10))}`
                      : "Not scheduled"}{" "}
                    · {x.submitted} submitted
                  </div>
                </div>
                <StatusPill tone={TONE[statusOf(x)]}>
                  {LABEL[statusOf(x)]}
                </StatusPill>
                {teacher && x.status === "published" && (
                  <Button
                    size="sm"
                    variant="primary"
                    className="w-full sm:w-auto"
                    onClick={() => setResults(x)}
                  >
                    Results ({x.submitted})
                  </Button>
                )}
                {teacher && (
                  <Button
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => setEditing({ quiz: x })}
                  >
                    Edit quiz
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={!!results}
        onClose={() => setResults(null)}
        label="Quiz results"
        size="xl"
      >
        {results && (
          <QuizResults quiz={results} onClose={() => setResults(null)} />
        )}
      </Modal>
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        label="Quiz builder"
        size="xl"
        locked
      >
        {editing && (
          <QuizEditor quiz={editing.quiz} onClose={() => setEditing(null)} />
        )}
      </Modal>
    </div>
  );
}
