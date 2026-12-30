"use client";

import {
  AlertTriangle as AlertTriangleIcon,
  Clock as ClockIcon,
  Lock as LockIcon,
  Wallet as WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { KpiLabel } from "@/components/ui/KpiLabel";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQueryClient,
} from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { ActionMenu, type MenuItem } from "@/components/ui/ActionMenu";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import { useClassOptions } from "@/features/classes/useClasses";
import {
  ExtendGraceModal,
  ReviewSlipModal,
  UploadSlipModal,
} from "@/features/fees/FeeModals";
import { SlipPill } from "@/features/fees/pills";
import { RecordPaymentModal } from "@/features/payments/RecordPaymentModal";
import { AccessPill } from "@/features/students/pills";
import { listFees } from "@/lib/api/fees";
import { remindStudent } from "@/lib/api/messages";
import { cn } from "@/lib/cn";
import { FEE_MONTHS } from "@/lib/dates";
import { formatMonth, formatRs } from "@/lib/format";
import type { FeeRecord } from "@/types";

const SIZES = [10, 25, 50];
const ACCESS_FILTER = [
  { value: "all", label: "All access" },
  { value: "grace", label: "In grace period" },
  { value: "locked", label: "Locked" },
];

type ModalState = {
  type: "pay" | "upload" | "review" | "grace";
  rec: FeeRecord;
} | null;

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
  value: string | number | undefined;
  note?: string;
  tone?: string;
}) {
  return (
    <Card className="p-3.5">
      <KpiLabel label={label} icon={icon} tone={iconTone} />
      <div className={cn("mt-1 text-2xl font-bold tracking-tight", tone)}>
        {value ?? "–"}
      </div>
      {note && <div className="text-xs text-muted">{note}</div>}
    </Card>
  );
}

function Skeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading overdue payments">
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

