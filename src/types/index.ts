// Shared API types. Keep in sync with the backend contract (SRS §6 data model).

export type EnrollmentStatus = "pending" | "active" | "suspended";
export type FeeStatus = "paid" | "due" | "overdue" | "not_billed";
/** Result of the access gate (SRS FR-A1). */
export type AccessState = "open" | "grace" | "locked" | "none";

export const WEEKDAYS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface ClassItem {
  id: string; // slug, e.g. "grade-10-maths"
  name: string;
  days: Weekday[];
  startTime: string; // "HH:MM", 24h
  endTime: string;
  room: string;
  monthlyFee: number;
  /** Days after the due date before access is locked (SRS FR-C7). */
  graceDays: number;
  studentCount: number; // active students
  pendingCount: number; // waiting for approval
}

export interface NewClassInput {
  name: string;
  days: Weekday[];
  startTime: string;
  endTime: string;
  room: string;
  monthlyFee: number;
  graceDays: number;
}

export interface Student {
  id: string; // e.g. "TCM-00124"
  name: string;
  guardianName: string;
  guardianPhone: string;
  phoneVerified: boolean;
  classId: string;
  className: string;
  monthlyFee: number;
  enrollment: EnrollmentStatus;
  feeStatus: FeeStatus;
  /** due: days until due. overdue: days overdue. */
  feeDays: number | null;
  access: AccessState;
  graceLeft: number | null;
}

export interface StudentList {
  items: Student[];
  total: number;
  page: number;
  pageSize: number;
  counts: { total: number; active: number; pending: number; overdue: number };
}

export interface NewStudentInput {
  name: string;
  classId: string;
  guardianName: string;
  guardianPhone: string;
  /** Guardian agreed to storing the data (NFR-5). */
  consent: boolean;
}

/** Standard error shape from SRS §7. */
export interface ApiErrorBody {
  error: string;
  reason?: string;
  grace_ends_at?: string;
}

export type AttendanceStatus = "present" | "absent" | "unmarked";
export type AttendanceMethod = "qr" | "manual";

export interface AttendanceRow {
  studentId: string;
  name: string;
  status: AttendanceStatus;
  markedAt: string | null; // ISO time
  method: AttendanceMethod | null;
}

/** One class on one date (a "session"). The roster is the class's active students. */
export interface AttendanceSheet {
  classId: string;
  className: string;
  date: string; // YYYY-MM-DD
  /** false when the class has no session on this weekday (still allowed, e.g. a make-up class). */
  scheduled: boolean;
  items: AttendanceRow[];
  summary: { present: number; absent: number; unmarked: number; total: number };
}

export interface MarkInput {
  classId: string;
  date: string;
  studentId: string;
  status: AttendanceStatus; // "unmarked" clears a mark (undo)
  method: AttendanceMethod;
}

export type PaymentMethod = "cash" | "bank" | "online";
export type FeePayStatus = "paid" | "due" | "overdue";
export type SlipStatus = "none" | "pending" | "approved" | "rejected";

/** One student's fee for one month. */
export interface FeeRecord {
  id: string; // "<month>|<studentId>"
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  month: string; // "YYYY-MM"
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: FeePayStatus;
  /** due: days until due. overdue: days overdue. paid: null. */
  days: number | null;
  paidOn: string | null;
  method: PaymentMethod | null;
  reference: string;
  receiptNo: string | null;
  slip: {
    status: SlipStatus;
    fileName: string | null;
    uploadedAt: string | null;
    rejectReason: string | null;
  };
  access: AccessState;
  graceLeft: number | null;
}

export interface FeeList {
  items: FeeRecord[];
  total: number;
  page: number;
  pageSize: number;
  /** Totals for the whole month, ignoring filters. */
  summary: {
    collected: number;
    outstanding: number;
    overdueCount: number;
    slipsToReview: number;
  };
}

export interface RecordPaymentInput {
  studentId: string;
  month: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
}

/** Paper widths (mm) supported for receipts. 80 mm is the default thermal roll. */
export const RECEIPT_WIDTHS = [58, 80] as const;

/** Business details printed on receipts. Edited from the Settings page (to be built). */
export interface ShopProfile {
  name: string;
  address: string;
  phone: string;
  logoUrl: string | null;
  receiptFooter: string;
  receiptWidthMm: number;
}
