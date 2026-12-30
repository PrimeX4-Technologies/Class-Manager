"use client";

import { CURRENT_MONTH } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import {
  AlertCircle as AlertCircleIcon,
  Hourglass as HourglassIcon,
  ShieldCheck as ShieldCheckIcon,
  Users as UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { KpiLabel } from "@/components/ui/KpiLabel";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Ban,
  CircleCheck,
  Clock,
  Eye,
  RotateCcw,
  Trash2,
  Search,
  UserPlus,
} from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal, ModalBody, ModalHeader } from "@/components/ui/Modal";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  approveStudent,
  deleteStudent,
  listStudents,
} from "@/lib/api/students";
import { confirm } from "@/lib/confirm";
import type { Student } from "@/types";
import { useClassOptions } from "@/features/classes/useClasses";
import { AddStudentModal } from "./AddStudentModal";
import { StudentProfile } from "./StudentProfile";
import { StudentActionModal, type StudentAction } from "./StudentActionModal";
import { AccessPill, EnrollmentPill, FeePill } from "./pills";
import { QrCode } from "lucide-react";
import { QrSheetModal } from "./QrSheetModal";

const STATUS_FILTER = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending approval" },
  { value: "suspended", label: "Suspended" },
];
const SIZES = [8, 16, 32];

function Kpi({
  label,
  icon,
  iconTone,
  value,
  tone,
  note,
  noteTone = "text-muted",
}: {
  label: string;
  icon?: LucideIcon;
  iconTone?: "brand" | "ok" | "warn" | "danger";
  value: number | undefined;
  tone?: string;
  note?: string;
  noteTone?: string;
}) {
  return (
    <Card className="p-4">
      <KpiLabel label={label} icon={icon} tone={iconTone} />
      <div className={`mt-2 text-3xl font-bold tracking-tight`}>
        {value ?? "–"}
      </div>
      {note && <div className={`mt-1 text-xs ${noteTone}`}>{note}</div>}
    </Card>
  );
}

/** "2026-12" -> "Dec 2026" */
const formatShortMonth = (ym: string) => formatDate(`${ym}-01`).slice(2);

function Skeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading students">
      {Array.from({ length: 6 }, (_, i) => (
        <li
          key={i}
          className="flex animate-pulse items-center gap-4 border-b border-line px-4 py-3.5 last:border-b-0"
        >
          <div className="h-8 flex-1 rounded bg-hover" />
          <div className="hidden h-5 w-24 rounded bg-hover md:block" />
          <div className="h-5 w-20 rounded bg-hover" />
        </li>
      ))}
    </ul>
  );
}

