import type { Student } from "@/types";
import { AccessPill, EnrollmentPill, FeePill } from "./pills";

/** Shared by the details modal and the full profile page. */
export function StudentDetailsList({ s }: { s: Student }) {
  const rows: [string, React.ReactNode][] = [
    ["Student ID", s.id],
    [
      "Class",
      `${s.className} · Rs. ${s.monthlyFee.toLocaleString("en-LK")} / month`,
    ],
    ["Guardian", s.guardianName],
    [
      "Guardian phone",
      `${s.guardianPhone}${s.phoneVerified ? " · verified" : ""}`,
    ],
    ["Enrolment", <EnrollmentPill key="e" status={s.enrollment} />],
    ["Fees", <FeePill key="f" s={s} />],
    ["Access", <AccessPill key="a" s={s} />],
  ];
  return (
    <dl className="divide-y divide-line">
      {rows.map(([k, v]) => (
        <div
          key={k}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5"
        >
          <dt className="text-[13px] text-muted">{k}</dt>
          <dd className="text-right text-[13px] font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
