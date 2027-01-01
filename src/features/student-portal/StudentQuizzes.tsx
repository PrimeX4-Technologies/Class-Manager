"use client";

import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { StatusPill } from "@/components/ui/StatusPill";
import { Tabs } from "@/components/ui/Tabs";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { getMyQuizzes } from "@/lib/api/my-quizzes";
import { formatDate } from "@/lib/format";
import type { MyQuiz } from "@/types/my-quizzes";
import { QuizAttempt } from "./QuizAttempt";

export function StudentQuizzes() {
  const { session } = useAuth();
  const id = session?.studentId;
  const query = useQuery({
    queryKey: ["me", id, "quizzes"],
    queryFn: () => getMyQuizzes(id!),
    enabled: !!id,
    staleTime: 0,
    retry: false,
  });
  const [tab, setTab] = useState<"available" | "past">("available");
  const [active, setActive] = useState<MyQuiz | null>(null);

  if (query.isError) {
    const blocked =
      query.error instanceof ApiError && query.error.status === 403;
    return (
      <Card className="space-y-3 p-8 text-center" role="alert">
        {blocked && (
          <Lock size={24} aria-hidden className="mx-auto text-danger" />
        )}
        <p className="font-semibold">
          {blocked ? "Quizzes are locked" : "Could not load quizzes."}
        </p>
        {blocked ? (
          <Link href="/student" className={buttonClass("secondary")}>
            See why on Home
          </Link>
        ) : (
          <Button onClick={() => query.refetch()}>Retry</Button>
        )}
      </Card>
    );
  }
  if (query.isPending)
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-line bg-surface"
      />
    );

  const { items, className } = query.data;
  const open = items.filter((q) => q.state !== "closed" && q.used < q.attempts);
  const past = items.filter((q) => q.used > 0);

  const card = (q: MyQuiz, done: boolean) => (
    <Card key={q.id} className="space-y-3 p-4">
      <div className="flex gap-3">
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-dark"
        >
          <ClipboardList size={16} />
        </span>
        <div className="min-w-0">
          <div className="break-words text-[14px] font-semibold">{q.title}</div>
          <div className="text-xs text-muted">
            {done
              ? `Submitted ${formatDate(q.submittedAt!)}`
              : q.state === "upcoming"
                ? `Opens ${formatDate(q.opensAt.slice(0, 10))} at ${q.opensAt.slice(11)}`
                : `Due ${formatDate(q.closesAt.slice(0, 10))}${q.timeLimit ? ` · ${q.timeLimit} min` : ""}`}
          </div>
        </div>
      </div>
      <StatusPill tone={done ? "ok" : "neutral"}>
        {done
          ? "Submitted"
          : q.inProgress
            ? "In progress"
            : q.state === "upcoming"
              ? "Not open yet"
              : "Not started"}
      </StatusPill>
      <p className="text-[13px]">
        {done
          ? q.score === null
            ? "Marks are pending release."
            : `Your score: ${q.score} / ${q.marks}`
          : `${q.questionCount} questions · ${q.marks} marks · ${q.attempts - q.used} attempt(s) left`}
      </p>
      {!done && q.instructions && (
        <p className="text-xs text-muted">{q.instructions}</p>
      )}
      {!done && q.state === "available" && (
        <Button variant="primary" onClick={() => setActive(q)}>
          {q.inProgress ? "Continue quiz" : "Start quiz"}
        </Button>
      )}
    </Card>
  );
  const column = (title: string, list: MyQuiz[], done: boolean) => (
    <section className="space-y-3">
      <h3 className="text-sm font-bold">{title}</h3>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {list.length ? (
          list.map((q) => card(q, done))
        ) : (
          <Card className="p-6 text-center text-[13px] text-muted">
            Nothing here yet.
          </Card>
        )}
      </div>
    </section>
  );

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase text-brand-dark">
          {className}
        </p>
        <h2 className="text-2xl font-bold">Quizzes</h2>
        <p className="text-[13px] text-muted">
          {session?.name} · Upcoming quizzes and past attempts
        </p>
      </div>
      <Tabs
        label="Quizzes"
        tabs={[
          { id: "available", label: "Available" },
          { id: "past", label: "Past attempts" },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div id={`panel-${tab}`} role="tabpanel">
        {tab === "available"
          ? column("Available now", open, false)
          : column("Past attempts", past, true)}
      </div>
      <Modal
        open={!!active}
        onClose={() => setActive(null)}
        label="Quiz attempt"
        size="lg"
      >
        {active && id && (
          <QuizAttempt
            student={id}
            quiz={active}
            onClose={() => setActive(null)}
          />
        )}
      </Modal>
    </div>
  );
}
