"use client";

import {
  AlertCircle as AlertCircleIcon,
  ClipboardCheck as ClipboardCheckIcon,
  UserCheck as UserCheckIcon,
  Users as UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { KpiLabel } from "@/components/ui/KpiLabel";
import { Plus, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { RecordPaymentModal } from "@/features/payments/RecordPaymentModal";
import { AddStudentModal } from "@/features/students/AddStudentModal";
import { cn } from "@/lib/cn";
import { TODAY_ISO } from "@/lib/dates";
import {
  ALERTS,
  ATTENTION_TOTAL,
  KPIS,
  LOCKED_TODAY,
  OVERDUE,
  PENDING,
  SESSIONS,
  SESSION_TONE,
  TODAY,
} from "@/lib/mock/dashboard";

function Kpi({
  label,
  icon,
  iconTone,
  value,
  note,
  tone,
}: {
  label: string;
  icon?: LucideIcon;
  iconTone?: "brand" | "ok" | "warn" | "danger";
  value: string;
  note: string;
  tone?: "danger" | "ok" | "warn";
}) {
  return (
    <Card className="p-3.5">
      <KpiLabel label={label} icon={icon} tone={iconTone} />
      <div className="mt-1 text-2xl font-bold tracking-tight">{value}</div>
      <div
        className={cn(
          "text-xs text-muted",
          tone === "danger" && "text-danger",
          tone === "ok" && "text-ok",
          tone === "warn" && "text-warn",
        )}
      >
        {note}
      </div>
    </Card>
  );
}

function GroupTitle({
  children,
  count,
}: {
  children: React.ReactNode;
  count: number;
}) {
  return (
    <div className="flex items-center justify-between bg-hover px-4 py-1.5 text-xs font-semibold text-muted">
      {children}
      <span className="rounded-full bg-neutral-soft px-2 py-0.5 text-neutral">
        {count}
      </span>
    </div>
  );
}

function Item({
  title,
  detail,
  detailClass,
  children,
}: {
  title: string;
  detail: React.ReactNode;
  detailClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5 last:border-b-0">
      <div className="min-w-0 flex-1 basis-40">
        <div className="break-words text-[13px] font-semibold">{title}</div>
        <div className={cn("text-xs text-muted", detailClass)}>{detail}</div>
      </div>
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </div>
  );
}

export function DashboardView() {
  const { session } = useAuth();
  const [modal, setModal] = useState<"student" | "payment" | null>(null);
  // Assistants cannot approve students or view revenue (SRS §3).
  const isTeacher = session?.role === "teacher";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Dashboard</h2>
          <p className="text-[13px] text-muted">
            {TODAY} · {SESSIONS.length} classes scheduled today
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setModal("student")}>
            <UserPlus size={15} aria-hidden /> Add student
          </Button>
          {isTeacher && (
            <Button variant="primary" onClick={() => setModal("payment")}>
              <Plus size={15} aria-hidden /> Record payment
            </Button>
          )}
        </div>
      </div>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Kpi label="Active students" icon={UsersIcon} iconTone="brand" {...KPIS.activeStudents} />
        {isTeacher && (
          <Kpi label="Fees overdue" icon={AlertCircleIcon} iconTone="danger" {...KPIS.feesOverdue} tone="danger" />
        )}
        <Kpi label="Attendance today" icon={ClipboardCheckIcon} iconTone="ok" {...KPIS.attendance} tone="ok" />
        {isTeacher && (
          <Kpi label="Pending approvals" icon={UserCheckIcon} iconTone="warn" {...KPIS.pending} tone="warn" />
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_440px]">
        <Card className="self-start">
          <CardHeader
            title="Today’s classes"
            hint={`${TODAY} · ${SESSIONS.length} sessions`}
          />
          <ul>
            {SESSIONS.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-line px-4 py-2.5 last:border-b-0"
              >
                <div className="min-w-0 flex-1 basis-40">
                  <div className="text-[13px] font-semibold">{s.name}</div>
                  <div className="text-xs text-muted">
                    {s.time} · {s.room} · {s.students} students
                  </div>
                </div>
                <StatusPill tone={SESSION_TONE[s.status]}>
                  {s.status}
                </StatusPill>
                <Link
                  href={`/attendance?class=${s.classId}&date=${TODAY_ISO}`}
                  className={buttonClass(
                    s.status === "In progress" ? "primary" : "secondary",
                    "sm",
                  )}
                >
                  Mark attendance
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="self-start overflow-hidden">
          <CardHeader
            title="Needs attention"
            hint="Items requiring action"
            action={
              <StatusPill tone="warn">{ATTENTION_TOTAL} items</StatusPill>
            }
          />
          {isTeacher && (
            <>
              <GroupTitle count={3}>Pending approvals</GroupTitle>
              {PENDING.map((p) => (
                <Item key={p.id} title={p.name} detail={p.detail}>
                  <Button size="sm" variant="primary">
                    Approve
                  </Button>
                </Item>
              ))}
              <button className="w-full border-b border-line px-4 py-2 text-left text-xs font-semibold text-brand-dark hover:bg-hover">
                View all (3)
              </button>
            </>
          )}

          <GroupTitle count={14}>Overdue students</GroupTitle>
          {OVERDUE.map((o) => (
            <Item
              key={o.id}
              title={o.name}
              detail={
                <>
                  {isTeacher ? `${o.amount} · ` : ""}
                  {o.days} days overdue
                </>
              }
              detailClass="text-danger"
            >
              {o.access === "locked" ? (
                <StatusPill tone="danger">Locked</StatusPill>
              ) : (
                <StatusPill tone="warn">Grace · {o.graceLeft}d left</StatusPill>
              )}
              <Button size="sm">Remind</Button>
            </Item>
          ))}
          <div className="border-b border-line px-4 py-2 text-xs text-muted">
            {LOCKED_TODAY} students locked today
          </div>

          <GroupTitle count={4}>Unsent alerts</GroupTitle>
          {ALERTS.map((a) => (
            <Item key={a.id} title={a.title} detail={a.detail}>
              <Button size="sm">{a.action}</Button>
            </Item>
          ))}
        </Card>
      </div>

      <AddStudentModal
        open={modal === "student"}
        onClose={() => setModal(null)}
      />
      <RecordPaymentModal
        open={modal === "payment"}
        onClose={() => setModal(null)}
      />
    </div>
  );
}