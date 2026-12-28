import type {
  AccessState,
  EnrollmentStatus,
  FeePayStatus,
  SlipStatus,
} from "./index";

/** What a student may see about themselves (SRS §3, FR-S8): no fees, no other students. */
export interface MyProfile {
  id: string;
  name: string;
  classId: string;
  className: string;
  enrollment: EnrollmentStatus;
  /** Result of the access gate (FR-A1). */
  access: AccessState;
  /** Days left in the grace period, when access is "grace". */
  graceLeft: number | null;
}

/** One month of the student's own fee. View only. */
export interface MyFee {
  month: string;
  amount: number;
  dueDate: string;
  status: FeePayStatus;
  /** due: days until due. overdue: days overdue. */
  days: number | null;
  paidOn: string | null;
  receiptNo: string | null;
  slipStatus: SlipStatus;
  rejectReason: string | null;
}

export interface MySession {
  date: string;
  className: string;
  status: "present" | "absent";
  markedAt: string;
}
