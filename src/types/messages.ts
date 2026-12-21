// Shared types for the Messages screens (SRS 4.6, FR-M1 to FR-M6). Keep in sync with the backend contract.

export type MessageChannel = "sms" | "whatsapp";
export type MessageStatus = "sent" | "queued" | "failed";
export type TemplateKey =
  | "absence"
  | "fee_reminder"
  | "access_locked"
  | "new_material"
  | "quiz_available";

/** One row of the message log (FR-M5). */
export interface MessageLogItem {
  id: string;
  templateKey: TemplateKey;
  templateName: string;
  guardianName: string;
  guardianPhone: string;
  /** Related entity: the student and the class (FR-M5). */
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  channel: MessageChannel;
  status: MessageStatus;
  /** The text that was (or will be) sent. */
  body: string;
  /** Rs. Charged only once the message is sent. */
  cost: number;
  createdAt: string; // ISO
  sentAt: string | null;
  /** Why a failed message failed. */
  failReason: string | null;
}

export interface MessageQuery {
  q: string;
  template: string;
  /** sent | queued | failed | unsent (queued + failed) */
  status: string;
  channel: string;
  page: number;
  pageSize: number;
}

export interface MessageList {
  items: MessageLogItem[];
  total: number;
  page: number;
  pageSize: number;
  /** Totals for the whole log, ignoring filters (cost visibility, NFR-10). */
  summary: {
    sentMonth: number;
    costMonth: number;
    queued: number;
    failed: number;
    rates: Record<MessageChannel, number>;
  };
}

export interface MessageTemplate {
  key: TemplateKey;
  name: string;
  description: string;
  /** Placeholders: {guardian} {student} {class} {date} {month} {amount} */
  body: string;
  /** Global switch (FR-M6). */
  enabled: boolean;
  /** Templates added in v2.0 are off by default (FR-M2, FR-M3). */
  defaultOn: boolean;
  /** Class ids this template is turned off for (FR-M6). */
  disabledClasses: string[];
}

export interface TemplatePatch {
  enabled?: boolean;
  body?: string;
  disabledClasses?: string[];
}