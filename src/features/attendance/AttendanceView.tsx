"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CheckCheck, Info, ScanLine, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, inputClass } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { StatusPill } from "@/components/ui/StatusPill";
import { useClasses, useClassOptions } from "@/features/classes/useClasses";
import { getSheet, markAllPresent, markAttendance } from "@/lib/api/attendance";
import { cn } from "@/lib/cn";
import { isValidDate, longWeekday, TODAY_ISO } from "@/lib/dates";
import { formatShortDate, formatTimeRange } from "@/lib/format";
import type { AttendanceRow, AttendanceSheet, AttendanceStatus } from "@/types";
import { AttendanceMobile } from "./AttendanceMobile";

const SIZES = [10, 25, 50];

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-LK", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

function StatusLabel({ row }: { row: AttendanceRow }) {
  if (row.status === "present")
    return <StatusPill tone="ok">Present</StatusPill>;
  if (row.status === "absent")
    return <StatusPill tone="danger">Absent</StatusPill>;
  return <StatusPill tone="neutral">Not marked</StatusPill>;
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | undefined;
  tone?: string;
}) {
  return (
    <Card className="p-3.5">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className={cn("mt-1 text-2xl font-bold tracking-tight", tone)}>
        {value ?? "–"}
      </div>
    </Card>
  );
}

