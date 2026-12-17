import { CLASSES } from "@/lib/classes";
import type {
  AccessState,
  EnrollmentStatus,
  FeeStatus,
  NewStudentInput,
  Student,
  StudentList,
} from "@/types";

/**
 * In-memory mock database used by the /api route handlers.
 * REPLACE with PostgreSQL queries when the backend is built; the handlers and
 * the response shapes should stay the same.
 */
const GRACE_DAYS = 7; // default grace period (SRS FR-C7)

interface Row {
  id: string;
  name: string;
  guardianName: string;
  guardianPhone: string;
  phoneVerified: boolean;
  classId: string;
  enrollment: EnrollmentStatus;
  feeStatus: FeeStatus;
  feeDays: number | null;
  graceExtra: number;
}

const seed = (
  n: number,
  name: string,
  guardian: string,
  phone: string,
  classId: string,
  enrollment: EnrollmentStatus,
  feeStatus: FeeStatus,
  feeDays: number | null = null,
): Row => ({
  id: `TCM-${String(n).padStart(5, "0")}`,
  name,
  guardianName: guardian,
  guardianPhone: phone,
  phoneVerified: true,
  classId,
  enrollment,
  feeStatus,
  feeDays,
  graceExtra: 0,
});

const g = globalThis as unknown as { __cmDb?: Row[] };
const rows: Row[] = (g.__cmDb ??= [
  seed(
    124,
    "Kavindu Perera",
    "Sunil Perera",
    "+94 77 123 4567",
    "grade-10-maths",
    "active",
    "paid",
  ),
  seed(
    125,
    "Shenali Fernando",
    "Nadeesha Fernando",
    "+94 71 987 6543",
    "grade-10-maths",
    "active",
    "due",
    3,
  ),
  seed(
    126,
    "Amaya Mendis",
    "Ruwan Mendis",
    "+94 76 555 2211",
    "grade-11-maths",
    "active",
    "overdue",
    8,
  ),
  seed(
    127,
    "Ravindu Jayasuriya",
    "Kumari Jayasuriya",
    "+94 77 555 0127",
    "grade-9-maths",
    "pending",
    "not_billed",
  ),
  seed(
    128,
    "Tharushi Silva",
    "Anoma Silva",
    "+94 75 555 0128",
    "grade-10-science",
    "pending",
    "not_billed",
  ),
  seed(
    129,
    "Dineth Wickramasinghe",
    "Priyantha Wickramasinghe",
    "+94 76 555 0129",
    "grade-10-maths",
    "active",
    "overdue",
    11,
  ),
  seed(
    130,
    "Hiruni Perera",
    "Dilrukshi Perera",
    "+94 77 555 0130",
    "grade-10-science",
    "active",
    "overdue",
    3,
  ),
  seed(
    131,
    "Sahan de Silva",
    "Lalith de Silva",
    "+94 78 555 0131",
    "grade-11-maths",
    "active",
    "paid",
  ),
  seed(
    132,
    "Nethmi Wijesinghe",
    "Chandana Wijesinghe",
    "+94 70 555 0132",
    "grade-9-maths",
    "pending",
    "not_billed",
  ),
  seed(
    133,
    "Yasara Gunasekara",
    "Mala Gunasekara",
    "+94 72 555 0133",
    "grade-10-science",
    "suspended",
    "not_billed",
  ),
  seed(
    134,
    "Adithya Fernando",
    "Roshan Fernando",
    "+94 77 555 0134",
    "grade-10-maths",
    "active",
    "paid",
  ),
  seed(
    135,
    "Lahiru Bandara",
    "Saman Bandara",
    "+94 71 555 0135",
    "grade-9-maths",
    "active",
    "due",
    5,
  ),
  seed(
    136,
    "Oshadi Rathnayake",
    "Kamani Rathnayake",
    "+94 74 555 0136",
    "grade-11-maths",
    "active",
    "paid",
  ),
  seed(
    137,
    "Dilshan Kumara",
    "Nimal Kumara",
    "+94 75 555 0137",
    "grade-10-science",
    "active",
    "overdue",
    15,
  ),
]);

