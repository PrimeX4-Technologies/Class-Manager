import type { AccessState, EnrollmentStatus } from "./index";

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