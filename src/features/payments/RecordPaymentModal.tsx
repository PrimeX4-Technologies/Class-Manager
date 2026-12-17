"use client";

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
import { DUES, METHOD_OPTIONS, MONTH_OPTIONS } from "@/lib/mock/forms";

type Errors = Partial<Record<"student" | "amount", string>>;

const STUDENT_OPTIONS = DUES.map((d) => ({
  value: d.id,
  label: `${d.name} · ${d.className}`,
}));

function Flow({ onClose }: { onClose: () => void }) {
  const [studentId, setStudentId] = useState("");
  const [month, setMonth] = useState(MONTH_OPTIONS[0].value);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [ref, setRef] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  const student = DUES.find((d) => d.id === studentId);

  function pick(id: string) {
    setStudentId(id);
    const d = DUES.find((x) => x.id === id);
    if (d) setAmount(String(d.fee)); // prefill the monthly fee
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (!student) er.student = "Choose a student.";
    if (!(Number(amount) > 0)) er.amount = "Enter an amount greater than 0.";
    setErrors(er);
    if (Object.keys(er).length === 0) setDone(true);
  }

  if (done && student) {
    return (
      <>
        <ModalHeader title="Payment recorded" onClose={onClose} />
        <ModalBody>
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <CheckCircle2 size={36} className="text-ok" aria-hidden />
            <p className="font-semibold">
              Rs. {Number(amount).toLocaleString("en-LK")} · {month}
            </p>
            <p className="text-[13px] text-muted">
              {student.name} · {student.className}. Access is restored within 60
              seconds if the student was locked.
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
        description="Record a cash or transfer payment for a student."
        onClose={onClose}
      />
      <ModalBody>
        <Field label="Student" htmlFor="pay-student" error={errors.student}>
          <Dropdown
            id="pay-student"
            value={studentId}
            onChange={pick}
            options={STUDENT_OPTIONS}
            placeholder="Choose a student"
            invalid={!!errors.student}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fee month" htmlFor="pay-month">
            <Dropdown
              id="pay-month"
              value={month}
              onChange={setMonth}
              options={MONTH_OPTIONS}
            />
          </Field>
          <Field
            label="Amount (Rs.)"
            htmlFor="pay-amount"
            error={errors.amount}
          >
            <Input
              id="pay-amount"
              inputMode="decimal"
              value={amount}
              aria-invalid={!!errors.amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="3,000"
            />
          </Field>
        </div>
        <Field label="Method" htmlFor="pay-method">
          <Dropdown
            id="pay-method"
            value={method}
            onChange={setMethod}
            options={METHOD_OPTIONS}
          />
        </Field>
        <Field
          label="Reference (optional)"
          htmlFor="pay-ref"
          hint="Slip or receipt number."
        >
          <Input
            id="pay-ref"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            autoComplete="off"
          />
        </Field>
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary">
          Record payment
        </Button>
      </ModalFooter>
    </form>
  );
}

export function RecordPaymentModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label="Record payment">
      <Flow onClose={onClose} />
    </Modal>
  );
}
