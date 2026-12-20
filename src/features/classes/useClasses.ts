"use client";

import { useQuery } from "@tanstack/react-query";
import { listClasses } from "@/lib/api/classes";

/** Shared class list, used by the Classes page and by the class dropdowns elsewhere. */
export function useClasses() {
  return useQuery({
    queryKey: ["classes"],
    queryFn: listClasses,
    staleTime: 60_000,
  });
}

export function useClassOptions() {
  const q = useClasses();
  return (q.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));
}
