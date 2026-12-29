"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ban, Check, Clock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { approveStudent, getStudent } from "@/lib/api/students";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { Student } from "@/types";
import { EnrollmentPill, FeePill } from "./pills";
import { StudentActionModal, type StudentAction } from "./StudentActionModal";
import { StudentDetailsList } from "./StudentDetails";
import { StudentQrCard } from "./StudentQrCard";
import { StudentAdminActions } from "./StudentAdminActions";

function Progress({ s }: { s: Student }) {
  const approved = s.enrollment !== "pending";
  // Step dates are not stored yet, so each step shows its state only.
  const steps = [
    ["Registered", true, "Done"],
    ["Guardian OTP", s.phoneVerified, s.phoneVerified ? "Verified" : "Waiting"],
    ["Approved", approved, approved ? "Done" : "Waiting"],
    [
      "Active",
      s.enrollment === "active",
      s.enrollment === "active"
        ? "Current"
        : s.enrollment === "suspended"
          ? "Suspended"
          : "Waiting",
    ],
  ] as const;
  // The API sends consentAt with the record; older mock rows do not have it.
  const { consentAt } = s as Student & { consentAt?: string };
  const facts = [
    ["Guardian", s.guardianName],
    ["Phone", s.guardianPhone],
    ["Enrolled class", s.className],
    [
      "Data consent",
      consentAt ? formatDate(consentAt.slice(0, 10)) : "Not recorded",
    ],
  ];

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Enrollment progress"
        hint="4-stage verification and activation"
        action={
          <span className="text-xs font-semibold text-ok">
            {steps.filter(([, done]) => done).length} of 4 completed
          </span>
        }
      />
      <ol className="grid grid-cols-2 gap-2 p-4 xl:grid-cols-4">
        {steps.map(([label, done, note], i) => (
          <li
            key={label}
            className={cn("rounded-lg p-3", done ? "bg-ok-soft" : "bg-hover")}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-muted">
              <span
                aria-hidden
                className={cn(
                  "flex size-5 items-center justify-center rounded-full text-white",
                  done ? "bg-ok" : "bg-neutral",
                )}
              >
                {done ? <Check size={12} /> : <Clock size={12} />}
              </span>
              Step {i + 1}
            </div>
            <div className="mt-2 text-[13px] font-semibold">{label}</div>
            <div className="text-xs text-muted">{note}</div>
          </li>
        ))}
      </ol>
      <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-line p-4 xl:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="text-[13px] font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/**
 * Student view: a pop-up on the Students list, and the full page at /students/[id] for direct links.
 * In the pop-up, pass onClose and onAction, so the action dialog opens beside it rather than inside it.
 */
export function StudentProfile({
  id,
  onClose,
  onAction,
}: {
  id: string;
  onClose?: () => void;
  onAction?: (action: StudentAction) => void;
}) {
  const embedded = !!onClose;
  const { session } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [acting, setActing] = useState<StudentAction | null>(null);
  const query = useQuery({
    queryKey: ["student", id],
    queryFn: () => getStudent(id),
  });
  const approve = useMutation({
    meta: { success: "Student approved." },
    mutationFn: () => approveStudent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student", id] });
      qc.invalidateQueries({ queryKey: ["students"] });
    },
  });

  const back = embedded ? null : (
    <Link
      href="/students"
      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-dark hover:underline"
    >
      <ArrowLeft size={15} aria-hidden /> Back to students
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
            {notFound ? "Student not found." : "Could not load this student."}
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

  const s = query.data;
  const isTeacher = session?.role === "teacher";
  const suspended = s.enrollment === "suspended";
  return (
    <div className="space-y-4">
      {back}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold">{s.name}</h2>
            <span className="rounded bg-neutral-soft px-2 py-0.5 text-xs font-semibold text-neutral">
              {s.id}
            </span>
            <EnrollmentPill status={s.enrollment} />
            <FeePill s={s} />
          </div>
          <p className="text-[13px] text-muted">
            Guardian: {s.guardianName} ({s.guardianPhone})
            {s.phoneVerified && (
              <span className="ml-2 font-semibold text-ok">✓ Verified</span>
            )}
          </p>
        </div>
        {isTeacher && s.enrollment === "pending" && (
          <Button
            variant="primary"
            disabled={approve.isPending}
            onClick={() => approve.mutate()}
          >
            Approve student
          </Button>
        )}
        {isTeacher && s.enrollment !== "pending" && (
          <div className="flex gap-2">
            <Button
              disabled={s.feeStatus !== "overdue" || suspended}
              title={s.feeStatus !== "overdue" ? "No overdue fee" : undefined}
              onClick={() =>
                (onAction ?? setActing)({ kind: "extend", student: s })
              }
            >
              <Clock size={14} aria-hidden /> Extend grace
            </Button>
            <Button
              variant={suspended ? "secondary" : "danger"}
              onClick={() =>
                (onAction ?? setActing)({ kind: "suspend", student: s })
              }
            >
              <Ban size={14} aria-hidden />{" "}
              {suspended ? "Reactivate" : "Suspend"}
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardHeader title="Student details" />
        <StudentDetailsList s={s} />
        <StudentAdminActions
          s={s}
          hideSuspend
          onDeleted={onClose ?? (() => router.replace("/students"))}
        />
      </Card>

      <div
        className={cn(
          "grid items-stretch gap-4",
          !embedded && "lg:grid-cols-[25rem_minmax(0,1fr)]",
        )}
      >
        <Card>
          <CardHeader
            title="Student QR pass"
            hint="Scanned at the door to mark attendance."
          />
          <StudentQrCard student={s} />
        </Card>
        <Progress s={s} />
      </div>

      {!embedded && (
        <StudentActionModal action={acting} onClose={() => setActing(null)} />
      )}
    </div>
  );
}