export function StudentsView() {
  const { session } = useAuth();
  const isTeacher = session?.role === "teacher";
  const qc = useQueryClient();
  const classOptions = useClassOptions();
  const CLASS_FILTER = [
    { value: "all", label: "All classes" },
    ...classOptions,
  ];

  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [cls, setCls] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(SIZES[0]);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [acting, setActing] = useState<StudentAction | null>(null);
  const [qrSheet, setQrSheet] = useState(false);

  const query = useQuery({
    queryKey: ["students", { q: dq, cls, status, page, size }],
    queryFn: () =>
      listStudents({
        q: dq,
        classId: cls === "all" ? "" : cls,
        status: status === "all" ? "" : status,
        page,
        pageSize: size,
      }),
    placeholderData: keepPreviousData,
  });
  const approve = useMutation({
    meta: { success: "Student approved." },
    mutationFn: approveStudent,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });

  const remove = useMutation({
    meta: { success: "Student deleted." },
    mutationFn: deleteStudent,
    onSuccess: () => {
      for (const key of [
        "students",
        "fees",
        "classes",
        "messages",
        "attendance",
      ])
        qc.invalidateQueries({ queryKey: [key] });
    },
  });

  async function onDelete(s: Student) {
    const ok = await confirm({
      title: "Delete student?",
      text: `${s.name} and their records will be permanently deleted. This cannot be undone.`,
      action: "Delete",
    });
    if (ok) remove.mutate(s.id);
  }

  const data = query.data;
  const items = data?.items ?? [];
  const filtered = q !== "" || cls !== "all" || status !== "all";

  function reset() {
    setQ("");
    setCls("all");
    setStatus("all");
    setPage(1);
  }

  const action = (s: Student) => (
    <>
      {isTeacher && s.enrollment === "pending" && (
        <Button
          size="sm"
          variant="primary"
          disabled={approve.isPending && approve.variables === s.id}
          onClick={() => approve.mutate(s.id)}
        >
          Approve
        </Button>
      )}
      {isTeacher && s.enrollment !== "pending" && (
        <>
          <Button
            size="sm"
            variant={s.enrollment === "suspended" ? "secondary" : "danger"}
            aria-label={`${s.enrollment === "suspended" ? "Reactivate" : "Suspend"} ${s.name}`}
            title={s.enrollment === "suspended" ? "Reactivate" : "Suspend"}
            className="!w-8 !px-0"
            onClick={() => setActing({ kind: "suspend", student: s })}
          >
            {s.enrollment === "suspended" ? (
              <RotateCcw size={15} aria-hidden />
            ) : (
              <Ban size={15} aria-hidden />
            )}
          </Button>
          <Button
            size="sm"
            aria-label={`Extend grace for ${s.name}`}
            className="!w-8 !px-0"
            // Grace only applies to an overdue fee on an active student.
            disabled={s.feeStatus !== "overdue" || s.enrollment !== "active"}
            title={
              s.feeStatus !== "overdue" ? "No overdue fee" : "Extend grace"
            }
            onClick={() => setActing({ kind: "extend", student: s })}
          >
            <Clock size={15} aria-hidden />
          </Button>
        </>
      )}
      {isTeacher && (
        <Button
          size="sm"
          variant="danger"
          aria-label={`Delete ${s.name}`}
          title="Delete"
          className="!w-8 !px-0"
          disabled={remove.isPending}
          onClick={() => onDelete(s)}
        >
          <Trash2 size={15} aria-hidden />
        </Button>
      )}
      <Button
        size="sm"
        variant="soft"
        aria-label={`View ${s.name}`}
        title="View"
        className="!w-8 !px-0"
        onClick={() => setViewing(s.id)}
      >
        <Eye size={15} aria-hidden />
      </Button>
    </>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Students Management</h2>
          <p className="text-[13px] text-muted">
            Manage enrolments, guardian contacts, QR cards and monthly fee
            statuses
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setQrSheet(true)}>
            <QrCode size={15} aria-hidden /> QR cards
          </Button>
          <Button variant="primary" onClick={() => setAdding(true)}>
            <UserPlus size={15} aria-hidden /> Add Student
          </Button>
        </div>
      </div>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Kpi
          label="Total students"
          note={`Across ${classOptions.length} classes`}
          icon={UsersIcon}
          iconTone="brand"
          value={data?.counts.total}
        />
        <Kpi
          label="Active"
          note={
            data?.counts.total
              ? `${Math.round((data.counts.active / data.counts.total) * 100)}% of enrolled`
              : undefined
          }
          noteTone="text-ok"
          icon={ShieldCheckIcon}
          iconTone="ok"
          value={data?.counts.active}
        />
        <Kpi
          label="Pending approval"
          note="Needs teacher review"
          noteTone="text-warn"
          icon={HourglassIcon}
          iconTone="warn"
          value={data?.counts.pending}
        />
        <Kpi
          label="Overdue fees"
          note="Past the due date"
          noteTone="text-danger"
          icon={AlertCircleIcon}
          iconTone="danger"
          value={data?.counts.overdue}
        />
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-3">
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search students</span>
            <Search
              size={15}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID or guardian phone..."
              className={`${inputClass} pl-9`}
            />
          </label>
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <label htmlFor="f-size">Show</label>
            <Dropdown
              id="f-size"
              className="w-[4.5rem]"
              value={String(size)}
              onChange={(v) => {
                setSize(+v);
                setPage(1);
              }}
              options={SIZES.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
            />
            <span>entries</span>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <Dropdown
              id="f-class"
              aria-label="Filter by class"
              className="sm:w-44"
              value={cls}
              onChange={(v) => {
                setCls(v);
                setPage(1);
              }}
              options={CLASS_FILTER}
            />
            <Dropdown
              id="f-status"
              aria-label="Filter by status"
              className="sm:w-44"
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
              options={STATUS_FILTER}
            />
          </div>
          <span className="rounded-lg border border-line px-3 py-2 text-[13px] font-semibold sm:ml-auto">
            Fees: {formatShortMonth(CURRENT_MONTH)}
          </span>
        </div>

        {query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load students.</p>
            <p className="mt-1 text-[13px] text-muted">
              Check your connection and try again.
            </p>
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-semibold">
              {filtered
                ? "No students match these filters."
                : "No students yet."}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {filtered
                ? "Try a different search or clear the filters."
                : "Add your first student to get started."}
            </p>
            {filtered && (
              <Button className="mt-3" onClick={reset}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop and tablet: table */}
            <div className="hidden overflow-x-auto min-[1440px]:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line bg-hover text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {[
                      "Student name",
                      "Guardian phone",
                      "Class",
                      "Enrolment status",
                      "Fee status",
                      "Access",
                      "Action",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-2.5 py-3 font-semibold last:text-right"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody
                  className={query.isPlaceholderData ? "opacity-60" : undefined}
                >
                  {items.map((s) => (
                    <tr
                      key={s.id}
                      className="border-b border-line last:border-b-0 hover:bg-hover"
                    >
                      <td className="min-w-36 px-2.5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setViewing(s.id)}
                          className="text-left text-[13px] font-semibold hover:underline"
                        >
                          {s.name}
                        </button>
                        <div className="text-xs text-muted">{s.id}</div>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3.5 text-[13px]">
                        {s.guardianPhone}
                        {s.phoneVerified && (
                          <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-ok">
                            <CircleCheck size={13} aria-hidden /> Verified
                          </div>
                        )}
                      </td>
                      <td className="px-2.5 py-3.5 text-[13px]">
                        {s.className}
                      </td>
                      <td className="px-2.5 py-3.5">
                        <EnrollmentPill status={s.enrollment} />
                      </td>
                      <td className="px-2.5 py-3.5">
                        <FeePill s={s} />
                      </td>
                      <td className="px-2.5 py-3.5">
                        <AccessPill s={s} />
                      </td>
                      <td className="px-2.5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {action(s)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone: cards */}
            <ul
              className={`min-[1440px]:hidden ${query.isPlaceholderData ? "opacity-60" : ""}`}
            >
              {items.map((s) => (
                <li
                  key={s.id}
                  className="space-y-3 border-b border-line px-4 py-4 last:border-b-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setViewing(s.id)}
                      className="flex min-w-0 flex-col gap-1.5 text-left"
                    >
                      <div className="text-left break-words text-[14px] font-semibold">
                        {s.name}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                        <span>{s.id}</span>
                        <span>{s.className}</span>
                      </div>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
                    {s.guardianPhone}
                    {s.phoneVerified && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-ok">
                        <CircleCheck size={13} aria-hidden /> Verified
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <EnrollmentPill status={s.enrollment} />
                    <FeePill s={s} />
                    <AccessPill s={s} />
                  </div>
                  <div className="flex flex-wrap gap-2">{action(s)}</div>
                </li>
              ))}
            </ul>
          </>
        )}

        {data && items.length > 0 && (
          <Pagination
            page={page}
            pageSize={size}
            total={data.total}
            noun="students"
            onPage={setPage}
          />
        )}
      </Card>

      <AddStudentModal open={adding} onClose={() => setAdding(false)} />
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        label="Student details"
        size="lg"
      >
        <ModalHeader title="Student details" onClose={() => setViewing(null)} />
        <ModalBody>
          {viewing && (
            <StudentProfile
              id={viewing}
              onClose={() => setViewing(null)}
              onAction={setActing}
            />
          )}
        </ModalBody>
      </Modal>
      <StudentActionModal action={acting} onClose={() => setActing(null)} />
      <QrSheetModal open={qrSheet} onClose={() => setQrSheet(false)} />
    </div>
  );
}
