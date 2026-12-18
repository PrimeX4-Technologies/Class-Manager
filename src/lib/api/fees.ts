import type {
  FeeList,
  FeeRecord,
  PaymentMethod,
  RecordPaymentInput,
} from "@/types";
import { api } from "./client";

export interface FeeQuery {
  month: string;
  q: string;
  classId: string;
  status: string;
  page: number;
  pageSize: number;
}

export const listFees = (p: FeeQuery) => {
  const qs = new URLSearchParams({
    month: p.month,
    page: String(p.page),
    pageSize: String(p.pageSize),
  });
  if (p.q) qs.set("q", p.q);
  if (p.classId) qs.set("class", p.classId);
  if (p.status) qs.set("status", p.status);
  return api<FeeList>(`/api/fees?${qs}`);
};

export const recordPayment = (input: RecordPaymentInput) =>
  api<FeeRecord>("/api/fees/payments", {
    method: "POST",
    body: JSON.stringify(input),
  });
export const uploadSlip = (input: {
  studentId: string;
  month: string;
  fileName: string;
}) =>
  api<FeeRecord>("/api/fees/slips", {
    method: "POST",
    body: JSON.stringify(input),
  });
export const reviewSlip = (input: {
  studentId: string;
  month: string;
  decision: "approve" | "reject";
  reason?: string;
}) =>
  api<FeeRecord>("/api/fees/slips/review", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank: "Bank transfer",
  online: "Online payment",
};
