"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/AuthProvider";
import { getMe } from "@/lib/api/me";

/** The signed-in student's own record, including the access gate result (FR-A1). Kept fresh: gate decisions must not go stale (FR-A4). */
export function useMe() {
  const { session } = useAuth();
  const id = session?.role === "student" ? session.studentId : undefined;
  return useQuery({
    queryKey: ["me", id],
    queryFn: () => getMe(id!),
    enabled: !!id,
    staleTime: 30_000,
  });
}
