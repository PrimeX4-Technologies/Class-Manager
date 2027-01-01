"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { QuizResults } from "@/features/quizzes/QuizResults";
import { changeResults, getQuizResults } from "@/lib/api/quiz-results";
import { listQuizzes } from "@/lib/api/quizzes";
import { listStudents } from "@/lib/api/students";
import { confirm } from "@/lib/confirm";
import { formatDate } from "@/lib/format";

const RESULT = {
  released: ["ok", "Released"],
  ready: ["neutral", "Not released"],
  review: ["warn", "Needs review"],
  missing: ["neutral", "Not submitted"],
} as const;
type Result = keyof typeof RESULT;

export function MarksView() {
  const teacher = useAuth().session?.role === "teacher";
  const qc = useQueryClient();
  const quizList = useQuery({
    queryKey: ["quizzes"],
    queryFn: listQuizzes,
    enabled: teacher,
  });
  const published = (quizList.data?.items ?? []).filter(
    (x) => x.status === "published",
  );
  const [picked, setPicked] = useState("");
  const quiz = published.find((x) => x.id === picked) ?? published[0];

  const results = useQuery({
    queryKey: ["quiz-results", quiz?.id],
    queryFn: () => getQuizResults(quiz!.id),
    enabled: !!quiz,
    staleTime: 0,
  });
  const roster = useQuery({
    queryKey: ["students", { marks: quiz?.classId }],
    queryFn: () =>
      listStudents({
        q: "",
        classId: quiz!.classId,
        status: "active",
        page: 1,
        pageSize: 50,
      }),
    enabled: !!quiz,
  });

  const [q, setQ] = useState("");
  const [show, setShow] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [reviewing, setReviewing] = useState(false);

  const release = useMutation({
    meta: { success: "Marks updated.", error: false },
    mutationFn: (released: boolean) =>
      changeResults(quiz!.id, { action: "release", released }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["quiz-results", quiz?.id] }),
  });

  if (!teacher)
    return (
      <Card className="p-8 text-center text-[13px] text-muted">
        Only the teacher can see marks.
      </Card>
    );
  if (quizList.isPending)
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-line bg-surface"
      />
    );
  if (!quiz)
    return (
      <Card className="p-8 text-center text-[13px] text-muted">
        Publish a quiz to start collecting marks.
      </Card>
    );

  const data = results.data;
  const rows = (roster.data?.items ?? []).map((s) => {
    const r = data?.rows.find((x) => x.studentId === s.id);
    const result: Result = !r
      ? "missing"
      : r.status === "pending"
        ? "review"
        : data!.released
          ? "released"
          : "ready";
    return { id: s.id, name: s.name, r, result };
  });
  const found = rows.filter(
    (x) =>
      `${x.name} ${x.id}`.toLowerCase().includes(q.trim().toLowerCase()) &&
      (show === "all" || x.result === show) &&
      (!from || (x.r?.submittedOn ?? "") >= from) &&
      (!to || (!!x.r && x.r.submittedOn <= to)),
  );
  const shown = found.slice((page - 1) * size, page * size);
  const waiting = rows.filter((x) => x.result === "review").length;
  const stats = [
    ["Submissions", `${data?.rows.length ?? 0} / ${rows.length}`, quiz.title],
    ["Awaiting review", waiting, "Check before release"],
    [
      "Marks released",
      data?.released ? data.rows.length : 0,
      data?.released
        ? "Visible to students"
        : "Students cannot see draft marks",
    ],
  ];
  const reset = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };
  const pill = (x: Result) => (
    <StatusPill tone={RESULT[x][0]}>{RESULT[x][1]}</StatusPill>
  );
  const score = (x: (typeof rows)[number]) =>
    x.r && x.result !== "review" ? `${x.r.score} / ${data!.max}` : "—";
  const action = (x: (typeof rows)[number], full?: boolean) =>
    x.r ? (
      <Button
        size={full ? "md" : "sm"}
        variant={
          x.result === "review" ? "primary" : full ? "secondary" : "soft"
        }
        className={full ? "w-full" : undefined}
        onClick={() => setReviewing(true)}
      >
        {x.result === "review" ? "Enter mark" : "Review"}
      </Button>
    ) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Marks</h2>
          <p className="text-[13px] text-muted">
            Review submissions and release marks to students.
          </p>
        </div>
        <Button
          variant="primary"
          className="w-full !min-h-11 sm:w-auto"
          disabled={
            !data ||
            release.isPending ||
            (!data.released && (waiting > 0 || !data.rows.length))
          }
          onClick={async () => {
            const hide = !!data?.released;
            if (
              await confirm({
                title: hide ? "Hide marks?" : "Release marks?",
                text: hide
                  ? "Students will no longer see these marks."
                  : "Students will see their own score.",
                action: hide ? "Hide" : "Release",
              })
            )
              release.mutate(!hide);
          }}
        >
          {data?.released ? "Hide marks" : "Release marks"}
        </Button>
      </div>

      <section aria-label="Summary" className="grid gap-3 sm:grid-cols-3">
        {stats.map(([label, value, note]) => (
          <Card key={label} className="p-4">
            <div className="text-xs text-muted">{label}</div>
            <div className="mt-1 text-2xl font-bold">{value}</div>
            <div className="text-xs text-muted">{note}</div>
          </Card>
        ))}
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <input
            type="search"
            aria-label="Search students"
            placeholder="Search students..."
            className={`${inputClass} sm:!w-56`}
            value={q}
            onChange={(e) => reset(setQ)(e.target.value)}
          />
          <Dropdown
            id="mk-quiz"
            aria-label="Quiz"
            value={quiz.id}
            onChange={reset(setPicked)}
            options={published.map((x) => ({ value: x.id, label: x.title }))}
          />
          <Dropdown
            id="mk-result"
            aria-label="Result"
            value={show}
            onChange={reset(setShow)}
            options={[
              { value: "all", label: "All results" },
              ...Object.entries(RESULT).map(([value, [, label]]) => ({
                value,
                label,
              })),
            ]}
          />
          {(
            [
              ["From", from, setFrom],
              ["To", to, setTo],
            ] as const
          ).map(([label, value, set]) => (
            <label
              key={label}
              className="flex items-center gap-1.5 text-[13px] text-muted"
            >
              {label}
              <input
                type="date"
                className={`${inputClass} !w-40`}
                value={value}
                onChange={(e) => reset(set)(e.target.value)}
              />
            </label>
          ))}
        </div>

        {results.isError || roster.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load marks.</p>
            <Button
              className="mt-3"
              onClick={() => {
                results.refetch();
                roster.refetch();
              }}
            >
              Retry
            </Button>
          </div>
        ) : shown.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            {results.isPending || roster.isPending
              ? "Loading…"
              : "No students found."}
          </p>
        ) : (
          <>
            <table className="hidden w-full text-[13px] lg:table">
              <thead>
                <tr className="border-b border-line bg-hover text-left text-xs text-muted">
                  {["Student", "Submitted", "Score", "Result", "Action"].map(
                    (h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-2.5 font-semibold"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {shown.map((x) => (
                  <tr
                    key={x.id}
                    className="border-b border-line last:border-b-0 hover:bg-hover"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold">{x.name}</div>
                      <div className="text-xs text-muted">{x.id}</div>
                    </td>
                    <td className="px-4 py-3">
                      {x.r ? formatDate(x.r.submittedOn) : "—"}
                    </td>
                    <td className="px-4 py-3">{score(x)}</td>
                    <td className="px-4 py-3">{pill(x.result)}</td>
                    <td className="px-4 py-3">{action(x) ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="space-y-3 p-3 lg:hidden">
              {shown.map((x) => (
                <li
                  key={x.id}
                  className="space-y-2.5 rounded-xl border border-line p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold">{x.name}</div>
                      <div className="text-xs text-muted">
                        {x.r
                          ? `${score(x)} · ${formatDate(x.r.submittedOn)}`
                          : x.id}
                      </div>
                    </div>
                    {pill(x.result)}
                  </div>
                  {action(x, true)}
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination
          page={page}
          pageSize={size}
          total={found.length}
          sizes={[10, 25, 50]}
          noun="students"
          onPage={setPage}
          onSize={(n) => {
            setSize(n);
            setPage(1);
          }}
        />
      </Card>

      <div className="rounded-xl bg-brand-soft p-4 text-[13px]">
        <p className="font-semibold text-brand-dark">
          Teacher notes stay private
        </p>
        <p>
          Override reasons are for staff only. Students see just their released
          score.
        </p>
      </div>

      <Modal
        open={reviewing}
        onClose={() => setReviewing(false)}
        label="Quiz results"
        size="xl"
      >
        {reviewing && (
          <QuizResults quiz={quiz} onClose={() => setReviewing(false)} />
        )}
      </Modal>
    </div>
  );
}
