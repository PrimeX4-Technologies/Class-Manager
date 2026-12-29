import {
  addDays,
  CURRENT_MONTH,
  FEE_MONTHS,
  isValidDate,
  TODAY_ISO,
  weekdayOf,
} from "@/lib/dates";
import {
  RECEIPT_WIDTHS,
  WEEKDAYS,
  type AccessState,
  type FeeList,
  type FeeRecord,
  type PaymentMethod,
  type RecordPaymentInput,
  type AttendanceMethod,
  type AttendanceSheet,
  type AttendanceStatus,
  type ShopProfile,
  type MarkInput,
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
import type { MyFee, MySession } from "@/types/student";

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
  /** When the guardian agreed to data storage (NFR-5). */
  consentAt?: string;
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

interface Mark {
  status: "present" | "absent";
  markedAt: string;
  method: AttendanceMethod;
}
const ag = globalThis as unknown as { __cmAttendance?: Map<string, Mark> };
const marks = (ag.__cmAttendance ??= new Map<string, Mark>());
const markKey = (classId: string, date: string, studentId: string) =>
  `${classId}|${date}|${studentId}`;
// Seed: two of today's classes are already marked (matches the dashboard).
if (marks.size === 0) {
  const seedMark = (
    c: string,
    id: string,
    status: Mark["status"],
    time: string,
    method: AttendanceMethod,
  ) =>
    marks.set(markKey(c, "2026-12-16", id), {
      status,
      markedAt: `2026-12-16T${time}:00.000Z`,
      method,
    });
  seedMark("grade-9-maths", "TCM-00135", "present", "09:05", "qr");
  seedMark("grade-10-maths", "TCM-00124", "present", "10:32", "qr");
  seedMark("grade-10-maths", "TCM-00125", "present", "10:34", "qr");
  seedMark("grade-10-maths", "TCM-00129", "absent", "10:40", "manual");
  seedMark("grade-10-maths", "TCM-00134", "present", "10:36", "qr");
  // Earlier sessions, so the student Attendance tab has some history.
  for (const [date, status] of [
    ["2026-12-02", "present"],
    ["2026-12-05", "present"],
    ["2026-12-09", "absent"],
    ["2026-12-12", "present"],
  ] as const)
    marks.set(markKey("grade-10-maths", date, "TCM-00124"), {
      status,
      markedAt: `${date}T10:32:00.000Z`,
      method: status === "present" ? "qr" : "manual",
    });
}

function roster(classId: string) {
  return rows
    .filter((r) => r.classId === classId && r.enrollment === "active")
    .sort((a, b) => a.name.localeCompare(b.name));
}

function buildSheet(classId: string, date: string): AttendanceSheet | null {
  const cls = classRows.find((c) => c.id === classId);
  if (!cls) return null;
  const items = roster(classId).map((r) => {
    const m = marks.get(markKey(classId, date, r.id));
    return {
      studentId: r.id,
      name: r.name,
      status: (m?.status ?? "unmarked") as AttendanceStatus,
      markedAt: m?.markedAt ?? null,
      method: m?.method ?? null,
    };
  });
  const present = items.filter((i) => i.status === "present").length;
  const absent = items.filter((i) => i.status === "absent").length;
  return {
    classId,
    className: cls.name,
    date,
    scheduled: cls.days.includes(weekdayOf(date)),
    items,
    summary: {
      present,
      absent,
      unmarked: items.length - present - absent,
      total: items.length,
    },
  };
}

// ---------- Shop profile (receipt header) ----------
const sg = globalThis as unknown as { __cmShop?: ShopProfile };
// SAMPLE details. The real values are entered on the Settings page.
const shop: ShopProfile = (sg.__cmShop ??= {
  name: "Glow Tuition",
  address: "123 Main Street, Colombo",
  phone: "011 234 5678",
  logoUrl: null,
  receiptFooter: "Thank you!",
  receiptWidthMm: 80,
});

// ---------- Fees ----------
interface Pay {
  paidOn: string;
  method: PaymentMethod;
  amount: number;
  reference: string;
  receiptNo: string;
}
interface Slip {
  status: "pending" | "approved" | "rejected";
  fileName: string;
  uploadedAt: string;
  rejectReason: string | null;
}
const fg = globalThis as unknown as {
  __cmPays?: Map<string, Pay>;
  __cmSlips?: Map<string, Slip>;
  __cmReceipt?: { n: number };
};
const pays = (fg.__cmPays ??= new Map<string, Pay>());
const slips = (fg.__cmSlips ??= new Map<string, Slip>());
const receiptSeq = (fg.__cmReceipt ??= { n: 4 });
const feeKey = (month: string, studentId: string) => `${month}|${studentId}`;
const NO_SLIP = {
  status: "none" as const,
  fileName: null,
  uploadedAt: null,
  rejectReason: null,
};

if (pays.size === 0) {
  const seedPaid: [string, string, PaymentMethod][] = [
    ["TCM-00124", "2026-12-01", "bank"],
    ["TCM-00131", "2026-12-02", "cash"],
    ["TCM-00134", "2026-12-01", "cash"],
    ["TCM-00136", "2026-12-03", "bank"],
  ];
  seedPaid.forEach(([id, paidOn, method], i) => {
    const r = rows.find((x) => x.id === id)!;
    const amount = classRows.find((c) => c.id === r.classId)!.monthlyFee;
    pays.set(feeKey(CURRENT_MONTH, id), {
      paidOn,
      method,
      amount,
      reference: "",
      receiptNo: `RCP-202612-${String(i + 1).padStart(4, "0")}`,
    });
  });
  slips.set(feeKey(CURRENT_MONTH, "TCM-00129"), {
    status: "pending",
    fileName: "dineth-slip-dec.jpg",
    uploadedAt: "2026-12-15T14:20:00.000Z",
    rejectReason: null,
  });
  slips.set(feeKey(CURRENT_MONTH, "TCM-00125"), {
    status: "pending",
    fileName: "shenali-bank-slip.pdf",
    uploadedAt: "2026-12-16T08:05:00.000Z",
    rejectReason: null,
  });
}

function feeRecord(r: Row, month: string): FeeRecord | null {
  if (r.enrollment !== "active") return null;
  const cls = classRows.find((c) => c.id === r.classId);
  const base = {
    id: feeKey(month, r.id),
    studentId: r.id,
    studentName: r.name,
    classId: r.classId,
    className: cls?.name ?? r.classId,
    month,
    amount: cls?.monthlyFee ?? 0,
  };

  if (month !== CURRENT_MONTH) {
    // History: every active student is shown as paid (mock).
    const n = Number(r.id.slice(4));
    return {
      ...base,
      dueDate: `${month}-01`,
      status: "paid",
      days: null,
      paidOn: `${month}-0${1 + (n % 5)}`,
      method: n % 2 ? "cash" : "bank",
      reference: "",
      receiptNo: `RCP-${month.replace("-", "")}-${String(n).padStart(4, "0")}`,
      slip: NO_SLIP,
      access: "open",
      graceLeft: null,
    };
  }

  if (r.feeStatus === "not_billed") return null;
  const status = r.feeStatus; // paid | due | overdue
  const pay = pays.get(feeKey(month, r.id));
  const slip = slips.get(feeKey(month, r.id));
  const a = access(r, cls?.graceDays ?? DEFAULT_GRACE_DAYS);
  return {
    ...base,
    dueDate:
      status === "paid"
        ? `${month}-01`
        : addDays(
            TODAY_ISO,
            status === "due" ? (r.feeDays ?? 0) : -(r.feeDays ?? 0),
          ),
    status,
    days: status === "paid" ? null : r.feeDays,
    paidOn: pay?.paidOn ?? null,
    method: pay?.method ?? null,
    reference: pay?.reference ?? "",
    receiptNo: pay?.receiptNo ?? null,
    slip: slip
      ? {
          status: slip.status,
          fileName: slip.fileName,
          uploadedAt: slip.uploadedAt,
          rejectReason: slip.rejectReason,
        }
      : NO_SLIP,
    access: a.access,
    graceLeft: a.graceLeft,
  };
}

/** Marks the current month paid. Paying restores access immediately (SRS: within 60 s). Partial payments are not supported yet. */
function applyPayment(
  r: Row,
  amount: number,
  method: PaymentMethod,
  reference: string,
): FeeRecord {
  const key = feeKey(CURRENT_MONTH, r.id);
  receiptSeq.n += 1;
  pays.set(key, {
    paidOn: TODAY_ISO,
    method,
    amount,
    reference,
    receiptNo: `RCP-${CURRENT_MONTH.replace("-", "")}-${String(receiptSeq.n).padStart(4, "0")}`,
  });
  r.feeStatus = "paid";
  r.feeDays = null;
  r.graceExtra = 0;
  const s = slips.get(key);
  if (s?.status === "pending") s.status = "approved";
  return feeRecord(r, CURRENT_MONTH)!;
}

/** Finds a student with an unpaid fee this month, or explains why not. */
function unpaidTarget(
  studentId: unknown,
  month: unknown,
): { r: Row; rec: FeeRecord } | Invalid | null {
  const r = rows.find((x) => x.id === studentId);
  if (!r) return null;
  if (month !== CURRENT_MONTH) return invalid("month_invalid");
  const rec = feeRecord(r, CURRENT_MONTH);
  if (!rec) return invalid("not_billable");
  if (rec.status === "paid") return invalid("already_paid");
  return { r, rec };
}

export const db = {
  /** FR-C3: same name and guardian phone. A warning only, never a block. */
  isDuplicate(name: string, phone: string) {
    const last9 = (p: string) => p.replace(/\D/g, "").slice(-9);
    return rows.some(
      (r) =>
        r.name.toLowerCase() === name.trim().toLowerCase() &&
        last9(r.guardianPhone) === last9(phone),
    );
  },

  consentOf: (id: string) => rows.find((r) => r.id === id)?.consentAt ?? null,

  /** NFR-6: remove a student and their records on request. */
  deleteStudent(id: string) {
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) return false;
    rows.splice(i, 1);
    for (const map of [marks, pays, slips] as Map<string, unknown>[])
      for (const key of [...map.keys()])
        if (key.split("|").includes(id)) map.delete(key);
    return true;
  },

  /** One student's own fees, newest month first. Never includes anyone else. */
  myFees(studentId: string): MyFee[] | null {
    const r = rows.find((x) => x.id === studentId);
    if (!r) return null;
    return FEE_MONTHS.map((m) => feeRecord(r, m))
      .filter((f): f is FeeRecord => f !== null)
      .map((f) => ({
        month: f.month,
        amount: f.amount,
        dueDate: f.dueDate,
        status: f.status,
        days: f.days,
        paidOn: f.paidOn,
        receiptNo: f.receiptNo,
        slipStatus: f.slip.status,
        rejectReason: f.slip.rejectReason,
      }));
  },

  /** One student's own marked sessions, newest first. */
  myAttendance(studentId: string): MySession[] | null {
    if (!rows.some((x) => x.id === studentId)) return null;
    return [...marks]
      .map(([key, m]) => {
        const [classId, date, id] = key.split("|");
        return { classId, date, id, m };
      })
      .filter((x) => x.id === studentId)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(({ classId, date, m }) => ({
        date,
        className: classRows.find((c) => c.id === classId)?.name ?? classId,
        status: m.status,
        markedAt: m.markedAt,
      }));
  },

  getShop(): ShopProfile {
    return { ...shop };
  },

  /** Teacher only. Only the fields sent are changed. */
  updateShop(input: Partial<ShopProfile> | null): ShopProfile | Invalid {
    const next = { ...shop };
    const text = (v: unknown, max: number, required = false) =>
      typeof v === "string" && v.trim().length <= max && (!required || v.trim())
        ? v.trim()
        : null;
    if (input?.name !== undefined) {
      const v = text(input.name, 60, true);
      if (v === null) return invalid("name_invalid");
      next.name = v;
    }
    if (input?.address !== undefined) {
      const v = text(input.address, 120);
      if (v === null) return invalid("address_invalid");
      next.address = v;
    }
    if (input?.phone !== undefined) {
      const v = text(input.phone, 30);
      if (v === null) return invalid("phone_invalid");
      next.phone = v;
    }
    if (input?.receiptFooter !== undefined) {
      const v = text(input.receiptFooter, 120);
      if (v === null) return invalid("footer_invalid");
      next.receiptFooter = v;
    }
    if (input?.receiptWidthMm !== undefined) {
      if (!(RECEIPT_WIDTHS as readonly number[]).includes(input.receiptWidthMm))
        return invalid("width_invalid");
      next.receiptWidthMm = input.receiptWidthMm;
    }
    if (input?.logoUrl !== undefined) {
      const u = input.logoUrl;
      if (u === null || u === "") next.logoUrl = null;
      else if (
        typeof u === "string" &&
        u.length <= 300 &&
        /^(https:\/\/|\/)/.test(u)
      )
        next.logoUrl = u;
      else return invalid("logo_invalid");
    }
    Object.assign(shop, next);
    return { ...shop };
  },

  listFees(p: {
    month: string;
    q: string;
    classId: string;
    status: string;
    page: number;
    pageSize: number;
  }): FeeList | Invalid {
    if (!FEE_MONTHS.includes(p.month)) return invalid("month_invalid");
    const all = rows
      .map((r) => feeRecord(r, p.month))
      .filter((x): x is FeeRecord => x !== null);
    const order = { overdue: 0, due: 1, paid: 2 };
    all.sort(
      (a, b) =>
        order[a.status] - order[b.status] ||
        a.studentName.localeCompare(b.studentName),
    );

    const q = p.q.trim().toLowerCase();
    let list = all;
    if (q)
      list = list.filter(
        (f) =>
          f.studentName.toLowerCase().includes(q) ||
          f.studentId.toLowerCase().includes(q),
      );
    if (p.classId) list = list.filter((f) => f.classId === p.classId);
    if (p.status === "unpaid") list = list.filter((f) => f.status !== "paid");
    else if (p.status === "review")
      list = list.filter((f) => f.slip.status === "pending");
    else if (p.status) list = list.filter((f) => f.status === p.status);

    const pageSize = Math.min(50, Math.max(1, p.pageSize || 10));
    const page = Math.max(1, p.page || 1);
    const unpaid = all.filter((f) => f.status !== "paid");
    return {
      items: list.slice((page - 1) * pageSize, page * pageSize),
      total: list.length,
      page,
      pageSize,
      summary: {
        collected: all
          .filter((f) => f.status === "paid")
          .reduce((s, f) => s + f.amount, 0),
        outstanding: unpaid.reduce((s, f) => s + f.amount, 0),
        overdueCount: all.filter((f) => f.status === "overdue").length,
        slipsToReview: all.filter((f) => f.slip.status === "pending").length,
      },
    };
  },

  recordPayment(
    input: Partial<RecordPaymentInput> | null,
  ): FeeRecord | Invalid | null {
    const t = unpaidTarget(input?.studentId, input?.month);
    if (t === null || "error" in t) return t;
    const amount = Number(input?.amount);
    if (!(amount > 0)) return invalid("amount_invalid");
    if (
      input?.method !== "cash" &&
      input?.method !== "bank" &&
      input?.method !== "online"
    )
      return invalid("method_invalid");
    return applyPayment(
      t.r,
      amount,
      input.method,
      input.reference?.trim() ?? "",
    );
  },

  /** The file itself is not stored in the mock; only its name. Real storage comes with the backend. */
  uploadSlip(
    input: { studentId?: string; month?: string; fileName?: string } | null,
  ): FeeRecord | Invalid | null {
    const t = unpaidTarget(input?.studentId, input?.month);
    if (t === null || "error" in t) return t;
    const fileName = input?.fileName?.trim();
    if (!fileName || fileName.length > 120) return invalid("file_required");
    slips.set(feeKey(CURRENT_MONTH, t.r.id), {
      status: "pending",
      fileName,
      uploadedAt: new Date().toISOString(),
      rejectReason: null,
    });
    return feeRecord(t.r, CURRENT_MONTH)!;
  },

  /** Teacher only. Approving records a bank payment and restores access. */
  reviewSlip(
    input: {
      studentId?: string;
      month?: string;
      decision?: string;
      reason?: string;
    } | null,
  ): FeeRecord | Invalid | null {
    const t = unpaidTarget(input?.studentId, input?.month);
    if (t === null || "error" in t) return t;
    const slip = slips.get(feeKey(CURRENT_MONTH, t.r.id));
    if (slip?.status !== "pending") return invalid("no_pending_slip");
    if (input?.decision === "approve") {
      const rec = applyPayment(
        t.r,
        t.rec.amount,
        "bank",
        `Slip: ${slip.fileName}`,
      );
      slip.status = "approved";
      return rec;
    }
    if (input?.decision === "reject") {
      const reason = input.reason?.trim();
      if (!reason) return invalid("reason_required");
      slip.status = "rejected";
      slip.rejectReason = reason;
      return feeRecord(t.r, CURRENT_MONTH)!;
    }
    return invalid("decision_invalid");
  },

  attendanceSheet(
    classId: string,
    date: string,
  ): AttendanceSheet | Invalid | null {
    if (!isValidDate(date)) return invalid("date_invalid");
    return buildSheet(classId, date);
  },

  // Backend note: assistants may only correct an existing mark within 24h (SRS); teachers always. Enforce server-side.
  markAttendance(
    input: Partial<MarkInput> | null,
  ): AttendanceSheet | Invalid | null {
    const { classId, date, studentId, status, method } = input ?? {};
    if (!classId || !classRows.some((c) => c.id === classId)) return null;
    if (!date || !isValidDate(date)) return invalid("date_invalid");
    if (!studentId || !roster(classId).some((r) => r.id === studentId))
      return invalid("not_in_class");
    if (status !== "present" && status !== "absent" && status !== "unmarked")
      return invalid("status_invalid");
    if (method !== "qr" && method !== "manual")
      return invalid("method_invalid");
    const k = markKey(classId, date, studentId);
    if (status === "unmarked") marks.delete(k);
    else marks.set(k, { status, markedAt: new Date().toISOString(), method });
    return buildSheet(classId, date);
  },

  /** Marks every student who has no mark yet as present. Existing marks are kept. */
  markAllPresent(
    classId: string,
    date: string,
  ): AttendanceSheet | Invalid | null {
    if (!classRows.some((c) => c.id === classId)) return null;
    if (!isValidDate(date)) return invalid("date_invalid");
    const now = new Date().toISOString();
    for (const r of roster(classId)) {
      const k = markKey(classId, date, r.id);
      if (!marks.has(k))
        marks.set(k, { status: "present", markedAt: now, method: "manual" });
    }
    return buildSheet(classId, date);
  },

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
    if (input?.consent !== true)
      return { error: "validation", reason: "consent_required" };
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
      consentAt: new Date().toISOString(),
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
    // A pending student must be approved, not "reactivated".
    if (r.enrollment !== "pending")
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
