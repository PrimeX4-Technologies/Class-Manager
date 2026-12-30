"use client";

import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthProvider";
import { exportStudent, suspendStudent } from "@/lib/api/students";
import type { Student } from "@/types";
import { printStudent, type StudentExport } from "./studentPdf";

/** Teacher only: suspend (FR-A6) and export a student's data as PDF (NFR-6). */
export function StudentAdminActions({
  s,
  hideSuspend,
}: {
  s: Student;
  hideSuspend?: boolean;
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
    meta: { success: false },
    mutationFn: async (w: Window) => {
      try {
        printStudent(w, (await exportStudent(s.id)) as StudentExport);
      } catch (e) {
        w.close();
        throw e;
      }
    },
  });

  // Open the window during the click, or the browser blocks it as a pop-up.
  function exportPdf() {
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) return toast("Allow pop-ups for this site and try again.", "warn");
    w.document.write("Preparing the PDF…");
    download.mutate(w);
  }

  if (session?.role !== "teacher") return null;
  return (
    <div className="flex flex-wrap justify-end gap-2 p-4">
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
      <Button size="sm" disabled={download.isPending} onClick={exportPdf}>
        <Download size={14} aria-hidden /> Export PDF
      </Button>
    </div>
  );
}
