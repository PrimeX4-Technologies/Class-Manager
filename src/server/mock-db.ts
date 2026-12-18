import {
  WEEKDAYS,
  type AccessState,
  type ClassItem,
  type EnrollmentStatus,
  type FeeStatus,
  type NewClassInput,
  type NewStudentInput,
  type Student,
  type StudentList,
} from "@/types";

/**
 * In-memory mock database used by the /api route handlers.
 * REPLACE with PostgreSQL queries when the backend is built; the handlers and
 * the response shapes should stay the same.
 */
const DEFAULT_GRACE_DAYS = 7; // default grace period (SRS FR-C7)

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

type ClassRow = Omit<ClassItem, "studentCount" | "pendingCount">;
const cg = globalThis as unknown as { __cmClasses?: ClassRow[] };
const classRows: ClassRow[] = (cg.__cmClasses ??= [
  {
    id: "grade-9-maths",
    name: "Grade 9 Maths",
    days: ["Mon", "Wed"],
    startTime: "14:30",
    endTime: "15:45",
    room: "Hall A",
    monthlyFee: 3000,
    graceDays: DEFAULT_GRACE_DAYS,
  },
  {
    id: "grade-10-maths",
    name: "Grade 10 Maths",
    days: ["Wed", "Sat"],
    startTime: "16:00",
    endTime: "17:30",
    room: "Hall A",
    monthlyFee: 3000,
    graceDays: DEFAULT_GRACE_DAYS,
  },
  {
    id: "grade-11-maths",
    name: "Grade 11 Maths",
    days: ["Wed", "Sun"],
    startTime: "17:45",
    endTime: "19:15",
    room: "Hall B",
    monthlyFee: 3500,
    graceDays: DEFAULT_GRACE_DAYS,
  },
  {
    id: "grade-10-science",
    name: "Grade 10 Science",
    days: ["Wed", "Fri"],
    startTime: "19:30",
    endTime: "21:00",
    room: "Lab 1",
    monthlyFee: 2500,
    graceDays: DEFAULT_GRACE_DAYS,
  },
]);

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

function access(
  r: Row,
  graceDays: number,
): { access: AccessState; graceLeft: number | null } {
  if (r.enrollment === "pending") return { access: "none", graceLeft: null };
  if (r.enrollment === "suspended")
    return { access: "locked", graceLeft: null };
  if (r.feeStatus === "overdue" && r.feeDays !== null) {
    const left = graceDays + r.graceExtra - r.feeDays;
    return left > 0
      ? { access: "grace", graceLeft: left }
      : { access: "locked", graceLeft: null };
  }
  return { access: "open", graceLeft: null };
}

function toDto(r: Row): Student {
  const cls = classRows.find((c) => c.id === r.classId);
  return {
    ...r,
    className: cls?.name ?? r.classId,
    monthlyFee: cls?.monthlyFee ?? 0,
    ...access(r, cls?.graceDays ?? DEFAULT_GRACE_DAYS),
  };
}

const digits = (s: string) => s.replace(/\D/g, "");

const classDto = (c: ClassRow): ClassItem => ({
  ...c,
  studentCount: rows.filter(
    (r) => r.classId === c.id && r.enrollment === "active",
  ).length,
  pendingCount: rows.filter(
    (r) => r.classId === c.id && r.enrollment === "pending",
  ).length,
});

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
type Invalid = { error: string; reason: string };
const invalid = (reason: string): Invalid => ({ error: "validation", reason });

function validateClass(
  input: Partial<NewClassInput> | null,
  ignoreId?: string,
): NewClassInput | Invalid {
  const name = input?.name?.trim();
  if (!name) return invalid("name_required");
  if (
    classRows.some(
      (c) => c.id !== ignoreId && c.name.toLowerCase() === name.toLowerCase(),
    )
  )
    return invalid("name_taken");
  const days = WEEKDAYS.filter((d) => input?.days?.includes(d));
  if (days.length === 0) return invalid("days_required");
  const { startTime, endTime } = input ?? {};
  if (!startTime || !endTime || !TIME.test(startTime) || !TIME.test(endTime))
    return invalid("time_invalid");
  if (endTime <= startTime) return invalid("time_order");
  const monthlyFee = Number(input?.monthlyFee);
  if (!(monthlyFee > 0)) return invalid("fee_invalid");
  const graceDays = Number(input?.graceDays);
  if (!Number.isInteger(graceDays) || graceDays < 0 || graceDays > 30)
    return invalid("grace_invalid");
  return {
    name,
    days,
    startTime,
    endTime,
    room: input?.room?.trim() ?? "",
    monthlyFee,
    graceDays,
  };
}

function slugify(name: string) {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "class";
  let id = base;
  for (let n = 2; classRows.some((c) => c.id === id); n++) id = `${base}-${n}`;
  return id;
}

export const db = {
  listClasses(): ClassItem[] {
    return classRows.map(classDto);
  },

  getClass(id: string): ClassItem | null {
    const c = classRows.find((x) => x.id === id);
    return c ? classDto(c) : null;
  },

  createClass(input: Partial<NewClassInput> | null): ClassItem | Invalid {
    const v = validateClass(input);
    if ("error" in v) return v;
    const row: ClassRow = { id: slugify(v.name), ...v };
    classRows.push(row);
    return classDto(row);
  },

  updateClass(
    id: string,
    input: Partial<NewClassInput> | null,
  ): ClassItem | Invalid | null {
    const row = classRows.find((x) => x.id === id);
    if (!row) return null;
    const v = validateClass(input, id);
    if ("error" in v) return v;
    Object.assign(row, v); // the id (slug) never changes, so links stay valid
    return classDto(row);
  },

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
    if (!classRows.some((c) => c.id === input?.classId))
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
