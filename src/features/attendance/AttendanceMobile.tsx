"use client";

import { CheckCircle2, ListChecks, QrCode, Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import { StatusPill } from "@/components/ui/StatusPill";
import { cn } from "@/lib/cn";
import type { AttendanceRow } from "@/types";

interface Props {
  title: string;
  subtitle: string;
  items: AttendanceRow[];
  summary?: { present: number; absent: number; unmarked: number };
  loading: boolean;
  failed: boolean;
  busy: boolean;
  feedback: { tone: "ok" | "warn" | "danger"; text: string } | null;
  /** Class and date fields. */
  pickers: React.ReactNode;
  renderToggle: (row: AttendanceRow) => React.ReactNode;
  onSimulate: () => void;
  onSubmitId: (e: React.FormEvent) => void;
  id: string;
  onId: (v: string) => void;
  onMarkAll: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-LK", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

const CORNERS = [
  "left-[22%] top-5 border-l-4 border-t-4 rounded-tl",
  "right-[22%] top-5 border-r-4 border-t-4 rounded-tr",
  "bottom-16 left-[22%] border-b-4 border-l-4 rounded-bl",
  "bottom-16 right-[22%] border-b-4 border-r-4 rounded-br",
];

/** Phone layout of the Attendance page, following the Figma "Attendance (Mobile)" screen. */
export function AttendanceMobile(p: Props) {
  const [tab, setTab] = useState<"scan" | "manual">("scan");
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const list = p.items.filter((i) =>
    `${i.name} ${i.studentId}`.toLowerCase().includes(term),
  );
  const recent = p.items
    .filter((i) => i.method === "qr" && i.status === "present")
    .sort((a, b) => (b.markedAt ?? "").localeCompare(a.markedAt ?? ""))
    .slice(0, 3);
  const stats = [
    ["Present", p.summary?.present, "text-ok"],
    ["Absent", p.summary?.absent, "text-danger"],
    ["Unmarked", p.summary?.unmarked, "text-ink"],
  ] as const;

  return (
    <div className="space-y-4 md:hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{p.title}</h2>
          <p className="text-[13px] text-muted">{p.subtitle}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
        >
          Change
        </Button>
      </div>
      {picking && <Card className="space-y-3 p-3">{p.pickers}</Card>}

      <section aria-label="Summary" className="grid grid-cols-3 gap-2">
        {stats.map(([label, value, tone]) => (
          <Card key={label} className="p-3 text-center">
            <div className={cn("text-2xl font-bold", tone)}>{value ?? "–"}</div>
            <div className="text-xs text-muted">{label}</div>
          </Card>
        ))}
      </section>

      <Card className="overflow-hidden">
        <div
          role="tablist"
          aria-label="Marking method"
          className="grid grid-cols-2 border-b border-line"
        >
          {(
            [
              ["scan", "Scan QR", QrCode],
              ["manual", "Manual", ListChecks],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "-mb-px flex min-h-12 items-center justify-center gap-2 border-b-2 text-[13.5px] font-semibold",
                tab === key
                  ? "border-brand text-brand-dark"
                  : "border-transparent text-muted",
              )}
            >
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="space-y-3 p-3.5">
          {p.failed ? (
            <div role="alert" className="py-6 text-center">
              <p className="font-semibold">Could not load this session.</p>
              <Button className="mt-3" onClick={p.onRetry}>
                Retry
              </Button>
            </div>
          ) : p.loading ? (
            <div
              aria-busy="true"
              className="h-48 animate-pulse rounded-lg bg-hover"
            />
          ) : tab === "scan" ? (
            <>
              <div className="relative flex h-64 flex-col items-center justify-center gap-2 rounded-xl bg-ink text-white">
                {CORNERS.map((c) => (
                  <span
                    key={c}
                    aria-hidden
                    className={cn("absolute size-6 border-brand", c)}
                  />
                ))}
                <QrCode size={28} aria-hidden />
                <p className="text-[13px]">Hold QR pass in frame</p>
                <Button
                  variant="primary"
                  size="sm"
                  className="absolute bottom-3"
                  disabled={p.busy}
                  onClick={p.onSimulate}
                >
                  Simulate scan
                </Button>
              </div>
              <h3 className="text-[13px] text-muted">Recent QR Check-ins</h3>
              {recent.length === 0 ? (
                <p className="text-[13px] text-muted">No QR check-ins yet.</p>
              ) : (
                <ul className="space-y-2">
                  {recent.map((r) => (
                    <li
                      key={r.studentId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-line bg-page p-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold">
                          {r.name}
                        </div>
                        <div className="text-xs text-muted">
                          {r.studentId}
                          {r.markedAt && ` · ${timeOf(r.markedAt)}`}
                        </div>
                      </div>
                      <StatusPill tone="ok">Present</StatusPill>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <form onSubmit={p.onSubmitId} className="flex gap-2">
                <input
                  aria-label="Student ID"
                  value={p.id}
                  onChange={(e) => p.onId(e.target.value)}
                  placeholder="Student ID"
                  autoCapitalize="characters"
                  autoComplete="off"
                  className={cn(inputClass, "min-w-0")}
                />
                <Button
                  type="submit"
                  variant="primary"
                  className="shrink-0"
                  disabled={p.busy}
                >
                  Mark present
                </Button>
              </form>
              <label className="relative block">
                <span className="sr-only">Search students</span>
                <Search
                  size={15}
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search name or ID"
                  className={`${inputClass} pl-9`}
                />
              </label>
              <Button
                className="w-full"
                disabled={!p.summary?.unmarked}
                onClick={p.onMarkAll}
              >
                Mark all present
              </Button>
              {list.length === 0 && (
                <p className="text-center text-[13px] text-muted">
                  No students to show.
                </p>
              )}
              <ul>
                {list.map((r) => (
                  <li
                    key={r.studentId}
                    className="space-y-2 border-b border-line py-2.5 last:border-b-0"
                  >
                    <div>
                      <div className="text-[13px] font-semibold">{r.name}</div>
                      <div className="text-xs text-muted">{r.studentId}</div>
                    </div>
                    {p.renderToggle(r)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Card>

      <div role="status" aria-live="polite">
        {p.feedback && (
          <div className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2.5 rounded-xl bg-ink px-3.5 py-2 text-[13px] text-white">
            <CheckCircle2 size={16} aria-hidden className="shrink-0" />
            <span className="min-w-0 flex-1">{p.feedback.text}</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={p.onDismiss}
              className="flex size-9 shrink-0 items-center justify-center"
            >
              <X size={16} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
