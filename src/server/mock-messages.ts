import { CURRENT_MONTH, TODAY_ISO } from "@/lib/dates";
import { TEMPLATE_NAME, MAX_BODY, renderTemplate } from "@/lib/messages";
import type {
  MessageChannel,
  MessageList,
  MessageLogItem,
  MessageStatus,
  MessageTemplate,
  TemplateKey,
} from "@/types/messages";

// MOCK STORE. Replace with database tables (message_log, message_template) and the messaging gateway.

/** Cost per message in Rs. Real rates come from the gateway (SRS open question 6). */
export const RATES: Record<MessageChannel, number> = { sms: 4, whatsapp: 6 };

const CLASS_NAMES: Record<string, string> = {
  "grade-9-maths": "Grade 9 Maths",
  "grade-10-maths": "Grade 10 Maths",
  "grade-11-maths": "Grade 11 Maths",
  "grade-10-science": "Grade 10 Science",
};

interface Store {
  messages: MessageLogItem[];
  templates: MessageTemplate[];
  seq: number;
}
// Kept on globalThis so hot reloads in dev do not reset the data.
const g = globalThis as unknown as { __cmMessages?: Store };
const store = (): Store => (g.__cmMessages ??= seed());

const now = () => `${TODAY_ISO}T${new Date().toISOString().slice(11, 19)}Z`;

function seed(): Store {
  const templates: MessageTemplate[] = [
    {
      key: "absence",
      name: TEMPLATE_NAME.absence,
      description: "Sent to the guardian when a student is marked absent.",
      body: "Dear {guardian}, {student} was absent from {class} on {date}.",
      enabled: true,
      defaultOn: true,
      disabledClasses: [],
    },
    {
      key: "fee_reminder",
      name: TEMPLATE_NAME.fee_reminder,
      description:
        "Reminds the guardian about an unpaid or overdue monthly fee.",
      body: "Dear {guardian}, the {month} fee of {amount} for {student} ({class}) is overdue. Please pay soon to keep access.",
      enabled: true,
      defaultOn: true,
      disabledClasses: [],
    },
    {
      key: "access_locked",
      name: TEMPLATE_NAME.access_locked,
      description:
        "Sent once when a student moves from the grace period to locked.",
      body: "Dear {guardian}, {student}'s access to {class} is locked because the {month} fee ({amount}) is overdue. Please pay to restore access.",
      enabled: false,
      defaultOn: false,
      disabledClasses: [],
    },
    {
      key: "new_material",
      name: TEMPLATE_NAME.new_material,
      description:
        "Sent to guardians of active students when a material is published.",
      body: "Dear {guardian}, new study material was published for {student} in {class}.",
      enabled: false,
      defaultOn: false,
      disabledClasses: [],
    },
    {
      key: "quiz_available",
      name: TEMPLATE_NAME.quiz_available,
      description: "Sent to guardians when a quiz opens for the class.",
      body: "Dear {guardian}, a new quiz is open for {student} in {class}.",
      enabled: false,
      defaultOn: false,
      disabledClasses: [],
    },
  ];

  let seq = 0;
  const tpl = (k: TemplateKey) => templates.find((t) => t.key === k)!;
  const mk = (
    k: TemplateKey,
    student: [name: string, id: string],
    guardian: [name: string, phone: string],
    classId: string,
    status: MessageStatus,
    at: string,
    o: {
      channel?: MessageChannel;
      failReason?: string;
      vars?: Record<string, string>;
    } = {},
  ): MessageLogItem => {
    const channel = o.channel ?? "sms";
    return {
      id: `m${++seq}`,
      templateKey: k,
      templateName: tpl(k).name,
      guardianName: guardian[0],
      guardianPhone: guardian[1],
      studentId: student[1],
      studentName: student[0],
      classId,
      className: CLASS_NAMES[classId],
      channel,
      status,
      body: renderTemplate(tpl(k).body, {
        guardian: guardian[0],
        student: student[0],
        class: CLASS_NAMES[classId],
        date: "16 Dec 2026",
        month: "December 2026",
        amount: "Rs. 3,000",
        ...o.vars,
      }),
      cost: status === "sent" ? RATES[channel] : 0,
      createdAt: at,
      sentAt: status === "sent" ? at : null,
      failReason: o.failReason ?? null,
    };
  };

  const messages = [
    mk(
      "fee_reminder",
      ["Amaya Mendis", "TCM-00112"],
      ["Mrs. Mendis", "0771234567"],
      "grade-10-maths",
      "sent",
      "2026-12-15T09:10:00Z",
      { vars: { amount: "Rs. 3,500" } },
    ),
    mk(
      "fee_reminder",
      ["Dineth Wickramasinghe", "TCM-00098"],
      ["Mr. Wickramasinghe", "0712345678"],
      "grade-11-maths",
      "sent",
      "2026-12-15T09:10:00Z",
      { channel: "whatsapp" },
    ),
    mk(
      "absence",
      ["Kavindu Perera", "TCM-00124"],
      ["Mrs. Perera", "0779876543"],
      "grade-9-maths",
      "sent",
      "2026-12-14T18:20:00Z",
      { vars: { date: "14 Dec 2026" } },
    ),
    mk(
      "absence",
      ["Shenali Fernando", "TCM-00126"],
      ["Mr. Fernando", "0765551212"],
      "grade-10-science",
      "sent",
      "2026-12-12T20:05:00Z",
      { channel: "whatsapp", vars: { date: "12 Dec 2026" } },
    ),
    mk(
      "absence",
      ["Lahiru Bandara", "TCM-00135"],
      ["Mrs. Bandara", "0754443322"],
      "grade-10-maths",
      "sent",
      "2026-12-09T16:45:00Z",
      { vars: { date: "9 Dec 2026" } },
    ),
    mk(
      "fee_reminder",
      ["Tharushi Silva", "TCM-00129"],
      ["Mrs. Silva", "0788881122"],
      "grade-10-science",
      "sent",
      "2026-11-17T09:00:00Z",
      { vars: { month: "November 2026" } },
    ),
    mk(
      "absence",
      ["Ravindu Jayasuriya", "TCM-00133"],
      ["Mr. Jayasuriya", "0701122334"],
      "grade-9-maths",
      "sent",
      "2026-11-10T17:30:00Z",
      { vars: { date: "10 Nov 2026" } },
    ),
    mk(
      "absence",
      ["Nethmi Rajapaksa", "TCM-00141"],
      ["Mrs. Rajapaksa", "0772223344"],
      "grade-11-maths",
      "queued",
      "2026-12-16T17:45:00Z",
    ),
    mk(
      "absence",
      ["Sachith Fernando", "TCM-00128"],
      ["Mr. Fernando", "0773334455"],
      "grade-11-maths",
      "queued",
      "2026-12-16T17:45:00Z",
    ),
    mk(
      "absence",
      ["Oshadi Kumari", "TCM-00140"],
      ["Mrs. Kumari", "0774445566"],
      "grade-11-maths",
      "queued",
      "2026-12-16T17:45:00Z",
    ),
    mk(
      "fee_reminder",
      ["Hiruni Perera", "TCM-00117"],
      ["Mr. Perera", "0714829310"],
      "grade-9-maths",
      "failed",
      "2026-12-16T08:05:00Z",
      { failReason: "Number unreachable" },
    ),
  ];
  return { messages, templates, seq };
}

