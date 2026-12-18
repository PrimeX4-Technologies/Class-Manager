"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DetailList } from "@/components/ui/DetailList";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { useAuth } from "@/features/auth/AuthProvider";
import { AccessPill, EnrollmentPill, FeePill } from "@/features/students/pills";
import { StudentDetailModal } from "@/features/students/StudentDetailModal";
import { ApiError } from "@/lib/api/client";
import { getClass } from "@/lib/api/classes";
import { listStudents } from "@/lib/api/students";
import { formatRs, formatTimeRange } from "@/lib/format";
import type { Student } from "@/types";
import { ClassFormModal } from "./ClassFormModal";

// Attendance, Fees and the v2.0 LMS tabs (Materials, Quizzes, Gradebook) are added here as those pages are built.
type TabId = "overview" | "students";
const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "students", label: "Students" },
];

function ClassStudents({ classId }: { classId: string }) {
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Student | null>(null);
  const size = 8;
  const query = useQuery({
    queryKey: ["students", { classId, page, size }],
    queryFn: () =>
      listStudents({ q: "", classId, status: "", page, pageSize: size }),
    placeholderData: keepPreviousData,
  });

  if (query.isPending)
    return (
      <div
        aria-busy="true"
        className="m-4 h-32 animate-pulse rounded-lg bg-hover"
      />
    );
  if (query.isError) {
    return (
      <div role="alert" className="p-8 text-center">
        <p className="font-semibold">Could not load students.</p>
        <Button className="mt-3" onClick={() => query.refetch()}>
          Retry
        </Button>
      </div>
    );
  }
  const { items, total } = query.data;
  if (items.length === 0)
    return (
      <p className="p-8 text-center text-[13px] text-muted">
        No students in this class yet.
      </p>
    );

  return (
    <>
      <ul className={query.isPlaceholderData ? "opacity-60" : undefined}>
        {items.map((s) => (
          <li
            key={s.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2.5 last:border-b-0"
          >
            <div className="min-w-0 flex-1 basis-44">
              <button
                type="button"
                onClick={() => setViewing(s)}
                className="text-left text-[13px] font-semibold hover:underline"
              >
                {s.name}
              </button>
              <div className="text-xs text-muted">
                {s.id} · {s.guardianPhone}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <EnrollmentPill status={s.enrollment} />
              <FeePill s={s} />
              <AccessPill s={s} />
            </div>
          </li>
        ))}
      </ul>
      <Pagination
        page={page}
        pageSize={size}
        total={total}
        noun="students"
        onPage={setPage}
      />
      <StudentDetailModal student={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

export function ClassDetail({ slug }: { slug: string }) {
  const { session } = useAuth();
  const [tab, setTab] = useState<TabId>("overview");
  const [editing, setEditing] = useState(false);
  const query = useQuery({
    queryKey: ["class", slug],
    queryFn: () => getClass(slug),
  });

  const back = (
    <Link
      href="/classes"
      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-dark hover:underline"
    >
      <ArrowLeft size={15} aria-hidden /> Back to classes
    </Link>
  );

  if (query.isPending)
    return (
      <div
        aria-busy="true"
        className="h-40 animate-pulse rounded-xl border border-line bg-surface"
      />
    );
  if (query.isError) {
    const notFound =
      query.error instanceof ApiError && query.error.status === 404;
    return (
      <div className="space-y-3">
        {back}
        <Card className="p-8 text-center" role="alert">
          <p className="font-semibold">
            {notFound ? "Class not found." : "Could not load this class."}
          </p>
          {!notFound && (
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          )}
        </Card>
      </div>
    );
  }

  const c = query.data;
  return (
    <div className="space-y-4">
      {back}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{c.name}</h2>
          <p className="text-[13px] text-muted">
            {c.days.join(", ")} · {formatTimeRange(c.startTime, c.endTime)}
            {c.room ? ` · ${c.room}` : ""}
          </p>
        </div>
        {session?.role === "teacher" && (
          <Button onClick={() => setEditing(true)}>Edit class</Button>
        )}
      </div>

      <Card className="overflow-hidden">
        <Tabs
          label="Class sections"
          tabs={TABS}
          value={tab}
          onChange={setTab}
        />
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "overview" ? (
            <DetailList
              rows={[
                [
                  "Schedule",
                  `${c.days.join(", ")} · ${formatTimeRange(c.startTime, c.endTime)}`,
                ],
                ["Room", c.room || "Not set"],
                ["Monthly fee", formatRs(c.monthlyFee)],
                ["Grace period", `${c.graceDays} days`],
                ["Active students", c.studentCount],
                ["Pending approval", c.pendingCount],
              ]}
            />
          ) : (
            <ClassStudents classId={c.id} />
          )}
        </div>
      </Card>

      <ClassFormModal
        open={editing}
        cls={c}
        onClose={() => setEditing(false)}
      />
    </div>
  );
}
