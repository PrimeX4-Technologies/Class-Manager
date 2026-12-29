"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { useRefreshFees } from "@/features/fees/useRefreshFees";
import { listFees, METHOD_LABEL, recordPayment } from "@/lib/api/fees";
import { CURRENT_MONTH } from "@/lib/dates";
import { formatMonth, formatRs } from "@/lib/format";
import type { FeeRecord, PaymentMethod } from "@/types";

const METHOD_OPTIONS = (Object.keys(METHOD_LABEL) as PaymentMethod[]).map(
  (m) => ({ value: m, label: METHOD_LABEL[m] }),
);
const ERRORS: Record<string, string> = {
  already_paid: "This month is already paid.",
  amount_invalid: "Enter an amount greater than 0.",
  not_billable: "This student is not billed this month.",
};

function Flow({
  record,
  onClose,
}: {
  record?: FeeRecord;
  onClose: () => void;
}) {
  const refresh = useRefreshFees();
  // With no preset record (opened from the dashboard), the teacher picks from this month's unpaid students.
  const unpaid = useQuery({
    queryKey: ["fees", "unpaid-options"],
    queryFn: () =>
      listFees({
        month: CURRENT_MONTH,
        q: "",
        classId: "",
        status: "unpaid",
        page: 1,
        pageSize: 50,
      }),
    enabled: !record,
  });
  const options = (unpaid.data?.items ?? []).map((f) => ({
    value: f.studentId,
    label: `${f.studentName} · ${f.className}`,
  }));

  const [pickedId, setPickedId] = useState("");
  const [amount, setAmount] = useState(record ? String(record.amount) : "");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [errors, setErrors] = useState<{
    student?: string;
    amount?: string;
    form?: string;
  }>({});
  const [paid, setPaid] = useState<FeeRecord | null>(null);

  const studentId = record?.studentId ?? pickedId;
  const picked =
    record ?? unpaid.data?.items.find((f) => f.studentId === pickedId);

  const save = useMutation({
    meta: { success: "Payment recorded." },
    mutationFn: recordPayment,
    onSuccess: (rec) => {
      refresh();
      setPaid(rec);
    },
    onError: (e) =>
      setErrors({
        form:
          ERRORS[e.message] ??
          `Could not save (${e.message}). Please try again.`,
      }),
  });

  function pick(id: string) {
    setPickedId(id);
    const f = unpaid.data?.items.find((x) => x.studentId === id);
    if (f) setAmount(String(f.amount)); // prefill the monthly fee
    setErrors({});
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: typeof errors = {};
    if (!studentId) er.student = "Choose a student.";
    if (!(Number(amount) > 0)) er.amount = ERRORS.amount_invalid;
    setErrors(er);
    if (Object.keys(er).length === 0)
      save.mutate({
        studentId,
        month: record?.month ?? CURRENT_MONTH, // an overdue fee can be from an earlier month
        amount: Number(amount),
        method,
        reference,
      });
  }

  if (paid) {
    return (
      <>
        <ModalHeader title="Payment recorded" onClose={onClose} />
        <ModalBody>
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <CheckCircle2 size={36} className="text-ok" aria-hidden />
            <p className="font-semibold">
              {formatRs(paid.amount)} · {formatMonth(paid.month)}
            </p>
            <p className="text-[13px] text-muted">
              {paid.studentName} · {paid.className}. Receipt {paid.receiptNo}.
              Access is restored right away if the student was locked.
            </p>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button onClick={onClose}>Close</Button>
        </ModalFooter>
      </>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ModalHeader
        title="Record payment"
        description={
          record
            ? `${record.studentName} · ${record.className}`
            : `Fees for ${formatMonth(CURRENT_MONTH)}`
        }
        onClose={onClose}
      />
      <ModalBody>
        {!record && (
          <Field label="Student" htmlFor="pay-student" error={errors.student}>
            <Dropdown
              id="pay-student"
              fullWidth
              value={pickedId}
              onChange={pick}
              options={options}
              placeholder={
                unpaid.isPending
                  ? "Loading…"
                  : options.length
                    ? "Choose a student"
                    : "No unpaid fees"
              }
              invalid={!!errors.student}
              disabled={options.length === 0}
            />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Amount (Rs.)"
            htmlFor="pay-amount"
            error={errors.amount}
            hint={picked ? `Monthly fee ${formatRs(picked.amount)}` : undefined}
          >
            <Input
              id="pay-amount"
              inputMode="decimal"
              value={amount}
              aria-invalid={!!errors.amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="3000"
            />
          </Field>
          <Field label="Method" htmlFor="pay-method">
            <Dropdown
              id="pay-method"
              fullWidth
              value={method}
              onChange={(v) => setMethod(v as PaymentMethod)}
              options={METHOD_OPTIONS}
            />
          </Field>
        </div>
        <Field
          label="Reference (optional)"
          htmlFor="pay-ref"
          hint="Slip or receipt number."
        >
          <Input
            id="pay-ref"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            autoComplete="off"
          />
        </Field>
        {errors.form && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {errors.form}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Record payment"}
        </Button>
      </ModalFooter>
    </form>
  );
}

/** Pass `record` to pay a specific student's fee; omit it to choose a student. */
export function RecordPaymentModal({
  open,
  record,
  onClose,
}: {
  open: boolean;
  record?: FeeRecord;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label="Record payment">
      <Flow record={record} onClose={onClose} />
    </Modal>
  );
}