function access(r: Row): { access: AccessState; graceLeft: number | null } {
  if (r.enrollment === "pending") return { access: "none", graceLeft: null };
  if (r.enrollment === "suspended")
    return { access: "locked", graceLeft: null };
  if (r.feeStatus === "overdue" && r.feeDays !== null) {
    const left = GRACE_DAYS + r.graceExtra - r.feeDays;
    return left > 0
      ? { access: "grace", graceLeft: left }
      : { access: "locked", graceLeft: null };
  }
  return { access: "open", graceLeft: null };
}

function toDto(r: Row): Student {
  const cls = CLASSES.find((c) => c.id === r.classId);
  return {
    ...r,
    className: cls?.name ?? r.classId,
    monthlyFee: cls?.monthlyFee ?? 0,
    ...access(r),
  };
}

const digits = (s: string) => s.replace(/\D/g, "");

export const db = {
  listStudents(p: {
    q: string;
    classId: string;
    status: string;
    page: number;
    pageSize: number;
  }): StudentList {
    const q = p.q.trim().toLowerCase();
    let list = rows.map(toDto);
    if (q)
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          (digits(q) && digits(s.guardianPhone).includes(digits(q))),
      );
    if (p.classId) list = list.filter((s) => s.classId === p.classId);
    if (p.status) list = list.filter((s) => s.enrollment === p.status);
    const all = rows.map(toDto);
    const pageSize = Math.min(50, Math.max(1, p.pageSize || 8));
    const page = Math.max(1, p.page || 1);
    return {
      items: list.slice((page - 1) * pageSize, page * pageSize),
      total: list.length,
      page,
      pageSize,
      counts: {
        total: all.length,
        active: all.filter((s) => s.enrollment === "active").length,
        pending: all.filter((s) => s.enrollment === "pending").length,
        overdue: all.filter((s) => s.feeStatus === "overdue").length,
      },
    };
  },

  getStudent(id: string): Student | null {
    const r = rows.find((x) => x.id === id);
    return r ? toDto(r) : null;
  },

  createStudent(
    input: Partial<NewStudentInput> | null,
  ): Student | { error: string; reason: string } {
    const name = input?.name?.trim();
    const phone = input?.guardianPhone?.replace(/[\s-]/g, "");
    if (!name) return { error: "validation", reason: "name_required" };
    if (!CLASSES.some((c) => c.id === input?.classId))
      return { error: "validation", reason: "class_invalid" };
    if (!input?.guardianName?.trim())
      return { error: "validation", reason: "guardian_required" };
    if (!phone || !/^(?:\+94|0)7\d{8}$/.test(phone))
      return { error: "validation", reason: "phone_invalid" };
    const next = Math.max(...rows.map((r) => Number(r.id.slice(4)))) + 1;
    const row: Row = {
      id: `TCM-${String(next).padStart(5, "0")}`,
      name,
      guardianName: input.guardianName.trim(),
      guardianPhone: phone,
      phoneVerified: true,
      classId: input.classId!,
      enrollment: "pending",
      feeStatus: "not_billed",
      feeDays: null,
      graceExtra: 0,
    };
    rows.unshift(row);
    return toDto(row);
  },

  approve(id: string) {
    const r = rows.find((x) => x.id === id);
    if (!r) return null;
    if (r.enrollment === "pending") {
      r.enrollment = "active";
      r.feeStatus = "due";
      r.feeDays = 30;
    }
    return toDto(r);
  },

  setSuspended(id: string, suspended: boolean) {
    const r = rows.find((x) => x.id === id);
    if (!r) return null;
    r.enrollment = suspended ? "suspended" : "active";
    return toDto(r);
  },

  extendGrace(id: string, days: number) {
    const r = rows.find((x) => x.id === id);
    if (!r) return null;
    r.graceExtra += days;
    return toDto(r);
  },
};
