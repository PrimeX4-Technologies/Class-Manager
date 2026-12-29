"use client";

import { confirm } from "@/lib/confirm";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  deleteStudent,
  exportStudent,
  suspendStudent,
} from "@/lib/api/students";
import type { Student } from "@/types";

/** Teacher only: suspend (FR-A6), export and delete a student's data (NFR-6). */
export function StudentAdminActions({
  s,
  onDeleted,
  hideSuspend,
}: {
  s: Student;
  hideSuspend?: boolean;
  onDeleted: () => void;
}) {
  const { session } = useAuth();
  const qc = useQueryClient();
  const suspended = s.enrollment === "suspended";
  const refresh = () => {
    for (const key of ["students", "fees", "classes", "messages", "attendance"])
      qc.invalidateQueries({ queryKey: [key] });
  };

  const suspend = useMutation({
    meta: {
      success: suspended ? "Student reactivated." : "Student suspended.",
    },
    mutationFn: () => suspendStudent(s.id, !suspended),
    onSuccess: () => {
      refresh();
      qc.invalidateQueries({ queryKey: ["student", s.id] });
    },
  });
  const download = useMutation({
    meta: { success: "Student data downloaded." },
    mutationFn: () => exportStudent(s.id),
    onSuccess: (data) => {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `${s.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
  });
  const remove = useMutation({
    meta: { success: "Student deleted." },
    mutationFn: () => deleteStudent(s.id),
    onSuccess: () => {
      onDeleted();
      refresh();
    },
  });

  if (session?.role !== "teacher") return null;
  return (
    <div className="flex flex-wrap gap-2 p-4">
      {!hideSuspend && s.enrollment !== "pending" && (
        <Button
          size="sm"
          variant={suspended ? "secondary" : "danger"}
          disabled={suspend.isPending}
          onClick={async () => {
            if (
              suspended ||
              (await confirm({
                title: "Suspend student?",
                text: `${s.name} will lose access until reactivated.`,
                action: "Suspend",
              }))
            )
              suspend.mutate();
          }}
        >
          {suspended ? "Reactivate" : "Suspend"}
        </Button>
      )}
      <Button
        size="sm"
        disabled={download.isPending}
        onClick={() => download.mutate()}
      >
        <Download size={14} aria-hidden /> Export data
      </Button>
      <Button
        size="sm"
        variant="danger"
        disabled={remove.isPending}
        onClick={async () => {
          const ok = await confirm({
            title: "Delete student?",
            text: `${s.name} and their records will be permanently deleted. This cannot be undone.`,
            action: "Delete",
          });
          if (ok) remove.mutate();
        }}
      >
        Delete student
      </Button>
    </div>
  );
}
