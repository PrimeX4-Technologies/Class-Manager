import type { FeeRecord } from "@/types";

/** Made-up receipt used only for the live preview on the Settings page. */
export const SAMPLE_RECEIPT: FeeRecord = {
  id: "2026-12|TCM-00124",
  studentId: "TCM-00124",
  studentName: "Kavindu Perera",
  classId: "grade-10-maths",
  className: "Grade 10 Maths",
  month: "2026-12",
  amount: 3000,
  dueDate: "2026-12-01",
  status: "paid",
  days: null,
  paidOn: "2026-12-01",
  method: "cash",
  reference: "",
  receiptNo: "RCP-202612-0001",
  slip: {
    status: "none",
    fileName: null,
    uploadedAt: null,
    rejectReason: null,
  },
  access: "open",
  graceLeft: null,
};
