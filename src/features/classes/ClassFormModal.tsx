"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { createClass, updateClass } from "@/lib/api/classes";
import { cn } from "@/lib/cn";
import {
  WEEKDAYS,
  type ClassItem,
  type NewClassInput,
  type Weekday,
} from "@/types";

type Errors = Partial<
  Record<"name" | "days" | "time" | "fee" | "grace" | "form", string>
>;

const SERVER_MESSAGES: Record<string, string> = {
  name_required: "Enter a class name.",
  name_taken: "A class with this name already exists.",
  days_required: "Choose at least one day.",
  time_invalid: "Enter a start and end time.",
  time_order: "The end time must be after the start time.",
  fee_invalid: "Enter a monthly fee greater than 0.",
  grace_invalid: "Grace period must be a whole number from 0 to 30.",
};

function Flow({ cls, onClose }: { cls?: ClassItem; onClose: () => void }) {
  const [name, setName] = useState(cls?.name ?? "");
  const [days, setDays] = useState<Weekday[]>(cls?.days ?? []);
  const [start, setStart] = useState(cls?.startTime ?? "16:00");
  const [end, setEnd] = useState(cls?.endTime ?? "17:30");
  const [room, setRoom] = useState(cls?.room ?? "");
  const [fee, setFee] = useState(cls ? String(cls.monthlyFee) : "");
  const [grace, setGrace] = useState(cls ? String(cls.graceDays) : "7");
  const [errors, setErrors] = useState<Errors>({});

  const qc = useQueryClient();
  const save = useMutation({
    meta: { success: cls ? "Class updated." : "Class added." },
    mutationFn: (input: NewClassInput) =>
      cls ? updateClass(cls.id, input) : createClass(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      qc.invalidateQueries({ queryKey: ["class"] });
      qc.invalidateQueries({ queryKey: ["students"] });
      onClose();
    },
    onError: (e) =>
      setErrors({
        form:
          SERVER_MESSAGES[e.message] ??
          `Could not save (${e.message}). Please try again.`,
      }),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (!name.trim()) er.name = SERVER_MESSAGES.name_required;
    if (days.length === 0) er.days = SERVER_MESSAGES.days_required;
    if (!start || !end) er.time = SERVER_MESSAGES.time_invalid;
    else if (end <= start) er.time = SERVER_MESSAGES.time_order;
    if (!(Number(fee) > 0)) er.fee = SERVER_MESSAGES.fee_invalid;
    const g = Number(grace);
    if (grace === "" || !Number.isInteger(g) || g < 0 || g > 30)
      er.grace = SERVER_MESSAGES.grace_invalid;
    setErrors(er);
    if (Object.keys(er).length) return;
    save.mutate({
      name: name.trim(),
      days: WEEKDAYS.filter((d) => days.includes(d)),
      startTime: start,
      endTime: end,
      room: room.trim(),
      monthlyFee: Number(fee),
      graceDays: g,
    });
  }

  const toggle = (d: Weekday) =>
    setDays((cur) =>
      cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d],
    );

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ModalHeader
        title={cls ? "Edit class" : "Add class"}
        description={
          cls ? cls.name : "Set the schedule, monthly fee and grace period."
        }
        onClose={onClose}
      />
      <ModalBody>
        <Field label="Class name" htmlFor="cl-name" error={errors.name}>
          <Input
            id="cl-name"
            value={name}
            aria-invalid={!!errors.name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Grade 8 Maths"
            autoComplete="off"
          />
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Days</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(d)}
                  className={cn(
                    "min-h-10 min-w-12 rounded-lg border px-2.5 text-[13px] font-semibold",
                    on
                      ? "border-brand bg-brand-soft text-brand-dark"
                      : "border-line bg-surface text-muted hover:bg-hover",
                  )}
                >
                  {d}
                </button>
              );
            })}
          </div>
          {errors.days && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {errors.days}
            </p>
          )}
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Start time" htmlFor="cl-start" error={errors.time}>
            <Input
              id="cl-start"
              type="time"
              value={start}
              aria-invalid={!!errors.time}
              onChange={(e) => setStart(e.target.value)}
            />
          </Field>
          <Field label="End time" htmlFor="cl-end">
            <Input
              id="cl-end"
              type="time"
              value={end}
              aria-invalid={!!errors.time}
              onChange={(e) => setEnd(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Room (optional)" htmlFor="cl-room">
          <Input
            id="cl-room"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="e.g. Hall A"
            autoComplete="off"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Monthly fee (Rs.)" htmlFor="cl-fee" error={errors.fee}>
            <Input
              id="cl-fee"
              inputMode="numeric"
              value={fee}
              aria-invalid={!!errors.fee}
              onChange={(e) => setFee(e.target.value.replace(/\D/g, ""))}
              placeholder="3000"
            />
          </Field>
          <Field
            label="Grace period (days)"
            htmlFor="cl-grace"
            error={errors.grace}
            hint="Access locks after this many days overdue."
          >
            <Input
              id="cl-grace"
              inputMode="numeric"
              value={grace}
              aria-invalid={!!errors.grace}
              onChange={(e) => setGrace(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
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
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </ModalFooter>
    </form>
  );
}

/** Pass `cls` to edit an existing class; omit it to add a new one. */
export function ClassFormModal({
  open,
  cls,
  onClose,
}: {
  open: boolean;
  cls?: ClassItem;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      label={cls ? "Edit class" : "Add class"}
    >
      <Flow cls={cls} onClose={onClose} />
    </Modal>
  );
}
