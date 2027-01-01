"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CircleCheck, Circle, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { QrCode } from "@/components/ui/QrCode";
import { AccessPill } from "@/features/students/pills";
import { getClass } from "@/lib/api/classes";
import { getMyAttendance, getMyFees } from "@/lib/api/me";
import { getMyMaterials } from "@/lib/api/my-materials";
import { getMyQuizzes } from "@/lib/api/my-quizzes";
import {
  CURRENT_MONTH,
  TODAY_ISO,
  addDays,
  longWeekday,
  weekdayOf,
} from "@/lib/dates";
import {
  formatDate,
  formatMonth,
  formatRs,
  formatShortDate,
  formatTimeRange,
} from "@/lib/format";
import type { Weekday } from "@/types";
import type { MyProfile } from "@/types/student";
import { materialMeta } from "./StudentMaterials";
import { useMe } from "./useMe";

function nextSession(days: Weekday[]) {
  for (let i = 0; i < 7; i++) {
    const d = addDays(TODAY_ISO, i);
    if (days.includes(weekdayOf(d)))
      return i === 0 ? "Today" : `${longWeekday(d)}, ${formatShortDate(d)}`;
  }
  return null;
}

/** Materials the student ticked as done. Kept in this browser until the backend stores it (FR-S4). */
function useDone(id: string) {
  const key = `cm.done.${id}`;
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {}
  }, [key]);
  const toggle = (m: string) => {
    const next = done.includes(m) ? done.filter((x) => x !== m) : [...done, m];
    setDone(next);
    localStorage.setItem(key, JSON.stringify(next));
  };
  return [done, toggle] as const;
}

/**
 * Contextual message for a failed access gate (SRS FR-A2, FR-S2): says what happened and what to do,
 * and never shows an amount (students cannot see fees, FR-S8).
 */
function AccessBanner({ me }: { me: MyProfile }) {
  if (me.enrollment === "suspended")
    return (
      <Banner
        icon={<Lock size={18} aria-hidden />}
        tone="danger"
        title="Your account is suspended"
        text="Your teacher has paused your access to class materials. Please speak to your teacher."
      />
    );
  if (me.access === "locked")
    return (
      <Banner
        icon={<Lock size={18} aria-hidden />}
        tone="danger"
        title="Access locked: fee overdue"
        text="Ask your guardian to pay the class fee or send the bank slip to your teacher. Your access comes back as soon as the payment is approved."
      />
    );
  if (me.access === "grace")
    return (
      <Banner
        icon={<AlertTriangle size={18} aria-hidden />}
        tone="warn"
        title={`Fee overdue: ${me.graceLeft} ${me.graceLeft === 1 ? "day" : "days"} of access left`}
        text="Ask your guardian to pay soon so your access is not locked."
      />
    );
  return null;
}

function Banner({
  icon,
  tone,
  title,
  text,
}: {
  icon: React.ReactNode;
  tone: "warn" | "danger";
  title: string;
  text: string;
}) {
  return (
    <div
      role="status"
      className={
        tone === "danger"
          ? "flex gap-3 rounded-xl bg-danger-soft px-4 py-3 text-danger"
          : "flex gap-3 rounded-xl bg-warn-soft px-4 py-3 text-warn"
      }
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>
        <div className="text-[13.5px] font-bold">{title}</div>
        <p className="text-[13px]">{text}</p>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <Card className="p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-2 text-2xl font-bold">{value}</div>
      <div className="mt-1 text-xs text-muted">{note}</div>
    </Card>
  );
}