function canSend(key: TemplateKey, classId: string) {
  const t = store().templates.find((x) => x.key === key);
  return !!t && t.enabled && !t.disabledClasses.includes(classId);
}

export function listMessages(p: {
  q: string;
  template: string;
  status: string;
  channel: string;
  page: number;
  pageSize: number;
}): MessageList {
  const s = store();
  const term = p.q.trim().toLowerCase();
  const sorted = [...s.messages].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const filtered = sorted.filter((m) => {
    if (p.template && m.templateKey !== p.template) return false;
    if (p.channel && m.channel !== p.channel) return false;
    if (p.status === "unsent") {
      if (m.status === "sent") return false;
    } else if (p.status && m.status !== p.status) return false;
    if (!term) return true;
    return (
      m.studentName.toLowerCase().includes(term) ||
      m.studentId.toLowerCase().includes(term) ||
      m.guardianName.toLowerCase().includes(term) ||
      m.guardianPhone.replace(/\s/g, "").includes(term.replace(/\s/g, ""))
    );
  });
  const pageSize = Math.min(1000, Math.max(1, p.pageSize || 10));
  const page = Math.max(1, p.page || 1);
  const month = s.messages.filter(
    (m) => m.status === "sent" && m.createdAt.startsWith(CURRENT_MONTH),
  );
  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length,
    page,
    pageSize,
    summary: {
      sentMonth: month.length,
      costMonth: month.reduce((sum, m) => sum + m.cost, 0),
      queued: s.messages.filter((m) => m.status === "queued").length,
      failed: s.messages.filter((m) => m.status === "failed").length,
      rates: RATES,
    },
  };
}

