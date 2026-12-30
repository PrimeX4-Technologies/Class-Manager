import { formatDate, formatMonth, formatRs } from "@/lib/format";
import type { Student } from "@/types";
import type { MessageLogItem } from "@/types/messages";
import type { MyFee, MySession } from "@/types/student";

export interface StudentExport {
  student: Student;
  consentAt?: string | null;
  fees: MyFee[] | null;
  attendance: MySession[] | null;
  messages: MessageLogItem[];
}

// Names and messages are typed by people, so escape them before writing HTML.
const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const table = (title: string, head: string[], rows: unknown[][]) =>
  `<h2>${title}</h2>` +
  (rows.length
    ? `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
      rows
        .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
        .join("") +
      "</tbody></table>"
    : "<p>No records.</p>");

const CSS = `@page{size:A4;margin:14mm}body{font:12px/1.4 Arial,sans-serif;color:#000;background:#fff;margin:0}
h1{font-size:18px;margin:0}h2{font-size:13px;margin:16px 0 6px}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}
tr{break-inside:avoid}`;

/** Writes the record into an already open window and opens the print dialog ("Save as PDF"). */
export function printStudent(w: Window, data: StudentExport) {
  const s = data.student;
  const date = (iso?: string | null) =>
    iso ? formatDate(iso.slice(0, 10)) : "-";
  const details = [
    ["Student ID", s.id],
    ["Class", s.className],
    ["Monthly fee", formatRs(s.monthlyFee)],
    ["Guardian", s.guardianName],
    ["Guardian phone", s.guardianPhone],
    ["Enrolment", s.enrollment],
    ["Fee status", s.feeStatus.replace("_", " ")],
    ["Access", s.access],
    ["Data consent", date(data.consentAt)],
  ];
  w.document.open();
  w.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${esc(s.id)} - ${esc(s.name)}</title><style>${CSS}</style></head><body>` +
      `<h1>${esc(s.name)}</h1>` +
      table("Details", ["Field", "Value"], details) +
      table(
        "Fees",
        ["Month", "Amount", "Status", "Paid on", "Receipt"],
        (data.fees ?? []).map((f) => [
          formatMonth(f.month),
          formatRs(f.amount),
          f.status,
          date(f.paidOn),
          f.receiptNo ?? "-",
        ]),
      ) +
      table(
        "Attendance",
        ["Date", "Class", "Status"],
        (data.attendance ?? []).map((a) => [
          date(a.date),
          a.className,
          a.status,
        ]),
      ) +
      table(
        "Messages",
        ["Date", "Status", "Message"],
        data.messages.map((m) => [
          date(m.sentAt ?? m.createdAt),
          m.status,
          m.body,
        ]),
      ) +
      "</body></html>",
  );
  w.document.close();
  w.focus();
  w.print();
}
