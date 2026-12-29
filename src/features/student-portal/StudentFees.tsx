"use client";

import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import { MonthPicker } from "@/components/ui/MonthPicker";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { getMyFees } from "@/lib/api/me";
import { formatDate, formatMonth, formatRs } from "@/lib/format";
import type { MyFee } from "@/types/student";

/** Exactly one status at a time: Fee issued, then Slip in review, then Paid. */
function statusOf(f: MyFee) {
  if (f.status === "paid") return { label: "Paid", tone: "ok" } as const;
  if (f.slipStatus === "pending")
    return { label: "Slip in review", tone: "warn" } as const;
  return { label: "Fee issued", tone: "neutral" } as const;
}

function Status({ f }: { f: MyFee }) {
  const { label, tone } = statusOf(f);
  return <StatusPill tone={tone}>{label}</StatusPill>;
}

/** Due date, plus how late or how soon while the fee is unpaid. */
function Due({ f }: { f: MyFee }) {
  return (
    <>
      {formatDate(f.dueDate)}
      {f.status !== "paid" && (
        <div
          className={`text-xs ${f.status === "overdue" ? "font-semibold text-danger" : "text-muted"}`}
        >
          {f.status === "overdue"
            ? `Overdue by ${f.days} days`
            : `Due in ${f.days} days`}
        </div>
      )}
    </>
  );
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

export function StudentFees() {
  const { session } = useAuth();
  const id = session?.studentId;
  const [q, setQ] = useState("");
  // "" means no limit on that end of the range.
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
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

  const months = items.map((f) => f.month).sort();
  const min = months[0];
  const max = months[months.length - 1];
  const term = q.trim().toLowerCase();
  const shown = items
    .filter((f) => (!from || f.month >= from) && (!to || f.month <= to))
    .filter((f) =>
      [
        formatMonth(f.month),
        formatDate(f.dueDate),
        formatRs(f.amount),
        String(f.amount),
        statusOf(f).label,
        note(f),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    )
    .sort((x, y) => y.month.localeCompare(x.month));
  const filtered = q !== "" || from !== "" || to !== "";

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Search fees</span>
          <Search
            size={15}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search month, status or receipt"
            className={`${inputClass} pl-9`}
          />
        </label>
        <div className="flex w-full flex-wrap items-center gap-2 text-[13px] text-muted sm:ml-auto sm:w-auto">
          <label htmlFor="fee-from">From</label>
          <MonthPicker
            id="fee-from"
            aria-label="From month"
            className="!w-44"
            value={from || min}
            min={min}
            max={max}
            onChange={(m) => {
              setFrom(m);
              if (to && m > to) setTo(m);
            }}
          />
          <label htmlFor="fee-to">To</label>
          <MonthPicker
            id="fee-to"
            aria-label="To month"
            className="!w-44"
            value={to || max}
            min={min}
            max={max}
            onChange={(m) => {
              setTo(m);
              if (from && m < from) setFrom(m);
            }}
          />
          <Button
            disabled={!filtered}
            onClick={() => {
              setQ("");
              setFrom("");
              setTo("");
            }}
          >
            <X size={14} aria-hidden /> Clear
          </Button>
        </div>
      </div>

      {shown.length === 0 ? (
        <p role="status" className="p-8 text-center text-[13px] text-muted">
          No fees match your search or date range.
        </p>
      ) : (
        <>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-line bg-hover text-left text-xs text-muted">
                  {["Month", "Due date", "Amount", "Status", "Details"].map(
                    (h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-2 font-semibold"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {shown.map((f) => (
                  <tr
                    key={f.month}
                    className="border-b border-line align-top last:border-b-0 hover:bg-hover"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      {formatMonth(f.month)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Due f={f} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatRs(f.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <Status f={f} />
                    </td>
                    <td className="px-4 py-3 text-muted">{note(f)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones and narrow tablets: the same details, stacked. */}
          <ul className="lg:hidden">
            {shown.map((f) => (
              <li
                key={f.month}
                className="space-y-1.5 border-b border-line px-4 py-3 text-[13px] last:border-b-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold">{formatMonth(f.month)}</span>
                  <Status f={f} />
                </div>
                <div className="font-semibold">{formatRs(f.amount)}</div>
                <div>
                  <span className="text-muted">Due date: </span>
                  <Due f={f} />
                </div>
                <p className="text-muted">{note(f)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
