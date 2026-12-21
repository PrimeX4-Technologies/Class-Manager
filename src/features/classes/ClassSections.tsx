"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DetailList } from "@/components/ui/DetailList";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { AccessPill, EnrollmentPill, FeePill } from "@/features/students/pills";
import { StudentDetailModal } from "@/features/students/StudentDetailModal";
import { listStudents } from "@/lib/api/students";
import { formatRs, formatTimeRange } from "@/lib/format";
import type { ClassItem, Student } from "@/types";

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

/** The tabs and panels shared by the class page and the class pop-up. */
export function ClassSections({ c }: { c: ClassItem }) {
  const [tab, setTab] = useState<TabId>("overview");
  return (
    <>
      <Tabs label="Class sections" tabs={TABS} value={tab} onChange={setTab} />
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
    </>
  );
}
