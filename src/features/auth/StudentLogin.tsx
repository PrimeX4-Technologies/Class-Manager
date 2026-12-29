"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { requestStudentOtp, verifyStudentOtp } from "@/lib/api/me";
import { useAuth } from "./AuthProvider";

const REQUEST_ERRORS: Record<string, string> = {
  not_found: "We could not find that student ID. Check it and try again.",
  id_required: "Enter your student ID.",
  pending_approval:
    "Your registration is waiting for the teacher's approval. You can sign in once it is approved.",
};

/** Student sign-in (SRS FR-S1): student ID, then a code sent to the guardian's phone. No password. */
export function StudentLogin() {
  const router = useRouter();
  const { login } = useAuth();
  const [step, setStep] = useState<"id" | "otp">("id");
  const [studentId, setStudentId] = useState("");
  const [mask, setMask] = useState("");
  const [code, setCode] = useState("");
  const [resent, setResent] = useState(false);
  const [error, setError] = useState("");

  const request = useMutation({
    meta: { success: "Code sent to the guardian’s phone.", error: false },
    mutationFn: requestStudentOtp,
    onSuccess: (r) => {
      setMask(r.phoneMask);
      setStep("otp");
      setError("");
    },
    onError: (e) =>
      setError(
        REQUEST_ERRORS[e.message] ??
          "Could not send the code. Please try again.",
      ),
  });
  const verify = useMutation({
    meta: { success: "Signed in.", error: false },
    mutationFn: verifyStudentOtp,
    onSuccess: (r) => {
      login({ name: r.name, role: "student", studentId: r.studentId });
      router.replace("/student");
    },
    onError: (e) =>
      setError(
        e.message === "invalid_code"
          ? "Enter the 6-digit code."
          : "Could not sign in. Please try again.",
      ),
  });

  const id = studentId.trim().toUpperCase();

  function sendCode(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return setError(REQUEST_ERRORS.id_required);
    setError("");
    request.mutate(id);
  }
  function checkCode(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code.");
    setError("");
    verify.mutate({ studentId: id, code });
  }

  const errorBox = error && (
    <p
      role="alert"
      className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
    >
      {error}
    </p>
  );

  if (step === "id")
    return (
      <form onSubmit={sendCode} noValidate className="space-y-4">
        {errorBox}
        <Field
          label="Student ID"
          htmlFor="stu-id"
          hint="Printed on your QR card, e.g. TCM-00124."
        >
          <Input
            id="stu-id"
            value={studentId}
            autoCapitalize="characters"
            autoComplete="username"
            placeholder="TCM-00124"
            onChange={(e) => {
              setStudentId(e.target.value);
              setError("");
            }}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          className="w-full min-h-11"
          disabled={request.isPending}
        >
          {request.isPending ? "Sending…" : "Send code"}
        </Button>
        <p className="text-xs text-muted">
          We send a 6-digit code to your guardian&rsquo;s phone. There is no
          password.
        </p>
      </form>
    );

  return (
    <form onSubmit={checkCode} noValidate className="space-y-4">
      {errorBox}
      <p className="text-[13px] text-muted">
        Code sent to your guardian&rsquo;s phone {mask} for{" "}
        <span className="font-semibold text-ink">{id}</span>. Demo: any 6 digits
        works.
      </p>
      <Field label="Verification code" htmlFor="stu-code">
        <Input
          id="stu-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          placeholder="••••••"
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, ""));
            setError("");
          }}
        />
      </Field>
      <Button
        type="submit"
        variant="primary"
        className="w-full min-h-11"
        disabled={verify.isPending}
      >
        {verify.isPending ? "Signing in…" : "Sign in"}
      </Button>
      <div className="flex items-center justify-between text-[13px] font-semibold text-brand-dark">
        <button
          type="button"
          onClick={() => {
            setResent(true);
            request.mutate(id);
          }}
        >
          {resent ? "Code resent" : "Resend code"}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep("id");
            setCode("");
            setError("");
            setResent(false);
          }}
        >
          Use a different ID
        </button>
      </div>
    </form>
  );
}
