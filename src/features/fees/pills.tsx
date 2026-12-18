import { StatusPill } from "@/components/ui/StatusPill";
import { formatShortDate } from "@/lib/format";
import type { FeeRecord } from "@/types";

export function FeeStatusPill({
  rec,
}: {
  rec: Pick<FeeRecord, "status" | "days" | "paidOn">;
}) {
  if (rec.status === "paid")
    return (
      <StatusPill tone="ok">
        Paid{rec.paidOn ? ` · ${formatShortDate(rec.paidOn)}` : ""}
      </StatusPill>
    );
  if (rec.status === "due")
    return <StatusPill tone="warn">Due in {rec.days} days</StatusPill>;
  return <StatusPill tone="danger">Overdue · {rec.days} days</StatusPill>;
}

export function SlipPill({ slip }: { slip: FeeRecord["slip"] }) {
  switch (slip.status) {
    case "pending":
      return <StatusPill tone="warn">Slip to review</StatusPill>;
    case "approved":
      return <StatusPill tone="ok">Slip approved</StatusPill>;
    case "rejected":
      return <StatusPill tone="danger">Slip rejected</StatusPill>;
    default:
      return <StatusPill tone="neutral">No slip</StatusPill>;
  }
}