/** Two-button toggle. Pressing the active button again clears the mark (undo). */
function MarkToggle({
  row,
  disabled,
  onMark,
}: {
  row: AttendanceRow;
  disabled: boolean;
  onMark: (s: AttendanceStatus) => void;
}) {
  const btn = (
    status: "present" | "absent",
    label: string,
    activeClass: string,
  ) => {
    const on = row.status === status;
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${label}: ${row.name}`}
        disabled={disabled}
        onClick={() => onMark(on ? "unmarked" : status)}
        className={cn(
          "min-h-9 min-w-[4.5rem] rounded-lg border px-3 text-[13px] font-semibold disabled:opacity-50",
          on ? activeClass : "border-line bg-surface text-muted hover:bg-hover",
        )}
      >
        {label}
      </button>
    );
  };
  return (
    <div className="flex gap-1.5">
      {btn("present", "Present", "border-ok bg-ok-soft text-ok")}
      {btn("absent", "Absent", "border-danger bg-danger-soft text-danger")}
    </div>
  );
}

export function AttendanceView() {
  const params = useSearchParams();
  const classOptions = useClassOptions();
  const classes = useClasses();
  const qc = useQueryClient();

  const [classPick, setClassPick] = useState(params.get("class") ?? "");
  const classId = classPick || classOptions[0]?.value || "";
  const dateParam = params.get("date");
  const [date, setDate] = useState(
    dateParam && isValidDate(dateParam) ? dateParam : TODAY_ISO,
  );

  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(SIZES[1]);
  const [scan, setScan] = useState("");
  const [feedback, setFeedback] = useState<{
    tone: "ok" | "warn" | "danger";
    text: string;
  } | null>(null);
  const scanRef = useRef<HTMLInputElement>(null);

  const key = ["attendance", classId, date];
  const query = useQuery({
    queryKey: key,
    queryFn: () => getSheet(classId, date),
    enabled: !!classId && isValidDate(date),
    placeholderData: keepPreviousData,
  });
  const store = (sheet: AttendanceSheet) => qc.setQueryData(key, sheet);
  const mark = useMutation({
    meta: {
      success: (_data, v) => {
        const m = v as { status: AttendanceStatus; method: string };
        if (m.method === "qr") return null; // the scan already shows its own message
        return m.status === "unmarked"
          ? "Mark cleared."
          : `Marked ${m.status}.`;
      },
    },
    mutationFn: markAttendance,
    onSuccess: store,
  });
  const markAll = useMutation({
    meta: { success: "All students marked present." },
    mutationFn: () => markAllPresent(classId, date),
    onSuccess: store,
  });

  const sheet = query.data;
  const sameSheet = sheet?.classId === classId && sheet?.date === date; // ignore stale placeholder data when deciding actions
  const items = sheet?.items ?? [];
  const term = q.trim().toLowerCase();
  const filtered = term
    ? items.filter(
        (i) =>
          i.name.toLowerCase().includes(term) ||
          i.studentId.toLowerCase().includes(term),
      )
    : items;
  const visible = filtered.slice((page - 1) * size, page * size);

  const send = (
    studentId: string,
    status: AttendanceStatus,
    method: "qr" | "manual",
    onDone?: () => void,
  ) =>
    mark.mutate(
      { classId, date, studentId, status, method },
      { onSuccess: onDone },
    );

  function onScan(e: React.FormEvent) {
    e.preventDefault();
    const id = scan.trim().toUpperCase();
    if (!id || !sameSheet) return;
    const row = items.find((i) => i.studentId === id);
    if (!row)
      return setFeedback({
        tone: "danger",
        text: `${id} is not in this class.`,
      });
    if (row.status === "present")
      setFeedback({
        tone: "warn",
        text: `${row.name} is already marked present.`,
      });
    else
      send(id, "present", "qr", () =>
        setFeedback({ tone: "ok", text: `${row.name} marked present.` }),
      );
    setScan("");
    scanRef.current?.focus(); // ready for the next scan
  }

  const summary = sameSheet ? sheet?.summary : undefined;
  const cls = classes.data?.items.find((c) => c.id === classId);

  /** Demo stand-in for the camera: marks the next unmarked student as scanned. */
  function simulateScan() {
    if (!sameSheet) return;
    const row = items.find((i) => i.status === "unmarked");
    if (!row)
      return setFeedback({ tone: "warn", text: "Everyone is already marked." });
    send(row.studentId, "present", "qr", () =>
      setFeedback({
        tone: "ok",
        text: `Last scanned: ${row.name}, marked present`,
      }),
    );
  }

  const toggleFor = (row: AttendanceRow) => (
    <MarkToggle
      row={row}
      disabled={
        !sameSheet ||
        (mark.isPending && mark.variables?.studentId === row.studentId)
      }
      onMark={(s) => send(row.studentId, s, "manual")}
    />
  );
  const scanTone = feedback
    ? {
        ok: "bg-ok-soft text-ok",
        warn: "bg-warn-soft text-warn",
        danger: "bg-danger-soft text-danger",
      }[feedback.tone]
    : "";

  return (
    <>
      <AttendanceMobile
        title={cls?.name ?? "Attendance"}
        subtitle={[
          `${date === TODAY_ISO ? "Today" : longWeekday(date)}, ${formatShortDate(date)}`,
          cls && formatTimeRange(cls.startTime, cls.endTime),
          cls?.room,
        ]
          .filter(Boolean)
          .join(" · ")}
        items={sameSheet ? items : []}
        summary={summary}
        loading={!classId || query.isPending || !sameSheet}
        failed={query.isError}
        busy={!sameSheet || mark.isPending}
        feedback={
          mark.isError || markAll.isError
            ? { tone: "danger", text: "Could not save attendance. Try again." }
            : feedback
        }
        pickers={
          <>
            <Field label="Class" htmlFor="am-class">
              <Dropdown
                id="am-class"
                fullWidth
                value={classId}
                onChange={(v) => {
                  setClassPick(v);
                  setFeedback(null);
                }}
                options={classOptions}
              />
            </Field>
            <Field label="Date" htmlFor="am-date">
              <Input
                id="am-date"
                type="date"
                value={date}
                max={TODAY_ISO}
                onChange={(e) => {
                  if (isValidDate(e.target.value)) {
                    setDate(e.target.value);
                    setFeedback(null);
                  }
                }}
              />
            </Field>
          </>
        }
        renderToggle={toggleFor}
        onSimulate={simulateScan}
        onSubmitId={onScan}
        id={scan}
        onId={setScan}
        onMarkAll={() => markAll.mutate()}
        onRetry={() => query.refetch()}
        onDismiss={() => {
          setFeedback(null);
          mark.reset();
          markAll.reset();
        }}
      />
      <div className="hidden space-y-4 md:block">
        <Card className="flex flex-wrap items-end gap-3 p-4">
          <Field label="Class" htmlFor="at-class">
            <Dropdown
              id="at-class"
              value={classId}
              onChange={(v) => {
                setClassPick(v);
                setPage(1);
                setFeedback(null);
              }}
              options={classOptions}
              placeholder="Choose a class"
            />
          </Field>
          <div className="w-full sm:w-44">
            <Field label="Date" htmlFor="at-date">
              <Input
                id="at-date"
                type="date"
                value={date}
                max={TODAY_ISO}
                onChange={(e) => {
                  if (isValidDate(e.target.value)) {
                    setDate(e.target.value);
                    setPage(1);
                    setFeedback(null);
                  }
                }}
              />
            </Field>
          </div>
          <Button
            className="w-full sm:ml-auto sm:w-auto"
            disabled={
              !sameSheet || markAll.isPending || (summary?.unmarked ?? 0) === 0
            }
            onClick={() => markAll.mutate()}
          >
            <CheckCheck size={15} aria-hidden />{" "}
            {markAll.isPending ? "Marking…" : "Mark all present"}
          </Button>
        </Card>

        {sameSheet && sheet && !sheet.scheduled && (
          <p className="flex items-start gap-2 rounded-lg bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
            {sheet.className} has no session on {longWeekday(date)}s. You can
            still record attendance, for example for a make-up class.
          </p>
        )}

        <section
          aria-label="Summary"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <Stat label="Present" value={summary?.present} tone="text-ok" />
          <Stat label="Absent" value={summary?.absent} tone="text-danger" />
          <Stat label="Not marked" value={summary?.unmarked} />
          <Stat label="Students" value={summary?.total} />
        </section>

        <Card>
          <CardHeader
            title="Scan QR or enter student ID"
            hint="Works with a handheld scanner or by typing the ID, e.g. TCM-00124."
          />
          <form onSubmit={onScan} className="flex gap-2 p-4">
            <label className="relative flex-1">
              <span className="sr-only">Student ID</span>
              <ScanLine
                size={16}
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                ref={scanRef}
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                placeholder="Scan or type student ID"
                autoComplete="off"
                autoCapitalize="characters"
                className={`${inputClass} pl-9`}
              />
            </label>
            <Button
              type="submit"
              variant="primary"
              disabled={!sameSheet || mark.isPending}
            >
              Mark present
            </Button>
          </form>
          <div role="status" aria-live="polite" className="px-4 pb-4">
            {feedback && (
              <p
                className={cn(
                  "rounded-lg px-3 py-2 text-[13px] font-semibold",
                  scanTone,
                )}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </Card>

        {(mark.isError || markAll.isError) && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
          >
            Could not save attendance. Check your connection and try again.
          </p>
        )}

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-3">
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Search students</span>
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
                placeholder="Search name or ID"
                className={`${inputClass} pl-9`}
              />
            </label>
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <label htmlFor="at-size">Show</label>
              <Dropdown
                id="at-size"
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
          </div>

          {!classId || query.isPending ? (
            <div
              aria-busy="true"
              className="m-4 h-32 animate-pulse rounded-lg bg-hover"
            />
          ) : query.isError ? (
            <div role="alert" className="p-8 text-center">
              <p className="font-semibold">Could not load this session.</p>
              <Button className="mt-3" onClick={() => query.refetch()}>
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="p-8 text-center text-[13px] text-muted">
              No active students in this class yet.
            </p>
          ) : visible.length === 0 ? (
            <p className="p-8 text-center text-[13px] text-muted">
              No students match your search.
            </p>
          ) : (
            <ul className={query.isPlaceholderData ? "opacity-60" : undefined}>
              {visible.map((row) => (
                <li
                  key={row.studentId}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2.5 last:border-b-0"
                >
                  <div className="min-w-0 flex-1 basis-44">
                    <div className="break-words text-[13px] font-semibold">
                      {row.name}
                    </div>
                    <div className="text-xs text-muted">
                      {row.studentId}
                      {row.markedAt &&
                        ` · ${timeOf(row.markedAt)} · ${row.method === "qr" ? "QR" : "Manual"}`}
                    </div>
                  </div>
                  <StatusLabel row={row} />
                  <MarkToggle
                    row={row}
                    disabled={
                      !sameSheet ||
                      (mark.isPending &&
                        mark.variables?.studentId === row.studentId)
                    }
                    onMark={(s) => send(row.studentId, s, "manual")}
                  />
                </li>
              ))}
            </ul>
          )}

          {filtered.length > 0 && (
            <Pagination
              page={page}
              pageSize={size}
              total={filtered.length}
              noun="students"
              onPage={setPage}
            />
          )}
        </Card>
      </div>
    </>
  );
}
