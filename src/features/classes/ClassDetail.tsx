"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { getClass } from "@/lib/api/classes";
import { formatTimeRange } from "@/lib/format";
import { ClassFormModal } from "./ClassFormModal";
import { ClassSections } from "./ClassSections";

/** Full-page class view at /classes/[slug] (direct link). The Classes list uses the pop-up instead. */
export function ClassDetail({ slug }: { slug: string }) {
  const { session } = useAuth();
  const [editing, setEditing] = useState(false);
  const query = useQuery({
    queryKey: ["class", slug],
    queryFn: () => getClass(slug),
  });

  const back = (
    <Link
      href="/classes"
      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-dark hover:underline"
    >
      <ArrowLeft size={15} aria-hidden /> Back to classes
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
            {notFound ? "Class not found." : "Could not load this class."}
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

  const c = query.data;
  return (
    <div className="space-y-4">
      {back}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{c.name}</h2>
          <p className="text-[13px] text-muted">
            {c.days.join(", ")} · {formatTimeRange(c.startTime, c.endTime)}
            {c.room ? ` · ${c.room}` : ""}
          </p>
        </div>
        {session?.role === "teacher" && (
          <Button onClick={() => setEditing(true)}>
            <Pencil size={14} aria-hidden /> Edit class
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        <ClassSections c={c} />
      </Card>

      <ClassFormModal
        open={editing}
        cls={c}
        onClose={() => setEditing(false)}
      />
    </div>
  );
}
