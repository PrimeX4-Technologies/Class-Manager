"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { listMessages, sendMessages } from "@/lib/api/messages";
import { cn } from "@/lib/cn";
import { CHANNEL_LABEL, MessageStatusPill, dateTime } from "./pills";

const SIZE = 10;

/** Alerts that are queued or failed and still need sending (dashboard "Unsent alerts"). */
export function MessageQueue() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<{ tone: "ok" | "warn" | "danger"; text: string } | null>(null);

  const query = useQuery({
    queryKey: ["messages", "queue", { page }],
    queryFn: () =>
      listMessages({ q: "", template: "", status: "unsent", channel: "", page, pageSize: SIZE }),
    placeholderData: keepPreviousData,
  });
  const send = useMutation({
    mutationFn: sendMessages,
    onSuccess: ({ sent, skipped }) => {
      qc.invalidateQueries({ queryKey: ["messages"] });
      const parts = [`${sent} message${sent === 1 ? "" : "s"} sent.`];
      if (skipped > 0)
        parts.push(
          `${skipped} skipped because the template is turned off (see Templates).`,
        );
      setNotice({ tone: skipped > 0 ? "warn" : "ok", text: parts.join(" ") });
    },
    onError: () =>
      setNotice({
        tone: "danger",
        text: "Could not send. Check your connection and try again.",
      }),
  });

  const total = query.data?.total ?? 0;
  const items = query.data?.items ?? [];
  const pages = Math.max(1, Math.ceil(total / SIZE));
  useEffect(() => {
    if (page > pages) setPage(pages); // the last page emptied after sending
  }, [page, pages]);

  const tone = {
    ok: "bg-ok-soft text-ok",
    warn: "bg-warn-soft text-warn",
    danger: "bg-danger-soft text-danger",
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
        <p className="text-[13px] text-muted">
          Queued alerts and messages that failed to send.
        </p>
        <Button
          variant="primary"
          disabled={total === 0 || send.isPending}
          onClick={() => {
            setNotice(null);
            send.mutate({ all: true });
          }}
        >
          <Send size={15} aria-hidden />{" "}
          {send.isPending && "all" in (send.variables ?? {})
            ? "Sending…"
            : `Send all${total ? ` (${total})` : ""}`}
        </Button>
      </div>

      <div role="status" aria-live="polite">
        {notice && (
          <p className={cn("m-3 rounded-lg px-3.5 py-2.5 text-[13px] font-semibold", tone[notice.tone])}>
            {notice.text}
          </p>
        )}
      </div>

      {query.isPending ? (
        <div aria-busy="true" className="m-4 h-32 animate-pulse rounded-lg bg-hover" />
      ) : query.isError ? (
        <div role="alert" className="p-8 text-center">
          <p className="font-semibold">Could not load the queue.</p>
          <Button className="mt-3" onClick={() => query.refetch()}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 text-center">
          <p className="font-semibold">Nothing waiting to be sent.</p>
          <p className="mt-1 text-[13px] text-muted">
            Queued alerts and failed messages appear here.
          </p>
        </div>
      ) : (
        <ul className={query.isPlaceholderData ? "opacity-60" : undefined}>
          {items.map((m) => {
            const busy =
              send.isPending &&
              "ids" in (send.variables ?? {}) &&
              (send.variables as { ids: string[] }).ids.includes(m.id);
            return (
              <li
                key={m.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 last:border-b-0"
              >
                <div className="min-w-0 flex-1 basis-60">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[13px] font-semibold">{m.templateName}</span>
                    <MessageStatusPill status={m.status} />
                  </div>
                  <div className="text-xs text-muted">
                    {m.studentName} ({m.studentId}) · {m.className} · {m.guardianName}{" "}
                    {m.guardianPhone} · {CHANNEL_LABEL[m.channel]}
                  </div>
                  <div className="mt-1 line-clamp-2 text-xs text-muted">{m.body}</div>
                  {m.failReason && (
                    <div className="mt-1 text-xs text-danger">{m.failReason}</div>
                  )}
                  <div className="text-xs text-muted">{dateTime(m.createdAt)}</div>
                </div>
                <Button
                  size="sm"
                  aria-label={`${m.status === "failed" ? "Retry" : "Send"} message to ${m.guardianName} about ${m.studentName}`}
                  disabled={send.isPending}
                  onClick={() => {
                    setNotice(null);
                    send.mutate({ ids: [m.id] });
                  }}
                >
                  {busy ? "Sending…" : m.status === "failed" ? "Retry" : "Send"}
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {total > 0 && (
        <Pagination
          page={page}
          pageSize={SIZE}
          total={total}
          noun="unsent messages"
          onPage={setPage}
        />
      )}
    </>
  );
}