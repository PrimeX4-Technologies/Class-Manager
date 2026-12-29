"use client";

import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { getMyAttendance } from "@/lib/api/me";
import { TODAY_ISO, addDays, longWeekday } from "@/lib/dates";
import { formatDate, formatMonth } from "@/lib/format";

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-LK", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

const SIZES = [10, 25, 50];
const MONTH = TODAY_ISO.slice(0, 7);
const FIRST_DAY = `${MONTH}-01`;
// Day 1 + 31 days always lands in the next month; step back from its first day.
const LAST_DAY = addDays(`${addDays(FIRST_DAY, 31).slice(0, 7)}-01`, -1);

export function StudentAttendance() {
  const { session } = useAuth();
  const id = session?.studentId;
  const [q, setQ] = useState("");
  const [from, setFrom] = useState(FIRST_DAY);
  const [to, setTo] = useState(LAST_DAY);
  const [size, setSize] = useState(SIZES[0]);
  const [page, setPage] = useState(1);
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

  // This month only. An emptied date box means no limit on that side.
  const items = query.data.items.filter(
    (i) =>
      i.date.startsWith(MONTH) &&
      (!from || i.date >= from) &&
      (!to || i.date <= to),
  );
  const term = q.trim().toLowerCase();
  const found = items
    .filter((i) =>
      `${longWeekday(i.date)}, ${formatDate(i.date)} ${i.status} ${i.status === "present" ? timeOf(i.markedAt) : ""}`
        .toLowerCase()
        .includes(term),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const rows = found.slice((page - 1) * size, page * size);
  const changed = q !== "" || from !== FIRST_DAY || to !== LAST_DAY;
  const dates = [
    ["From", "att-from", from, setFrom],
    ["To", "att-to", to, setTo],
  ] as const;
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

      <Card className="overflow-hidden">
        <CardHeader title="Class sessions" hint={formatMonth(MONTH)} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-3">
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search attendance</span>
            <Search
              size={15}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search date or status"
              className={`${inputClass} pl-9`}
            />
          </label>
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <label htmlFor="att-size">Show</label>
            <Dropdown
              id="att-size"
              className="w-[4.5rem]"
              value={String(size)}
              onChange={(v) => {
                setSize(+v);
                setPage(1);
              }}
              options={SIZES.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
            />
            <span>entries</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted xl:ml-auto">
            {dates.map(([label, inputId, value, set]) => (
              <label key={inputId} className="flex items-center gap-2">
                {label}
                <input
                  id={inputId}
                  type="date"
                  value={value}
                  min={FIRST_DAY}
                  max={LAST_DAY}
                  onChange={(e) => {
                    set(e.target.value);
                    setPage(1);
                  }}
                  className={`${inputClass} !w-40`}
                />
              </label>
            ))}
            <Button
              disabled={!changed}
              onClick={() => {
                setQ("");
                setFrom(FIRST_DAY);
                setTo(LAST_DAY);
                setPage(1);
              }}
            >
              <X size={14} aria-hidden /> Clear
            </Button>
          </div>
        </div>
        {found.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            {changed
              ? "No sessions match your search or date range."
              : "No attendance has been marked this month."}
          </p>
        ) : (
          <ul>
            {rows.map((s) => (
              <li
                key={`${s.date}-${s.className}`}
                className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold">
                    {longWeekday(s.date)}, {formatDate(s.date)}
                  </div>
                  {s.status === "present" && (
                    <div className="text-xs text-muted">
                      Arrived {timeOf(s.markedAt)}
                    </div>
                  )}
                </div>
                <StatusPill tone={s.status === "present" ? "ok" : "danger"}>
                  {s.status === "present" ? "Present" : "Absent"}
                </StatusPill>
              </li>
            ))}
          </ul>
        )}
        {found.length > 0 && (
          <Pagination
            page={page}
            pageSize={size}
            total={found.length}
            noun="sessions"
            onPage={setPage}
          />
        )}
      </Card>
    </div>
  );
}