/** Sends queued and failed messages. Messages whose template is off (globally or for the class) are skipped. */
export function sendMessages(ids: string[] | "all") {
  let sent = 0;
  let skipped = 0;
  for (const m of store().messages) {
    if (m.status === "sent") continue;
    if (ids !== "all" && !ids.includes(m.id)) continue;
    if (!canSend(m.templateKey, m.classId)) {
      skipped++;
      continue;
    }
    m.status = "sent";
    m.sentAt = now();
    m.cost = RATES[m.channel];
    m.failReason = null;
    sent++;
  }
  return { sent, skipped };
}

export interface NewMessage {
  templateKey: TemplateKey;
  guardianName: string;
  guardianPhone: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  vars?: Record<string, string>;
}

/** Creates a message and sends it straight away (mock gateway always succeeds). */
export function sendNow(input: NewMessage): MessageLogItem | { error: string } {
  const s = store();
  const t = s.templates.find((x) => x.key === input.templateKey);
  if (!t) return { error: "template_not_found" };
  if (!t.enabled) return { error: "template_disabled" };
  if (t.disabledClasses.includes(input.classId))
    return { error: "template_disabled_for_class" };
  const at = now();
  const msg: MessageLogItem = {
    id: `m${++s.seq}`,
    templateKey: t.key,
    templateName: t.name,
    guardianName: input.guardianName,
    guardianPhone: input.guardianPhone,
    studentId: input.studentId,
    studentName: input.studentName,
    classId: input.classId,
    className: input.className,
    channel: "sms",
    status: "sent",
    body: renderTemplate(t.body, {
      guardian: input.guardianName,
      student: input.studentName,
      class: input.className,
      date: "16 Dec 2026",
      month: "",
      amount: "",
      ...input.vars,
    }),
    cost: RATES.sms,
    createdAt: at,
    sentAt: at,
    failReason: null,
  };
  s.messages.push(msg);
  return msg;
}

export const listTemplates = (): MessageTemplate[] =>
  store().templates.map((t) => ({
    ...t,
    disabledClasses: [...t.disabledClasses],
  }));

export function updateTemplate(
  key: string,
  patch: unknown,
): MessageTemplate | null | { error: string; reason: string } {
  const t = store().templates.find((x) => x.key === key);
  if (!t) return null;
  if (!patch || typeof patch !== "object")
    return { error: "validation", reason: "invalid_body" };
  const p = patch as {
    enabled?: unknown;
    body?: unknown;
    disabledClasses?: unknown;
  };
  if (p.body !== undefined) {
    if (typeof p.body !== "string" || !p.body.trim())
      return { error: "validation", reason: "body_required" };
    if (p.body.trim().length > MAX_BODY)
      return { error: "validation", reason: "body_too_long" };
  }
  if (p.enabled !== undefined && typeof p.enabled !== "boolean")
    return { error: "validation", reason: "invalid_enabled" };
  if (
    p.disabledClasses !== undefined &&
    (!Array.isArray(p.disabledClasses) ||
      p.disabledClasses.some((c) => typeof c !== "string"))
  )
    return { error: "validation", reason: "invalid_classes" };

  if (typeof p.body === "string") t.body = p.body.trim();
  if (typeof p.enabled === "boolean") t.enabled = p.enabled;
  if (Array.isArray(p.disabledClasses))
    t.disabledClasses = p.disabledClasses as string[];
  return { ...t, disabledClasses: [...t.disabledClasses] };
}

/** FR-C8 / FR-M1: queue one absence alert per student, class and day. */
export function syncAbsenceAlert(
  input: NewMessage & { date: string },
  absent: boolean,
) {
  const s = store();
  const id = `absence-${input.classId}-${input.date}-${input.studentId}`;
  const i = s.messages.findIndex((m) => m.id === id);
  if (!absent) {
    if (i >= 0 && s.messages[i].status !== "sent") s.messages.splice(i, 1);
    return;
  }
  const t = s.templates.find((x) => x.key === "absence");
  if (i >= 0 || !t || !canSend("absence", input.classId)) return;
  s.messages.push({
    id,
    templateKey: t.key,
    templateName: t.name,
    guardianName: input.guardianName,
    guardianPhone: input.guardianPhone,
    studentId: input.studentId,
    studentName: input.studentName,
    classId: input.classId,
    className: input.className,
    channel: "sms",
    status: "queued",
    body: renderTemplate(t.body, {
      guardian: input.guardianName,
      student: input.studentName,
      class: input.className,
      date: input.date,
    }),
    cost: 0,
    createdAt: now(),
    sentAt: null,
    failReason: null,
  });
}

/** For data export and deletion on request (NFR-6). */
export const messagesOf = (studentId: string) =>
  store().messages.filter((m) => m.studentId === studentId);
export function deleteMessagesOf(studentId: string) {
  const s = store();
  s.messages = s.messages.filter((m) => m.studentId !== studentId);
}
