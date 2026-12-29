"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { checkDuplicate, createStudent } from "@/lib/api/students";
import { useClassOptions } from "@/features/classes/useClasses";

const PHONE = /^(?:\+94|0)7\d{8}$/;

type OtpState = "idle" | "sent" | "verified";
type Errors = Partial<
  Record<
    "name" | "cls" | "guardian" | "phone" | "otp" | "consent" | "form",
    string
  >
>;

function Flow({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [cls, setCls] = useState("");
  const [guardian, setGuardian] = useState("");
  const [phone, setPhone] = useState("");
  const [otpState, setOtpState] = useState<OtpState>("idle");
  const [otp, setOtp] = useState("");
  const [resent, setResent] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  const qc = useQueryClient();
  const classOptions = useClassOptions();
  const create = useMutation({
    meta: { success: "Student added. Waiting for approval." },
    mutationFn: createStudent,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      setDone(true);
    },
    onError: (e) =>
      setErrors({ form: `Could not save (${e.message}). Please try again.` }),
  });

  const cleanPhone = phone.replace(/[\s-]/g, "");
  const duplicate = useQuery({
    queryKey: ["students", "duplicate", name.trim(), cleanPhone],
    queryFn: () => checkDuplicate(name.trim(), cleanPhone),
    enabled: !!name.trim() && PHONE.test(cleanPhone),
  }).data?.duplicate;
  const className = classOptions.find((c) => c.value === cls)?.label ?? "";

  function changePhone(v: string) {
    setPhone(v);
    if (otpState !== "idle") {
      setOtpState("idle"); // a changed number must be verified again
      setOtp("");
      setResent(false);
    }
  }

  function sendOtp() {
    if (!PHONE.test(cleanPhone))
      return setErrors((e) => ({
        ...e,
        phone: "Use a Sri Lankan mobile number, e.g. 077 123 4567.",
      }));
    setErrors((e) => ({ ...e, phone: undefined, otp: undefined }));
    setOtpState("sent");
  }

  function verifyOtp() {
    if (!/^\d{6}$/.test(otp))
      return setErrors((e) => ({ ...e, otp: "Enter the 6-digit code." }));
    setErrors((e) => ({ ...e, otp: undefined, phone: undefined }));
    setOtpState("verified");
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (!name.trim()) er.name = "Enter the student’s full name.";
    if (!cls) er.cls = "Choose a class.";
    if (!guardian.trim()) er.guardian = "Enter the guardian’s name.";
    if (otpState !== "verified")
      er.phone = PHONE.test(cleanPhone)
        ? "Verify the guardian phone with an OTP first."
        : "Use a Sri Lankan mobile number, e.g. 077 123 4567.";
    if (!consent) er.consent = "Guardian consent is required.";
    setErrors(er);
    if (Object.keys(er).length === 0)
      create.mutate({
        name: name.trim(),
        classId: cls,
        guardianName: guardian.trim(),
        guardianPhone: cleanPhone,
        consent,
      });
  }

  if (done) {
    return (
      <>
        <ModalHeader title="Student saved" onClose={onClose} />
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

  return (
    <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
      <ModalHeader
        title="Add student"
        description="Only name, class and guardian phone are collected."
        onClose={onClose}
      />
      <ModalBody>
        {duplicate && (
          <p className="rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn">
            A student with this name and guardian phone already exists. You can
            still continue.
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
            fullWidth
            value={cls}
            onChange={setCls}
            options={classOptions}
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

        <div>
          <Field label="Guardian phone" htmlFor="st-phone" error={errors.phone}>
            <Input
              id="st-phone"
              type="tel"
              inputMode="tel"
              value={phone}
              aria-invalid={!!errors.phone}
              onChange={(e) => changePhone(e.target.value)}
              placeholder="077 123 4567"
            />
          </Field>

          {otpState === "idle" && (
            <Button className="mt-2" onClick={sendOtp}>
              Send OTP
            </Button>
          )}

          {otpState === "sent" && (
            <div className="mt-2 space-y-2 rounded-lg border border-line bg-hover p-3">
              <Field
                label="Verification code"
                htmlFor="otp"
                error={errors.otp}
                hint={`Code sent to ${cleanPhone}. Demo: any 6 digits works.`}
              >
                <div className="flex gap-2">
                  <Input
                    id="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    aria-invalid={!!errors.otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault(); // Enter verifies the code; it must not save the form
                        verifyOtp();
                      }
                    }}
                    placeholder="••••••"
                  />
                  <Button variant="primary" onClick={verifyOtp}>
                    Verify
                  </Button>
                </div>
              </Field>
              <button
                type="button"
                className="text-[13px] font-semibold text-brand-dark"
                onClick={() => setResent(true)}
              >
                {resent ? "Code resent" : "Resend code"}
              </button>
            </div>
          )}

          {otpState === "verified" && (
            <p className="mt-2 text-[13px] font-semibold text-ok">
              ✓ Phone verified
            </p>
          )}
        </div>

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
        <Button type="submit" variant="primary" disabled={create.isPending}>
          {create.isPending ? "Saving…" : "Save"}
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
