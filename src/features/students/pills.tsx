import { StatusPill } from "@/components/ui/StatusPill";
import type { EnrollmentStatus, Student } from "@/types";

export function EnrollmentPill({ status }: { status: EnrollmentStatus }) {
  if (status === "active") return <StatusPill tone="ok">Active</StatusPill>;
  if (status === "pending")
    return <StatusPill tone="warn">Pending approval</StatusPill>;
  return <StatusPill tone="neutral">Suspended</StatusPill>;
}

export function FeePill({ s }: { s: Pick<Student, "feeStatus" | "feeDays"> }) {
  switch (s.feeStatus) {
    case "paid":
      return <StatusPill tone="ok">Paid · Dec</StatusPill>;
    case "due":
      return <StatusPill tone="warn">Due in {s.feeDays} days</StatusPill>;
    case "overdue":
      return <StatusPill tone="danger">Overdue · {s.feeDays} days</StatusPill>;
    default:
      return <StatusPill tone="neutral">Not billed</StatusPill>;
  }
}

/** Result of the access gate: the key v1.0 to v2.0 concept (SRS FR-C9, FR-A1). */
export function AccessPill({
  s,
}: {
  s: Pick<Student, "access" | "graceLeft">;
}) {
  switch (s.access) {
    case "open":
      return <StatusPill tone="ok">Open</StatusPill>;
    case "grace":
      return <StatusPill tone="warn">Grace · {s.graceLeft}d left</StatusPill>;
    case "locked":
      return <StatusPill tone="danger">Locked</StatusPill>;
    default:
      return <StatusPill tone="neutral">No access</StatusPill>;
  }
}
