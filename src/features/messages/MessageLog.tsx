"use client";

import { toast } from "@/lib/toast";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Download, Search, X } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { listMessages } from "@/lib/api/messages";
import { cn } from "@/lib/cn";
import { TODAY_ISO } from "@/lib/dates";
import { formatRs } from "@/lib/format";
import { TEMPLATE_KEYS, TEMPLATE_NAME } from "@/lib/messages";
import type { MessageQuery } from "@/types/messages";
import { CHANNEL_LABEL, MessageStatusPill, dateTime } from "./pills";

const SIZES = [10, 25, 50];
const TEMPLATE_FILTER = [
  { value: "all", label: "All templates" },
  ...TEMPLATE_KEYS.map((k) => ({ value: k, label: TEMPLATE_NAME[k] })),
];
const STATUS_FILTER = [
  { value: "all", label: "All statuses" },
  { value: "sent", label: "Sent" },
  { value: "queued", label: "Queued" },
  { value: "failed", label: "Failed" },
];
const CHANNEL_FILTER = [
  { value: "all", label: "All channels" },
  { value: "sms", label: "SMS" },
  { value: "whatsapp", label: "WhatsApp" },
];

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

async function exportCsv(
  filters: Omit<MessageQuery, "page" | "pageSize">,
  withCost: boolean,
) {
  const data = await listMessages({ ...filters, page: 1, pageSize: 1000 });
  const head = [
    "Date",
    "Guardian",
    "Phone",
    "Student ID",
    "Student",
    "Class",
    "Template",
    "Channel",
    "Status",
    ...(withCost ? ["Cost (Rs.)"] : []),
    "Message",
  ];
  const rows = data.items.map((m) => [
    dateTime(m.sentAt ?? m.createdAt),
    m.guardianName,
    m.guardianPhone,
    m.studentId,
    m.studentName,
    m.className,
    m.templateName,
    CHANNEL_LABEL[m.channel],
    m.status,
    ...(withCost ? [m.cost] : []),
    m.body,
  ]);
  const csv = [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }), // BOM so Excel reads Sinhala/Tamil text
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `message-log-${TODAY_ISO}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function Skeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading messages">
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

/** Message log (FR-M5): template, recipient, channel, status, cost and the related student and class. */
export function MessageLog({ isTeacher }: { isTeacher: boolean }) {
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [template, setTemplate] = useState("all");
  const [status, setStatus] = useState("all");
  const [channel, setChannel] = useState("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(SIZES[0]);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  const filters = {
    q: dq,
    template: template === "all" ? "" : template,
    status: status === "all" ? "" : status,
    channel: channel === "all" ? "" : channel,
  };
  const query = useQuery({
    queryKey: ["messages", "log", { ...filters, page, size }],
    queryFn: () => listMessages({ ...filters, page, pageSize: size }),
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const items = data?.items ?? [];
  const hasFilters =
    q !== "" || template !== "all" || status !== "all" || channel !== "all";

  function reset() {
    setQ("");
    setTemplate("all");
    setStatus("all");
    setChannel("all");
    setPage(1);
  }
  async function onExport() {
    setExporting(true);
    setExportError(false);
    try {
      await exportCsv(filters, isTeacher);
      toast("Message log downloaded.");
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }

  const resetPage =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-3">
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Search messages</span>
          <Search
            size={15}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => resetPage(setQ)(e.target.value)}
            placeholder="Search student, guardian or phone"
            className={`${inputClass} pl-9`}
          />
        </label>
        <div className="flex items-center gap-2 text-[13px] text-muted">
          <label htmlFor="ml-size">Show</label>
          <Dropdown
            id="ml-size"
            className="w-[4.5rem]"
            value={String(size)}
            onChange={(v) => {
              setSize(+v);
              setPage(1);
            }}
            options={SIZES.map((n) => ({ value: String(n), label: String(n) }))}
          />
          <span>entries</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <Dropdown
            id="ml-template"
            aria-label="Filter by template"
            value={template}
            onChange={resetPage(setTemplate)}
            options={TEMPLATE_FILTER}
          />
          <Dropdown
            id="ml-status"
            aria-label="Filter by status"
            value={status}
            onChange={resetPage(setStatus)}
            options={STATUS_FILTER}
          />
          <Dropdown
            id="ml-channel"
            aria-label="Filter by channel"
            value={channel}
            onChange={resetPage(setChannel)}
            options={CHANNEL_FILTER}
          />
          <Button
            aria-label="Clear all filters"
            disabled={!hasFilters}
            onClick={reset}
          >
            <X size={14} aria-hidden /> Clear
          </Button>
          <Button disabled={exporting || !data?.total} onClick={onExport}>
            <Download size={14} aria-hidden />{" "}
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        </div>
      </div>

      {exportError && (
        <p
          role="alert"
          className="m-3 rounded-lg bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
        >
          Could not export the log. Please try again.
        </p>
      )}

      {query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <div role="alert" className="p-8 text-center">
          <p className="font-semibold">Could not load messages.</p>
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
            {hasFilters
              ? "No messages match these filters."
              : "No messages yet."}
          </p>
          <p className="mt-1 text-[13px] text-muted">
            {hasFilters
              ? "Try a different search or clear the filters."
              : "Absence and fee alerts appear here once they are sent."}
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
                    "Date",
                    "Guardian",
                    "Student",
                    "Message",
                    "Channel",
                    "Status",
                    ...(isTeacher ? ["Cost"] : []),
                  ].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody
                className={query.isPlaceholderData ? "opacity-60" : undefined}
              >
                {items.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-line align-top last:border-b-0 hover:bg-hover"
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                      {dateTime(m.sentAt ?? m.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                      {m.guardianName}
                      <div className="text-xs text-muted">
                        {m.guardianPhone}
                      </div>
                    </td>
                    <td className="min-w-40 px-4 py-2.5 text-[13px]">
                      <div className="font-semibold">{m.studentName}</div>
                      <div className="text-xs text-muted">
                        {m.studentId} · {m.className}
                      </div>
                    </td>
                    <td className="min-w-56 max-w-sm px-4 py-2.5 text-[13px]">
                      <div className="font-semibold">{m.templateName}</div>
                      <div className="line-clamp-2 text-xs text-muted">
                        {m.body}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                      {CHANNEL_LABEL[m.channel]}
                    </td>
                    <td className="px-4 py-2.5">
                      <MessageStatusPill status={m.status} />
                      {m.failReason && (
                        <div className="mt-1 text-xs text-danger">
                          {m.failReason}
                        </div>
                      )}
                    </td>
                    {isTeacher && (
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {m.status === "sent" ? formatRs(m.cost) : "–"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul
            className={cn("xl:hidden", query.isPlaceholderData && "opacity-60")}
          >
            {items.map((m) => (
              <li
                key={m.id}
                className="space-y-1.5 border-b border-line px-4 py-3 last:border-b-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="break-words text-[14px] font-semibold">
                      {m.studentName}
                    </div>
                    <div className="text-xs text-muted">
                      {m.studentId} · {m.className}
                    </div>
                  </div>
                  <MessageStatusPill status={m.status} />
                </div>
                <div className="text-[13px] font-semibold">
                  {m.templateName}
                </div>
                <div className="line-clamp-2 text-xs text-muted">{m.body}</div>
                <div className="text-xs text-muted">
                  {m.guardianName} · {m.guardianPhone} ·{" "}
                  {CHANNEL_LABEL[m.channel]}
                  {isTeacher && m.status === "sent" && ` · ${formatRs(m.cost)}`}
                </div>
                <div className="text-xs text-muted">
                  {dateTime(m.sentAt ?? m.createdAt)}
                </div>
                {m.failReason && (
                  <div className="text-xs text-danger">{m.failReason}</div>
                )}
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
          noun="messages"
          onPage={setPage}
        />
      )}
    </>
  );
}
