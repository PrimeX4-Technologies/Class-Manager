"use client";

import { useMutation } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DetailList } from "@/components/ui/DetailList";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { AccessPill } from "@/features/students/pills";
import { METHOD_LABEL, reviewSlip, uploadSlip } from "@/lib/api/fees";
import { extendGrace } from "@/lib/api/students";
import { formatDate, formatMonth, formatRs } from "@/lib/format";
import type { FeeRecord } from "@/types";
import { useRefreshFees } from "./useRefreshFees";

interface Props {
  rec: FeeRecord | null;
  onClose: () => void;
}

const MAX_FILE = 5 * 1024 * 1024;
const msg = (e: Error) => `Could not save (${e.message}). Please try again.`;

/* ---------- Upload slip (teacher and assistant) ---------- */
function UploadFlow({ rec, onClose }: { rec: FeeRecord; onClose: () => void }) {
  const refresh = useRefreshFees();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: uploadSlip,
    onSuccess: () => {
      refresh();
      onClose();
    },
    onError: (e) => setError(msg(e)),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError("Choose the slip image or PDF.");
    if (!/^(image\/|application\/pdf)/.test(file.type))
      return setError("Only images or PDF files are allowed.");
    if (file.size > MAX_FILE)
      return setError("The file must be 5 MB or smaller.");
    setError("");
    save.mutate({
      studentId: rec.studentId,
      month: rec.month,
      fileName: file.name,
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ModalHeader
        title="Upload bank slip"
        description={`${rec.studentName} · ${formatMonth(rec.month)} · ${formatRs(rec.amount)}`}
        onClose={onClose}
      />
      <ModalBody>
        {rec.slip.status === "rejected" && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">
            Previous slip was rejected: {rec.slip.rejectReason}
          </p>
        )}
        <Field label="Slip (image or PDF, up to 5 MB)" htmlFor="slip-file">
          <input
            id="slip-file"
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setError("");
            }}
            className="block w-full text-[13px] text-muted file:mr-3 file:min-h-10 file:rounded-lg file:border file:border-line file:bg-surface file:px-3 file:text-[13px] file:font-semibold file:text-ink hover:file:bg-hover"
          />
        </Field>
        <p className="text-xs text-muted">
          Demo: only the file name is saved for now. File storage comes with the
          backend.
        </p>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Uploading…" : "Upload slip"}
        </Button>
      </ModalFooter>
    </form>
  );
}
export function UploadSlipModal({ rec, onClose }: Props) {
  return (
    <Modal open={!!rec} onClose={onClose} label="Upload bank slip">
      {rec && <UploadFlow rec={rec} onClose={onClose} />}
    </Modal>
  );
}

/* ---------- Review slip (teacher only) ---------- */
function ReviewFlow({ rec, onClose }: { rec: FeeRecord; onClose: () => void }) {
  const refresh = useRefreshFees();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const review = useMutation({
    mutationFn: reviewSlip,
    onSuccess: () => {
      refresh();
      onClose();
    },
    onError: (e) => setError(msg(e)),
  });
  const send = (decision: "approve" | "reject") =>
    review.mutate({
      studentId: rec.studentId,
      month: rec.month,
      decision,
      reason: reason.trim(),
    });

  return (
    <>
      <ModalHeader
        title="Review bank slip"
        description={`${rec.studentName} · ${rec.className}`}
        onClose={onClose}
      />
      <ModalBody>
        <div className="flex items-center gap-3 rounded-lg border border-dashed border-line bg-hover p-4 text-[13px] text-muted">
          <FileText size={22} aria-hidden className="shrink-0" />
          <div>
            <div className="font-semibold text-ink">{rec.slip.fileName}</div>
            Preview is available once file storage is connected.
          </div>
        </div>
        <div className="-mx-4 overflow-hidden border-y border-line">
          <DetailList
            rows={[
              ["Month", formatMonth(rec.month)],
              ["Amount due", formatRs(rec.amount)],
              [
                "Uploaded",
                rec.slip.uploadedAt
                  ? new Date(rec.slip.uploadedAt).toLocaleString("en-LK", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "UTC",
                    })
                  : "–",
              ],
            ]}
          />
        </div>
        {rejecting && (
          <Field
            label="Reason for rejecting"
            htmlFor="reject-reason"
            hint="The uploader will see this."
          >
            <Input
              id="reject-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError("");
              }}
              placeholder="e.g. Slip is unreadable"
              autoComplete="off"
            />
          </Field>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        {rejecting ? (
          <>
            <Button onClick={() => setRejecting(false)}>Back</Button>
            <Button
              variant="danger"
              disabled={review.isPending}
              onClick={() =>
                reason.trim() ? send("reject") : setError("Enter a reason.")
              }
            >
              Confirm reject
            </Button>
          </>
        ) : (
          <>
            <Button variant="danger" onClick={() => setRejecting(true)}>
              Reject
            </Button>
            <Button
              variant="primary"
              disabled={review.isPending}
              onClick={() => send("approve")}
            >
              {review.isPending ? "Approving…" : "Approve and record payment"}
            </Button>
          </>
        )}
      </ModalFooter>
    </>
  );
}
export function ReviewSlipModal({ rec, onClose }: Props) {
  return (
    <Modal open={!!rec} onClose={onClose} label="Review bank slip">
      {rec && <ReviewFlow rec={rec} onClose={onClose} />}
    </Modal>
  );
}

