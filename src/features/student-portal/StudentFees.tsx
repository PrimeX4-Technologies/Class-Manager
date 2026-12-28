"use client";

import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { getMyFees } from "@/lib/api/me";
import { formatDate, formatMonth, formatRs } from "@/lib/format";
import type { MyFee } from "@/types/student";

const STEPS = ["Fee issued", "Slip in review", "Paid"];

/** Where the payment has reached: 0 waiting for payment, 1 slip in review, 2 paid. */
const stepOf = (f: MyFee) =>
  f.status === "paid" ? 2 : f.slipStatus === "pending" ? 1 : 0;

function Pill({ f }: { f: MyFee }) {
  if (f.status === "paid") return <StatusPill tone="ok">Paid</StatusPill>;
  if (f.status === "overdue")
    return <StatusPill tone="danger">Overdue · {f.days} days</StatusPill>;
  return <StatusPill tone="warn">Due in {f.days} days</StatusPill>;
}

function note(f: MyFee) {
  if (f.status === "paid")
    return `Paid on ${f.paidOn ? formatDate(f.paidOn) : "record"}${f.receiptNo ? ` · Receipt ${f.receiptNo}` : ""}`;
  if (f.slipStatus === "pending")
    return "Your bank slip was received. Waiting for the teacher to approve it.";
  if (f.slipStatus === "rejected")
    return `Your bank slip was rejected${f.rejectReason ? `: ${f.rejectReason}` : ""}. Please send a new one to your teacher.`;
  return "Waiting for payment. Pay the fee or send the bank slip to your teacher.";
}

/** Read-only progress of one month's payment. */
function Steps({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-3 gap-1.5">
      {STEPS.map((label, i) => {
        const done = i <= current;
        return (
          <li
            key={label}
            aria-current={i === current ? "step" : undefined}
            className={`border-t-4 pt-1.5 text-xs ${done ? "border-brand font-semibold text-brand-dark" : "border-line text-muted"}`}
          >
            {label}
          </li>
        );
      })}
    </ol>
  );
}

export function StudentFees() {
  const { session } = useAuth();
  const id = session?.studentId;
  const query = useQuery({
    queryKey: ["me", id, "fees"],
    queryFn: () => getMyFees(id!),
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
        <p className="font-semibold">Could not load your fees.</p>
        <Button className="mt-3" onClick={() => query.refetch()}>
          Retry
        </Button>
      </Card>
    );

  const items = query.data.items;
  if (items.length === 0)
    return (
      <Card className="p-8 text-center text-[13px] text-muted">
        No fee records to show.
      </Card>
    );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {items.map((f) => (
        <Card key={f.month}>
          <CardHeader
            title={formatMonth(f.month)}
            hint={`Due ${formatDate(f.dueDate)}`}
            action={<Pill f={f} />}
          />
          <div className="space-y-3 p-4">
            <div className="text-xl font-bold">{formatRs(f.amount)}</div>
            <Steps current={stepOf(f)} />
            <p className="text-[13px] text-muted">{note(f)}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