function Dashboard({ me }: { me: MyProfile }) {
  const attendance = useQuery({
    queryKey: ["me", me.id, "attendance"],
    queryFn: () => getMyAttendance(me.id),
  });
  const fees = useQuery({
    queryKey: ["me", me.id, "fees"],
    queryFn: () => getMyFees(me.id),
  });
  const cls = useQuery({
    queryKey: ["class", me.classId],
    queryFn: () => getClass(me.classId),
  });
  const materials = useQuery({
    queryKey: ["me", me.id, "materials"],
    queryFn: () => getMyMaterials(me.id),
    retry: false,
    staleTime: 0,
  });
  const [done, toggle] = useDone(me.id);
  const quizzes = useQuery({
    queryKey: ["me", me.id, "quizzes"],
    queryFn: () => getMyQuizzes(me.id),
    retry: false,
    staleTime: 0,
  });
  const due = (quizzes.data?.items ?? []).filter(
    (q) => q.state === "available" && q.used < q.attempts,
  );

  const sessions = (attendance.data?.items ?? []).filter((s) =>
    s.date.startsWith(CURRENT_MONTH),
  );
  const present = sessions.filter((s) => s.status === "present").length;
  const fee = fees.data?.items.find((f) => f.month === CURRENT_MONTH);
  const c = cls.data;
  const schedule = c
    ? `${c.days.join(" & ")}, ${formatTimeRange(c.startTime, c.endTime)}`
    : "";
  const next = c ? nextSession(c.days) : null;
  const items = materials.isError ? [] : (materials.data?.items ?? []);
  const completed = items.filter((m) => done.includes(m.id)).length;
  const percent = items.length
    ? Math.round((completed / items.length) * 100)
    : 0;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">
            Welcome back, {me.name.split(" ")[0]}
          </h2>
          <p className="text-[13px] text-muted">
            {longWeekday(TODAY_ISO)}, {formatDate(TODAY_ISO)} · {me.className}
            {schedule && ` (${schedule})`}
          </p>
          <p className="text-xs text-muted">{me.id}</p>
        </div>
        <AccessPill s={me} />
      </div>

      <AccessBanner me={me} />

      <section aria-label="Summary" className="grid gap-3 sm:grid-cols-3">
        <Stat
          label={`My attendance · ${formatMonth(CURRENT_MONTH)}`}
          value={
            sessions.length
              ? `${Math.round((present / sessions.length) * 100)}%`
              : "–"
          }
          note={`${present} of ${sessions.length} sessions attended`}
        />
        <Stat
          label="Latest quiz mark"
          value="–"
          note="No results released yet"
        />
        <Stat
          label={`${formatMonth(CURRENT_MONTH)} fee`}
          value={fee ? formatRs(fee.amount) : "–"}
          note={
            fee
              ? fee.status === "paid"
                ? "Paid"
                : fee.status === "overdue"
                  ? `Overdue · ${fee.days} days`
                  : `Due in ${fee.days} days`
              : "No record"
          }
        />
      </section>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[13px] font-semibold">
              {me.className} · Course progress
            </div>
            <div className="text-xs text-muted">
              {[schedule, c?.room, next && `Next class: ${next}`]
                .filter(Boolean)
                .join(" · ")}
            </div>
          </div>
          <span className="text-[13px] font-semibold text-brand-dark">
            {completed} of {items.length} completed ({percent}%)
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Course progress"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-3 h-1.5 rounded-full bg-hover"
        >
          <div
            className="h-full rounded-full bg-brand"
            style={{ width: `${percent}%` }}
          />
        </div>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader
            title="Recent materials"
            action={
              <Link
                href="/student/materials"
                className={buttonClass("soft", "sm")}
              >
                View all
              </Link>
            }
          />
          {items.length === 0 ? (
            <p className="p-6 text-center text-[13px] text-muted">
              {materials.isPending
                ? "Loading…"
                : materials.isError
                  ? "Materials are not available right now."
                  : "Nothing has been published yet."}
            </p>
          ) : (
            <ul>
              {items.slice(0, 3).map((m) => {
                const on = done.includes(m.id);
                return (
                  <li
                    key={m.id}
                    className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`Mark ${m.title} as done`}
                      onClick={() => toggle(m.id)}
                      className={`flex size-8 shrink-0 items-center justify-center ${on ? "text-ok" : "text-muted"}`}
                    >
                      {on ? (
                        <CircleCheck size={18} aria-hidden />
                      ) : (
                        <Circle size={18} aria-hidden />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="break-words text-[13px] font-semibold">
                        {m.title}
                      </div>
                      <div
                        className={`text-xs ${on ? "text-ok" : "text-muted"}`}
                      >
                        {on ? "Completed · " : ""}
                        {materialMeta(m)}
                      </div>
                    </div>
                    <Link
                      href="/student/materials"
                      className={buttonClass("secondary", "sm")}
                    >
                      Open
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Quizzes" />
          {due.length === 0 && (
            <p className="p-6 text-center text-[13px] text-muted">
              No quizzes are open now.
            </p>
          )}
          {due.slice(0, 3).map((q) => (
            <div
              key={q.id}
              className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <div className="break-words text-[13px] font-semibold">
                  {q.title}
                </div>
                <div className="text-xs text-muted">
                  {q.questionCount} questions · Due{" "}
                  {formatDate(q.closesAt.slice(0, 10))}
                </div>
              </div>
              <Link
                href="/student/quizzes"
                className={buttonClass("primary", "sm")}
              >
                Start
              </Link>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}

/** Student home (SRS FR-S2): access status, progress, recent materials and the QR card. */
export function StudentHome() {
  const me = useMe();

  if (me.isPending)
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-line bg-surface"
      />
    );
  if (me.isError)
    return (
      <Card className="p-8 text-center" role="alert">
        <p className="font-semibold">Could not load your details.</p>
        <p className="mt-1 text-[13px] text-muted">
          Check your connection and try again. If this keeps happening, sign out
          and sign in again.
        </p>
        <Button className="mt-3" onClick={() => me.refetch()}>
          Retry
        </Button>
      </Card>
    );

  const s = me.data;
  return (
    <div className="space-y-4">
      <Dashboard me={s} />

      <Card>
        <CardHeader
          title="My QR card"
          hint="Shown at the door to mark you present."
        />
        <div className="flex flex-col items-center gap-4 p-4 text-center sm:flex-row sm:text-left">
          <div className="rounded-lg border border-line bg-white p-1">
            <QrCode value={s.id} size={112} title={`QR code for ${s.id}`} />
          </div>
          <div className="min-w-0 sm:flex-1">
            <div className="font-mono text-sm font-bold tracking-wider">
              {s.id}
            </div>
            <p className="mt-1 text-[13px] text-muted">
              Open the full card to print it or save it to your phone.
            </p>
            <Link
              href="/student/qr"
              className={buttonClass("secondary", "md", "mt-3")}
            >
              Open QR card
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
