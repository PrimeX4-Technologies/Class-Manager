"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { ModalBody, ModalHeader } from "@/components/ui/Modal";
import { StatusPill } from "@/components/ui/StatusPill";
import { Switch } from "@/components/ui/Switch";
import { Tabs } from "@/components/ui/Tabs";
import { changeResults, getQuizResults } from "@/lib/api/quiz-results";
import type { ResultAction, ResultRow } from "@/types/quiz-results";
import type { Quiz } from "@/types/quizzes";

const PILL = {
  marked: ["ok", "Marked"],
  pending: ["warn", "Needs marking"],
  overridden: ["neutral", "Overridden"],
} as const;
const ERRORS: Record<string, string> = {
  marking_left: "Finish the marking queue before releasing results.",
  points_invalid: "Enter points within the allowed range.",
  reason_required: "Enter a reason.",
};

export function QuizResults({
  quiz,
  onClose,
}: {
  quiz: Quiz;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["quiz-results", quiz.id],
    queryFn: () => getQuizResults(quiz.id),
    staleTime: 0,
  });
  const [tab, setTab] = useState<"table" | "queue">("table");
  const [q, setQ] = useState("");
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [override, setOverride] = useState<ResultRow | null>(null);
  const [error, setError] = useState("");
  const change = useMutation({
    meta: { success: "Saved.", error: false },
    mutationFn: (body: ResultAction) => changeResults(quiz.id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz-results", quiz.id] });
      setPoints("");
      setReason("");
      setOverride(null);
      setError("");
    },
    onError: (e) =>
      setError(ERRORS[e.message] ?? "Could not save. Please try again."),
  });

  const data = query.data;
  const rows = (data?.rows ?? []).filter((r) =>
    `${r.name} ${r.studentId}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const item = data?.queue[0];

  return (
    <>
      <ModalHeader
        title={`${quiz.title} · Results`}
        description={
          data
            ? `${data.rows.length} of ${data.classSize} submitted · ${data.max} max points`
            : "Loading…"
        }
        onClose={onClose}
      />
      <ModalBody>
        {!data ? (
          <p className="text-center text-[13px] text-muted">
            {query.isError ? "Could not load results." : "Loading…"}
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[13px] font-semibold">
              Release results to students
              <Switch
                label="Release results"
                checked={data.released}
                disabled={change.isPending}
                onChange={(released) =>
                  change.mutate({ action: "release", released })
                }
              />
            </div>
            <Tabs
              label="Results"
              tabs={[
                { id: "table", label: "Results" },
                { id: "queue", label: `Marking queue (${data.queue.length})` },
              ]}
              value={tab}
              onChange={(t) => {
                setTab(t);
                setOverride(null);
                setPoints("");
                setError("");
              }}
            />
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
              >
                {error}
              </p>
            )}

            {override ? (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  change.mutate({
                    action: "override",
                    studentId: override.studentId,
                    points: points === "" ? NaN : +points,
                    reason,
                  });
                }}
              >
                <p className="text-[13px] font-semibold">
                  Override mark for {override.name}
                </p>
                <Input
                  aria-label="New score"
                  type="number"
                  min={0}
                  max={data.max}
                  step="0.5"
                  placeholder={`New score out of ${data.max}`}
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                />
                <Input
                  aria-label="Reason"
                  placeholder="Reason (required)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button onClick={() => setOverride(null)}>Cancel</Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={change.isPending}
                  >
                    Save mark
                  </Button>
                </div>
              </form>
            ) : tab === "queue" ? (
              !item ? (
                <p className="py-6 text-center text-[13px] text-muted">
                  Nothing left to mark.
                </p>
              ) : (
                <form
                  className="space-y-3 text-[13px]"
                  onSubmit={(e) => {
                    e.preventDefault();
                    change.mutate({
                      action: "mark",
                      studentId: item.studentId,
                      questionId: item.questionId,
                      points: points === "" ? NaN : +points,
                    });
                  }}
                >
                  <p className="text-muted">
                    {item.name} · {data.queue.length} left
                  </p>
                  <p className="font-semibold">{item.prompt}</p>
                  <p className="whitespace-pre-wrap break-words rounded-lg bg-hover p-3">
                    {item.answer || "(no answer)"}
                  </p>
                  <Input
                    aria-label="Points"
                    type="number"
                    min={0}
                    max={item.points}
                    step="0.5"
                    placeholder={`Points out of ${item.points}`}
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={change.isPending}
                  >
                    Save and next
                  </Button>
                </form>
              )
            ) : (
              <>
                <Input
                  type="search"
                  aria-label="Search student"
                  placeholder="Search student..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                {rows.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-muted">
                    No submissions yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-line rounded-lg border border-line">
                    {rows.map((r) => (
                      <li
                        key={r.studentId}
                        className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 text-[13px]"
                      >
                        <div className="min-w-0 flex-1 basis-40">
                          <div className="font-semibold">{r.name}</div>
                          <div className="text-xs text-muted">
                            {r.studentId} · {Math.floor(r.seconds / 60)}m{" "}
                            {r.seconds % 60}s · attempt {r.used} /{" "}
                            {data.allowed}
                          </div>
                        </div>
                        <span className="font-semibold">
                          {r.score} / {data.max} (
                          {data.max
                            ? Math.round((r.score / data.max) * 100)
                            : 0}
                          %)
                        </span>
                        <StatusPill tone={PILL[r.status][0]}>
                          {PILL[r.status][1]}
                        </StatusPill>
                        {r.status === "pending" ? (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => setTab("queue")}
                          >
                            Mark now
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              setOverride(r);
                              setPoints("");
                            }}
                          >
                            Override mark
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </>
        )}
      </ModalBody>
    </>
  );
}