export function OverdueView() {
  const { session } = useAuth();
  // Assistants may upload slips but cannot approve, record payments, change grace or see revenue (SRS §3).
  const isTeacher = session?.role === "teacher";
  const classOptions = useClassOptions();

  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [cls, setCls] = useState("all");
  const [access, setAccess] = useState("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(SIZES[0]);
  const [modal, setModal] = useState<ModalState>(null);
  const close = () => setModal(null);

  const qc = useQueryClient();
  const remind = useMutation({
    meta: { success: false, error: false },
    mutationFn: (rec: FeeRecord) =>
      remindStudent({ studentId: rec.studentId, month: rec.month }),
    onSuccess: (m) => {
      qc.invalidateQueries({ queryKey: ["messages"] });
      toast(
        `Reminder sent to ${m.guardianName} (${m.guardianPhone}) about ${m.studentName}.`,
      );
    },
    onError: (e) =>
      toast(
        e.message.startsWith("template_disabled")
          ? "Fee reminders are turned off. Turn them on under Messages > Templates."
          : `Could not send the reminder (${e.message}). Please try again.`,
        "danger",
      ),
  });

  // A student can be overdue for more than one month, so every billable month is queried and merged.
  const results = useQueries({
    queries: FEE_MONTHS.map((month) => ({
      // Starts with "fees" so useRefreshFees() refreshes this screen after any money action.
      queryKey: ["fees", { view: "overdue", month, q: dq, cls }],
      queryFn: () =>
        listFees({
          month,
          q: dq,
          classId: cls === "all" ? "" : cls,
          status: "overdue",
          page: 1,
          pageSize: 50,
        }),
      placeholderData: keepPreviousData,
    })),
  });

  const pending = results.some((r) => r.isPending);
  const failed = results.some((r) => r.isError);
  const refetch = () => results.forEach((r) => r.refetch());
  const stale = results.some((r) => r.isPlaceholderData);

  const all = results
    .flatMap((r) => r.data?.items ?? [])
    .filter((r) => r.status === "overdue")
    .sort((a, b) => (b.days ?? 0) - (a.days ?? 0));
  const rows = access === "all" ? all : all.filter((r) => r.access === access);
  const visible = rows.slice((page - 1) * size, page * size);

  const students = new Set(all.map((r) => r.studentId)).size;
  const locked = new Set(
    all.filter((r) => r.access === "locked").map((r) => r.studentId),
  ).size;
  const inGrace = new Set(
    all.filter((r) => r.access === "grace").map((r) => r.studentId),
  ).size;
  const owed = all.reduce((sum, r) => sum + r.amount, 0);

  const hasFilters = q !== "" || cls !== "all" || access !== "all";
  function reset() {
    setQ("");
    setCls("all");
    setAccess("all");
    setPage(1);
  }

  /** One main button per row plus a "more" menu, depending on the slip state and the user's role. */
  function actionsFor(rec: FeeRecord): {
    primary: {
      label: string;
      variant: "primary" | "secondary";
      run: () => void;
    } | null;
    menu: MenuItem[];
  } {
    const go = (type: "pay" | "upload" | "review" | "grace") => () =>
      setModal({ type, rec });
    const remindItem: MenuItem = {
      label: "Send reminder",
      onSelect: () => {
        remind.mutate(rec);
      },
    };
    const canUpload =
      rec.slip.status === "none" || rec.slip.status === "rejected";
    if (!isTeacher)
      return {
        primary: canUpload
          ? { label: "Upload slip", variant: "secondary", run: go("upload") }
          : null,
        menu: [remindItem],
      };
    const reviewing = rec.slip.status === "pending";
    const menu: MenuItem[] = [];
    if (reviewing) menu.push({ label: "Record payment", onSelect: go("pay") });
    if (canUpload) menu.push({ label: "Upload slip", onSelect: go("upload") });
    menu.push({ label: "Extend grace", onSelect: go("grace") });
    menu.push(remindItem);
    return {
      primary: reviewing
        ? { label: "Review slip", variant: "primary", run: go("review") }
        : { label: "Record payment", variant: "primary", run: go("pay") },
      menu,
    };
  }

  const actionCell = (rec: FeeRecord) => {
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

  const overdueText = (rec: FeeRecord) => (
    <span className="font-semibold text-danger">{rec.days} days overdue</span>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">Overdue Payments</h2>
        <p className="text-[13px] text-muted">
          Students with unpaid fees past the due date. Access locks after each
          class&rsquo;s grace period.
        </p>
      </div>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Kpi
          label="Overdue students"
          icon={AlertTriangleIcon}
          iconTone="danger"
          value={pending ? undefined : students}
          tone="text-danger"
        />
        {isTeacher && (
          <Kpi
            label="Amount overdue"
            icon={WalletIcon}
            iconTone="danger"
            value={pending ? undefined : formatRs(owed)}
            tone="text-danger"
          />
        )}
        <Kpi
          label="In grace period"
          icon={ClockIcon}
          iconTone="warn"
          value={pending ? undefined : inGrace}
          tone="text-warn"
        />
        <Kpi
          label="Locked"
          icon={LockIcon}
          iconTone="danger"
          value={pending ? undefined : locked}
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
            <label htmlFor="od-size">Show</label>
            <Dropdown
              id="od-size"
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
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <Dropdown
              id="od-class"
              aria-label="Filter by class"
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
            <Dropdown
              id="od-access"
              aria-label="Filter by access"
              value={access}
              onChange={(v) => {
                setAccess(v);
                setPage(1);
              }}
              options={ACCESS_FILTER}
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

        {pending ? (
          <Skeleton />
        ) : failed ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load overdue payments.</p>
            <p className="mt-1 text-[13px] text-muted">
              Check your connection and try again.
            </p>
            <Button className="mt-3" onClick={refetch}>
              Retry
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-semibold">
              {hasFilters
                ? "No overdue payments match these filters."
                : "No overdue payments."}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {hasFilters
                ? "Try a different search or clear the filters."
                : "Every student is paid up or still within the due date."}
            </p>
            {hasFilters && (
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
                      "Month",
                      ...(isTeacher ? ["Amount"] : []),
                      "Overdue",
                      "Access",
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
                <tbody className={stale ? "opacity-60" : undefined}>
                  {visible.map((rec) => (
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
                        {formatMonth(rec.month)}
                      </td>
                      {isTeacher && (
                        <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                          {formatRs(rec.amount)}
                        </td>
                      )}
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {overdueText(rec)}
                      </td>
                      <td className="px-4 py-2.5">
                        <AccessPill s={rec} />
                      </td>
                      <td className="px-4 py-2.5">
                        <SlipPill slip={rec.slip} />
                      </td>
                      <td className="px-4 py-2.5">{actionCell(rec)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className={cn("xl:hidden", stale && "opacity-60")}>
              {visible.map((rec) => (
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
                      {isTeacher
                        ? formatRs(rec.amount)
                        : formatMonth(rec.month)}
                      <div className="text-xs font-normal text-muted">
                        {isTeacher ? formatMonth(rec.month) : null}
                      </div>
                    </div>
                  </div>
                  <div className="text-[13px]">{overdueText(rec)}</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AccessPill s={rec} />
                    <SlipPill slip={rec.slip} />
                  </div>
                  {actionCell(rec)}
                </li>
              ))}
            </ul>
          </>
        )}

        {!pending && !failed && rows.length > 0 && (
          <Pagination
            page={page}
            pageSize={size}
            total={rows.length}
            noun="overdue payments"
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
    </div>
  );
}
