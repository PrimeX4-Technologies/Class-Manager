// Shared API types. Keep in sync with the backend contract (SRS §6 data model).

export type EnrollmentStatus = "pending" | "active" | "suspended";
export type FeeStatus = "paid" | "due" | "overdue" | "not_billed";
/** Result of the access gate (SRS FR-A1). */
export type AccessState = "open" | "grace" | "locked" | "none";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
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
}

/** Standard error shape from SRS §7. */
export interface ApiErrorBody {
  error: string;
  reason?: string;
  grace_ends_at?: string;
}