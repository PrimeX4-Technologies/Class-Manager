"use client";

import {
  AlertTriangle as AlertTriangleIcon,
  Banknote as BanknoteIcon,
  FileText as FileTextIcon,
  Wallet as WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { KpiLabel } from "@/components/ui/KpiLabel";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search, X } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { ActionMenu, type MenuItem } from "@/components/ui/ActionMenu";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { MonthPicker } from "@/components/ui/MonthPicker";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import { useClassOptions } from "@/features/classes/useClasses";
import { RecordPaymentModal } from "@/features/payments/RecordPaymentModal";
import { AccessPill } from "@/features/students/pills";
import { listFees } from "@/lib/api/fees";
import { CURRENT_MONTH, FEE_MONTHS } from "@/lib/dates";
import { formatDate, formatMonth, formatRs } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { FeeRecord } from "@/types";
import {
  ExtendGraceModal,
  ReceiptModal,
  ReviewSlipModal,
  UploadSlipModal,
} from "./FeeModals";
import { FeeStatusPill, SlipPill } from "./pills";

const SIZES = [10, 25, 50];
const MIN_MONTH = FEE_MONTHS[FEE_MONTHS.length - 1]; // FEE_MONTHS is newest first
const MAX_MONTH = FEE_MONTHS[0];
const STATUS_FILTER = [
  { value: "all", label: "All statuses" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "due", label: "Due" },
  { value: "overdue", label: "Overdue" },
  { value: "review", label: "Slip to review" },
];

type ModalState =
  | { type: "pay"; rec?: FeeRecord }
  | { type: "upload" | "review" | "grace" | "receipt"; rec: FeeRecord }
  | null;

function Kpi({
  label,
  icon,
  iconTone,
  value,
  tone,
}: {
  label: string;
  icon?: LucideIcon;
  iconTone?: "brand" | "ok" | "warn" | "danger";
  value: string | number | undefined;
  tone?: string;
}) {
  return (
    <Card className="p-3.5">
      <KpiLabel label={label} icon={icon} tone={iconTone} />
      <div className={cn("mt-1 text-2xl font-bold tracking-tight", tone)}>
        {value ?? "–"}
      </div>
    </Card>
  );
}

function Skeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading fees">
      {Array.from({ length: 6 }, (_, i) => (
        <li
          key={i}
          className="flex animate-pulse items-center gap-4 border-b border-line px-4 py-3.5 last:border-b-0"
        >
          <div className="h-8 flex-1 rounded bg-hover" />
          <div className="h-5 w-24 rounded bg-hover" />
        </li>
      ))}
    </ul>
  );
}