/* ---------- Extend grace (teacher only) ---------- */
const GRACE_OPTIONS = [3, 7, 14].map((n) => ({
  value: String(n),
  label: `${n} days`,
}));

function GraceFlow({ rec, onClose }: { rec: FeeRecord; onClose: () => void }) {
  const refresh = useRefreshFees();
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => extendGrace(rec.studentId, reason.trim(), Number(days)),
    onSuccess: () => {
      refresh();
      onClose();
    },
    onError: (e) => setError(msg(e)),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim())
      return setError("Enter a reason. It is kept in the record.");
    setError("");
    save.mutate();
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ModalHeader
        title="Extend grace period"
        description={`${rec.studentName} · overdue ${rec.days} days`}
        onClose={onClose}
      />
      <ModalBody>
        <div className="flex items-center justify-between rounded-lg bg-hover px-3 py-2 text-[13px]">
          <span className="text-muted">Current access</span>
          <AccessPill s={rec} />
        </div>
        <Field label="Extend by" htmlFor="grace-days">
          <Dropdown
            id="grace-days"
            value={days}
            onChange={setDays}
            options={GRACE_OPTIONS}
          />
        </Field>
        <Field label="Reason" htmlFor="grace-reason" hint="Required.">
          <Input
            id="grace-reason"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
            placeholder="e.g. Parent will pay on Friday"
            autoComplete="off"
          />
        </Field>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Extend grace"}
        </Button>
      </ModalFooter>
    </form>
  );
}
export function ExtendGraceModal({ rec, onClose }: Props) {
  return (
    <Modal open={!!rec} onClose={onClose} label="Extend grace period">
      {rec && <GraceFlow rec={rec} onClose={onClose} />}
    </Modal>
  );
}

/* ---------- Receipt ---------- */
const esc = (s: string) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );

function printReceipt(r: FeeRecord) {
  const w = window.open("", "_blank", "width=480,height=640");
  if (!w) return false;
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 0;color:#6b7280">${k}</td><td style="padding:6px 0;text-align:right;font-weight:600">${esc(v)}</td></tr>`;
  w.document
    .write(`<!doctype html><title>Receipt ${esc(r.receiptNo ?? "")}</title>
<body style="font-family:Arial,sans-serif;padding:28px;color:#111827">
<h2 style="margin:0">Glow Tuition</h2><p style="margin:4px 0 18px;color:#6b7280">Payment receipt</p>
<table style="width:100%;border-collapse:collapse;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb">
${row("Receipt no.", r.receiptNo ?? "")}${row("Date", r.paidOn ? formatDate(r.paidOn) : "")}${row("Student", `${r.studentName} (${r.studentId})`)}
${row("Class", r.className)}${row("Fee month", formatMonth(r.month))}${row("Method", r.method ? METHOD_LABEL[r.method] : "")}
${r.reference ? row("Reference", r.reference) : ""}${row("Amount paid", formatRs(r.amount))}</table>
<p style="margin-top:18px;color:#6b7280">Thank you.</p></body>`);
  w.document.close();
  w.focus();
  w.print();
  return true;
}

function ReceiptFlow({
  rec,
  onClose,
}: {
  rec: FeeRecord;
  onClose: () => void;
}) {
  const [blocked, setBlocked] = useState(false);
  return (
    <>
      <ModalHeader
        title="Payment receipt"
        description={rec.receiptNo ?? undefined}
        onClose={onClose}
      />
      <ModalBody>
        <div className="-mx-4 -my-2">
          <DetailList
            rows={[
              ["Student", `${rec.studentName} (${rec.studentId})`],
              ["Class", rec.className],
              ["Fee month", formatMonth(rec.month)],
              ["Paid on", rec.paidOn ? formatDate(rec.paidOn) : "–"],
              ["Method", rec.method ? METHOD_LABEL[rec.method] : "–"],
              ...(rec.reference
                ? ([["Reference", rec.reference]] as [string, string][])
                : []),
              ["Amount paid", formatRs(rec.amount)],
            ]}
          />
        </div>
        {blocked && (
          <p
            role="alert"
            className="rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn"
          >
            Your browser blocked the print window. Allow pop-ups for this site
            and try again.
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Close</Button>
        <Button
          variant="primary"
          onClick={() => setBlocked(!printReceipt(rec))}
        >
          Print receipt
        </Button>
      </ModalFooter>
    </>
  );
}
export function ReceiptModal({ rec, onClose }: Props) {
  return (
    <Modal open={!!rec} onClose={onClose} label="Payment receipt">
      {rec && <ReceiptFlow rec={rec} onClose={onClose} />}
    </Modal>
  );
}
