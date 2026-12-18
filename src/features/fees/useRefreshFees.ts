"use client";

import { useQueryClient } from "@tanstack/react-query";

/** After any money action, fees, students and student details must all refresh (access can change). */
export function useRefreshFees() {
  const qc = useQueryClient();
  return () => {
    for (const key of ["fees", "students", "student"])
      qc.invalidateQueries({ queryKey: [key] });
  };
}
