"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { createStudent } from "@/lib/api/students";
import { CLASS_OPTIONS, EXISTING_STUDENTS } from "@/lib/mock/forms";

const PHONE = /^(?:\+94|0)7\d{8}$/;

type Step = "details" | "otp" | "done";
type Errors = Partial<
  Record<"name" | "cls" | "guardian" | "phone" | "consent" | "otp", string>
>;

function Flow({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [cls, setCls] = useState("");
  const [guardian, setGuardian] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [otp, setOtp] = useState("");
  const [resent, setResent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: createStudent,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      setStep("done");
    },
    onError: (e) =>
      setErrors({ otp: `Could not submit (${e.message}). Please try again.` }),
  });
  const className = CLASS_OPTIONS.find((c) => c.value === cls)?.label ?? "";

  const duplicate = EXISTING_STUDENTS.some(
    (s) => s.toLowerCase() === name.trim().toLowerCase(),
  );
  const cleanPhone = phone.replace(/[\s-]/g, "");

  function sendOtp(e: React.FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (!name.trim()) er.name = "Enter the student’s full name.";
    if (!cls) er.cls = "Choose a class.";
    if (!guardian.trim()) er.guardian = "Enter the guardian’s name.";
    if (!PHONE.test(cleanPhone))
      er.phone = "Use a Sri Lankan mobile number, e.g. 077 123 4567.";
    if (!consent) er.consent = "Guardian consent is required.";
    setErrors(er);
    if (Object.keys(er).length === 0) setStep("otp");
  }

  function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp))
      return setErrors({ otp: "Enter the 6-digit code." });
    setErrors({});
    create.mutate({
      name: name.trim(),
      classId: cls,
      guardianName: guardian.trim(),
      guardianPhone: cleanPhone,
    });
  }

  if (step === "done") {
    return (
      <>
        <ModalHeader title="Student sent for approval" onClose={onClose} />
        <ModalBody>
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <CheckCircle2 size={36} className="text-ok" aria-hidden />
            <p className="font-semibold">
              {name.trim()} · {className}
            </p>
            <p className="text-[13px] text-muted">
              Guardian phone verified. The student appears under Pending
              approval until you approve them.
            </p>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button onClick={onClose}>Close</Button>
        </ModalFooter>
      </>
    );
  }

  if (step === "otp") {
    return (
      <form
        onSubmit={verify}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
      >
        <ModalHeader
          title="Verify guardian phone"
          description={`We sent a 6-digit code to ${cleanPhone}.`}
          onClose={onClose}
        />
        <ModalBody>
          {duplicate && (
            <p className="rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn">
              A student with this name already exists. You can continue or go
              back to review.
            </p>
          )}
          <Field
            label="Verification code"
            htmlFor="otp"
            error={errors.otp}
            hint="Demo: any 6 digits works."
          >
            <Input
              id="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              aria-invalid={!!errors.otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
            />
          </Field>
          <button
            type="button"
            className="text-[13px] font-semibold text-brand-dark"
            onClick={() => setResent(true)}
          >
            {resent ? "Code resent" : "Resend code"}
          </button>
        </ModalBody>
        <ModalFooter>
          <Button onClick={() => setStep("details")}>Back</Button>
          <Button type="submit" variant="primary" disabled={create.isPending}>
            {create.isPending ? "Submitting…" : "Verify and submit"}
          </Button>
        </ModalFooter>
      </form>
    );
  }

  return (
    <form
      onSubmit={sendOtp}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <ModalHeader
        title="Add student"
        description="Only name, class and guardian phone are collected."
        onClose={onClose}
      />
      <ModalBody>
        {duplicate && (
          <p className="rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn">
            A student with this name already exists. You can still continue.
          </p>
        )}
        <Field label="Student full name" htmlFor="st-name" error={errors.name}>
          <Input
            id="st-name"
            value={name}
            aria-invalid={!!errors.name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field label="Class" htmlFor="st-class" error={errors.cls}>
          <Dropdown
            id="st-class"
            value={cls}
            onChange={setCls}
            options={CLASS_OPTIONS}
            placeholder="Choose a class"
            invalid={!!errors.cls}
          />
        </Field>
        <Field
          label="Guardian name"
          htmlFor="st-guardian"
          error={errors.guardian}
        >
          <Input
            id="st-guardian"
            value={guardian}
            aria-invalid={!!errors.guardian}
            onChange={(e) => setGuardian(e.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field label="Guardian phone" htmlFor="st-phone" error={errors.phone}>
          <Input
            id="st-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            aria-invalid={!!errors.phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="077 123 4567"
          />
        </Field>
        <div>
          <label className="flex items-start gap-2 text-[13px]">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-brand"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            Guardian consents to storing this student’s data (PDPA).
          </label>
          {errors.consent && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {errors.consent}
            </p>
          )}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary">
          Send OTP
        </Button>
      </ModalFooter>
    </form>
  );
}

export function AddStudentModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label="Add student">
      <Flow onClose={onClose} />
    </Modal>
  );
}
