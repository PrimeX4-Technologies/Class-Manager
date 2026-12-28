"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Lock } from "lucide-react";
import Link from "next/link";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DetailList } from "@/components/ui/DetailList";
import { QrCode } from "@/components/ui/QrCode";
import { AccessPill } from "@/features/students/pills";
import { getClass } from "@/lib/api/classes";
import { TODAY_ISO, addDays, longWeekday, weekdayOf } from "@/lib/dates";
import { formatShortDate, formatTimeRange } from "@/lib/format";
import type { Weekday } from "@/types";
import type { MyProfile } from "@/types/student";
import { useMe } from "./useMe";

function nextSession(days: Weekday[]) {
  for (let i = 0; i < 7; i++) {
    const d = addDays(TODAY_ISO, i);
    if (days.includes(weekdayOf(d)))
      return i === 0 ? "Today" : `${longWeekday(d)}, ${formatShortDate(d)}`;
  }
  return null;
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

function MyClass({ me }: { me: MyProfile }) {
  const cls = useQuery({
    queryKey: ["class", me.classId],
    queryFn: () => getClass(me.classId),
  });
  const blocked = me.enrollment === "suspended" || me.access === "locked";
  const c = cls.data;
  const next = c ? nextSession(c.days) : null;

  return (
    <Card>
      <CardHeader title="My class" action={<AccessPill s={me} />} />
      {cls.isPending ? (
        <div
          aria-busy="true"
          className="m-4 h-24 animate-pulse rounded-lg bg-hover"
        />
      ) : cls.isError ? (
        <div role="alert" className="p-6 text-center">
          <p className="font-semibold">Could not load your class.</p>
          <Button className="mt-3" onClick={() => cls.refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <DetailList
            rows={[
              ["Class", me.className],
              [
                "Schedule",
                `${c!.days.join(", ")} · ${formatTimeRange(c!.startTime, c!.endTime)}`,
              ],
              ["Room", c!.room || "Not set"],
              ...(next ? ([["Next class", next]] as [string, string][]) : []),
            ]}
          />
          <p className="border-t border-line px-4 py-3 text-[13px] text-muted">
            {blocked
              ? "Materials, quizzes and marks are locked until your access is restored."
              : "Materials, quizzes and marks will appear here when your teacher publishes them."}
          </p>
        </>
      )}
    </Card>
  );
}

/** Student home (SRS FR-S2): access status, the student's class and their QR card. */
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
      <div>
        <h2 className="text-xl font-bold">Hello, {s.name.split(" ")[0]}</h2>
        <p className="text-[13px] text-muted">{s.id}</p>
      </div>

      <AccessBanner me={s} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <MyClass me={s} />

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
    </div>
  );
}
