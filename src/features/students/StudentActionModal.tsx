"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DetailList } from "@/components/ui/DetailList";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { extendGrace, suspendStudent } from "@/lib/api/students";
import type { Student } from "@/types";
import { AccessPill, FeePill } from "./pills";

export type StudentAction = { kind: "suspend" | "extend"; student: Student };

const DAYS = [3, 7, 14, 30].map((n) => ({
  value: String(n),
  label: `${n} days`,
}));

const accessText = (s: Student) =>
  s.access === "grace"
    ? `Access is now in grace, ${s.graceLeft} days left.`
    : s.access === "locked"
      ? "Access is still locked."
      : "Access is open.";

function Flow({
  action,
  onClose,
}: {
  action: StudentAction;
  onClose: () => void;
}) {
  const { kind, student: s } = action;
  const extend = kind === "extend";
  const reactivate = !extend && s.enrollment === "suspended";
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const qc = useQueryClient();

  const save = useMutation({
    meta: {
      success: (data) => {
        const next = data as Student;
        if (extend) return `Grace extended. ${accessText(next)}`;
        return reactivate
          ? `Student reactivated. ${accessText(next)}`
          : "Student suspended. Access is locked.";
      },
    },
    mutationFn: () =>
      extend
        ? extendGrace(s.id, reason.trim(), Number(days))
        : suspendStudent(s.id, !reactivate),
    onSuccess: () => {
      for (const key of [
        "students",
        "student",
        "fees",
        "classes",
        "attendance",
        "messages",
      ])
        qc.invalidateQueries({ queryKey: [key] });
      onClose();
    },
    onError: (e) =>
      setError(`Could not save (${e.message}). Please try again.`),
  });

  const title = extend
    ? "Extend grace period"
    : reactivate
      ? "Reactivate student"
      : "Suspend student";

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (extend && !reason.trim()) return setError("Enter a reason.");
        setError("");
        save.mutate();
      }}
    >
      <ModalHeader
        title={title}
        description={`${s.name} · ${s.id}`}
        onClose={onClose}
      />
      <ModalBody>
        <div className="-mx-4 -mt-4 border-b border-line">
          <DetailList
            rows={[
              ["Class", s.className],
              ["Guardian", `${s.guardianName} · ${s.guardianPhone}`],
              ["Fees", <FeePill key="f" s={s} />],
              ["Current access", <AccessPill key="a" s={s} />],
            ]}
          />
        </div>
        {extend ? (
          <>
            <Field label="Extend by" htmlFor="sa-days">
              <Dropdown
                id="sa-days"
                fullWidth
                value={days}
                onChange={setDays}
                options={DAYS}
              />
            </Field>
            <Field label="Reason" htmlFor="sa-reason" hint="Required.">
              <Input
                id="sa-reason"
                value={reason}
                autoComplete="off"
                placeholder="e.g. Parent will pay on Friday"
                onChange={(e) => {
                  setReason(e.target.value);
                  setError("");
                }}
              />
            </Field>
          </>
        ) : (
          <p className="text-[13px]">
            {reactivate
              ? "The student becomes active again. Access then depends on their fee status."
              : "Access will be locked until you reactivate this student."}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          type="submit"
          variant={extend || reactivate ? "primary" : "danger"}
          disabled={save.isPending}
        >
          {save.isPending ? "Saving…" : title}
        </Button>
      </ModalFooter>
    </form>
  );
}

export function StudentActionModal({
  action,
  onClose,
}: {
  action: StudentAction | null;
  onClose: () => void;
}) {
  return (
    <Modal open={!!action} onClose={onClose} label="Student action">
      {action && <Flow action={action} onClose={onClose} />}
    </Modal>
  );
}
