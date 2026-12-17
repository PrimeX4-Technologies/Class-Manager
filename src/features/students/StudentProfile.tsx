"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { approveStudent, getStudent } from "@/lib/api/students";
import { AccessPill, EnrollmentPill, FeePill } from "./pills";

export function StudentProfile({ id }: { id: string }) {
  const { session } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["student", id],
    queryFn: () => getStudent(id),
  });
  const approve = useMutation({
    mutationFn: () => approveStudent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student", id] });
      qc.invalidateQueries({ queryKey: ["students"] });
    },
  });

  const back = (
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
  const rows: [string, React.ReactNode][] = [
    ["Student ID", s.id],
    [
      "Class",
      `${s.className} · Rs. ${s.monthlyFee.toLocaleString("en-LK")} / month`,
    ],
    ["Guardian", s.guardianName],
    [
      "Guardian phone",
      `${s.guardianPhone}${s.phoneVerified ? " · verified" : ""}`,
    ],
    ["Enrolment", <EnrollmentPill key="e" status={s.enrollment} />],
    ["Fees", <FeePill key="f" s={s} />],
    ["Access", <AccessPill key="a" s={s} />],
  ];

  return (
    <div className="space-y-4">
      {back}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{s.name}</h2>
        {s.enrollment === "pending" && session?.role === "teacher" && (
          <Button
            variant="primary"
            disabled={approve.isPending}
            onClick={() => approve.mutate()}
          >
            Approve student
          </Button>
        )}
      </div>
      <Card>
        <CardHeader title="Details" />
        <dl>
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5 last:border-b-0"
            >
              <dt className="text-[13px] text-muted">{k}</dt>
              <dd className="text-[13px] font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <p className="text-[13px] text-muted">
        QR card, fee history and attendance history are built in the next step.
      </p>
    </div>
  );
}