export function FeesView() {
  const { session } = useAuth();
  const isTeacher = session?.role === "teacher"; // assistants may upload slips but not approve or record payments (SRS §3)
  const classOptions = useClassOptions();

  const [month, setMonth] = useState(CURRENT_MONTH);
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [cls, setCls] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(SIZES[0]);
  const [modal, setModal] = useState<ModalState>(null);
  const close = () => setModal(null);

  const query = useQuery({
    queryKey: ["fees", { month, q: dq, cls, status, page, size }],
    queryFn: () =>
      listFees({
        month,
        q: dq,
        classId: cls === "all" ? "" : cls,
        status: status === "all" ? "" : status,
        page,
        pageSize: size,
      }),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const items = data?.items ?? [];
  const filtered = dq !== "" || cls !== "all" || status !== "all";
  const hasFilters = q !== "" || cls !== "all" || status !== "all"; // drives the "Clear" button
  const isCurrent = month === CURRENT_MONTH;

  function reset() {
    setQ("");
    setCls("all");
    setStatus("all");
    setPage(1);
  }

  /** One main button per row, plus a "more" menu. Which actions appear depends on the fee state and the user's role. */
  function actionsFor(rec: FeeRecord): {
    primary: {
      label: string;
      variant: "primary" | "secondary";
      run: () => void;
    } | null;
    menu: MenuItem[];
  } {
    const go =
      (type: "pay" | "upload" | "review" | "grace" | "receipt") => () =>
        setModal({ type, rec });
    if (rec.status === "paid")
      return {
        primary: { label: "Receipt", variant: "secondary", run: go("receipt") },
        menu: [],
      };

    const canUpload =
      rec.slip.status === "none" || rec.slip.status === "rejected";
    if (!isTeacher)
      return {
        primary: canUpload
          ? { label: "Upload slip", variant: "secondary", run: go("upload") }
          : null,
        menu: [],
      };

    const reviewing = rec.slip.status === "pending";
    const menu: MenuItem[] = [];
    if (reviewing) menu.push({ label: "Record payment", onSelect: go("pay") });
    if (canUpload) menu.push({ label: "Upload slip", onSelect: go("upload") });
    if (rec.status === "overdue")
      menu.push({ label: "Extend grace", onSelect: go("grace") });
    return {
      primary: reviewing
        ? { label: "Review slip", variant: "primary", run: go("review") }
        : { label: "Record payment", variant: "primary", run: go("pay") },
      menu,
    };
  }

  const actionCell = (rec: FeeRecord) => {
    if (!isCurrent && rec.status !== "paid") return null;
    const a = actionsFor(rec);
    return (
      <div className="flex items-center justify-end gap-2">
        {a.primary && (
          <Button size="sm" variant={a.primary.variant} onClick={a.primary.run}>
            {a.primary.label}
          </Button>
        )}
        <ActionMenu
          label={`More actions for ${rec.studentName}`}
          items={a.menu}
        />
      </div>
    );
  };

  const statusPills = (rec: FeeRecord) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <FeeStatusPill rec={rec} />
      {rec.status === "overdue" && <AccessPill s={rec} />}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">
            Monthly Dues — {formatMonth(month)}
          </h2>
          <p className="text-[13px] text-muted">
            Monthly dues, bank slips and receipts for {formatMonth(month)}.
          </p>
        </div>
        {isTeacher && (
          <Button variant="primary" onClick={() => setModal({ type: "pay" })}>
            <Plus size={15} aria-hidden /> Record payment
          </Button>
        )}
      </div>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Kpi
          label="Collected"
          icon={BanknoteIcon}
          iconTone="ok"
          value={data && formatRs(data.summary.collected)}
          tone="text-ok"
        />
        <Kpi
          label="Outstanding"
          icon={WalletIcon}
          iconTone="danger"
          value={data && formatRs(data.summary.outstanding)}
          tone="text-danger"
        />
        <Kpi
          label="Overdue students"
          icon={AlertTriangleIcon}
          iconTone="danger"
          value={data?.summary.overdueCount}
        />
        <Kpi
          label="Slips to review"
          icon={FileTextIcon}
          iconTone="warn"
          value={data?.summary.slipsToReview}
          tone="text-warn"
        />
      </section>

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
            <label htmlFor="fee-size">Show</label>
            <Dropdown
              id="fee-size"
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
          <div className="grid w-full grid-cols-1 gap-2 sm:ml-auto sm:flex sm:w-auto sm:flex-wrap">
            <MonthPicker
              id="fee-month"
              aria-label="Fee month"
              className="sm:w-44"
              value={month}
              min={MIN_MONTH}
              max={MAX_MONTH}
              onChange={(v) => {
                setMonth(v);
                setPage(1);
              }}
            />
            <Dropdown
              id="fee-class"
              aria-label="Filter by class"
              className="sm:w-44"
              value={cls}
              onChange={(v) => {
                setCls(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All classes" },
                ...classOptions,
              ]}
            />
            <div className="flex gap-2">
              <Dropdown
                id="fee-status"
                aria-label="Filter by status"
                className="min-w-0 flex-1 sm:w-40 sm:flex-none"
                value={status}
                onChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
                options={STATUS_FILTER}
              />
              <Button
                aria-label="Clear all filters"
                disabled={!hasFilters}
                onClick={reset}
              >
                <X size={14} aria-hidden /> Clear
              </Button>
            </div>
          </div>
        </div>

        {query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load fees.</p>
            <p className="mt-1 text-[13px] text-muted">
              Check your connection and try again.
            </p>
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-semibold">
              {filtered
                ? "No fees match these filters."
                : "No fees for this month."}
            </p>
            {filtered && (
              <Button className="mt-3" onClick={reset}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line bg-hover text-left text-xs font-semibold text-muted">
                    {[
                      "Student",
                      "Amount",
                      "Due date",
                      "Status",
                      "Slip",
                      "",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-2 font-semibold"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody
                  className={query.isPlaceholderData ? "opacity-60" : undefined}
                >
                  {items.map((rec) => (
                    <tr
                      key={rec.id}
                      className="border-b border-line last:border-b-0 hover:bg-hover"
                    >
                      <td className="min-w-44 px-4 py-2.5">
                        <div className="text-[13px] font-semibold">
                          {rec.studentName}
                        </div>
                        <div className="text-xs text-muted">
                          {rec.studentId} · {rec.className}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {formatRs(rec.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {formatDate(rec.dueDate)}
                      </td>
                      <td className="px-4 py-2.5">{statusPills(rec)}</td>
                      <td className="px-4 py-2.5">
                        {rec.status === "paid" ? (
                          <span className="text-xs text-muted">–</span>
                        ) : (
                          <SlipPill slip={rec.slip} />
                        )}
                      </td>
                      <td className="px-4 py-2.5">{actionCell(rec)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul
              className={cn(
                "xl:hidden",
                query.isPlaceholderData && "opacity-60",
              )}
            >
              {items.map((rec) => (
                <li
                  key={rec.id}
                  className="space-y-2 border-b border-line px-4 py-3 last:border-b-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="break-words text-[14px] font-semibold">
                        {rec.studentName}
                      </div>
                      <div className="text-xs text-muted">
                        {rec.studentId} · {rec.className}
                      </div>
                    </div>
                    <div className="text-right text-[13px] font-semibold">
                      {formatRs(rec.amount)}
                      <div className="text-xs font-normal text-muted">
                        Due {formatDate(rec.dueDate)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {statusPills(rec)}
                    {rec.status !== "paid" && <SlipPill slip={rec.slip} />}
                  </div>
                  {actionCell(rec)}
                </li>
              ))}
            </ul>
          </>
        )}

        {data && items.length > 0 && (
          <Pagination
            page={page}
            pageSize={size}
            total={data.total}
            noun="fees"
            onPage={setPage}
          />
        )}
      </Card>

      <RecordPaymentModal
        open={modal?.type === "pay"}
        record={modal?.type === "pay" ? modal.rec : undefined}
        onClose={close}
      />
      <UploadSlipModal
        rec={modal?.type === "upload" ? modal.rec : null}
        onClose={close}
      />
      <ReviewSlipModal
        rec={modal?.type === "review" ? modal.rec : null}
        onClose={close}
      />
      <ExtendGraceModal
        rec={modal?.type === "grace" ? modal.rec : null}
        onClose={close}
      />
      <ReceiptModal
        rec={modal?.type === "receipt" ? modal.rec : null}
        onClose={close}
      />
    </div>
  );
}
