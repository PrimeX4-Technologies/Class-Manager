"use client";

import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { getMyAttendance } from "@/lib/api/me";
import { longWeekday } from "@/lib/dates";
import { formatDate } from "@/lib/format";

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-LK", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

export function StudentAttendance() {
  const { session } = useAuth();
  const id = session?.studentId;
  const query = useQuery({
    queryKey: ["me", id, "attendance"],
    queryFn: () => getMyAttendance(id!),
    enabled: !!id,
  });

  if (query.isPending)
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-line bg-surface"
      />
    );
  if (query.isError)
    return (
      <Card className="p-8 text-center" role="alert">
        <p className="font-semibold">Could not load your attendance.</p>
        <Button className="mt-3" onClick={() => query.refetch()}>
          Retry
        </Button>
      </Card>
    );

  const items = query.data.items;
  const present = items.filter((i) => i.status === "present").length;
  const stats = [
    ["Present", present],
    ["Absent", items.length - present],
    [
      "Attendance rate",
      items.length ? `${Math.round((present / items.length) * 100)}%` : "–",
    ],
  ];

  return (
    <div className="space-y-4">
      <section aria-label="Summary" className="grid grid-cols-3 gap-3">
        {stats.map(([label, value]) => (
          <Card key={label} className="p-3.5">
            <div className="text-xs font-semibold text-muted">{label}</div>
            <div className="mt-1 text-2xl font-bold">{value}</div>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader title="Class sessions" hint="Newest first." />
        {items.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            No attendance has been marked yet.
          </p>
        ) : (
          <ul>
            {items.map((s) => (
              <li
                key={`${s.date}-${s.className}`}
                className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold">
                    {longWeekday(s.date)}, {formatDate(s.date)}
                  </div>
                  <div className="text-xs text-muted">
                    {s.className}
                    {s.status === "present" &&
                      ` · Arrived ${timeOf(s.markedAt)}`}
                  </div>
                </div>
                <StatusPill tone={s.status === "present" ? "ok" : "danger"}>
                  {s.status === "present" ? "Present" : "Absent"}
                </StatusPill>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
