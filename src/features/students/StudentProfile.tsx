"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { approveStudent, getStudent } from "@/lib/api/students";
import { StudentDetailsList } from "./StudentDetails";
import { StudentQrCard } from "./StudentQrCard";
import { StudentAdminActions } from "./StudentAdminActions";

/** Full-page profile at /students/[id] (direct link). The list uses the quick-view modal instead. */
export function StudentProfile({ id }: { id: string }) {
  const { session } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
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
        <StudentDetailsList s={s} />
        <StudentAdminActions
          s={s}
          onDeleted={() => router.replace("/students")}
        />
      </Card>
      <Card>
        <CardHeader
          title="QR card"
          hint="Scanned at the door to mark attendance."
        />
        <StudentQrCard student={s} />
      </Card>
      <p className="text-[13px] text-muted">
        Fee history and attendance history are built in the next step.
      </p>
    </div>
  );
}
