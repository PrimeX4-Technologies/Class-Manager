"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, Link2, Play, Type, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, inputClass } from "@/components/ui/Field";
import { ModalBody } from "@/components/ui/Modal";
import { useClassOptions } from "@/features/classes/useClasses";
import { saveMaterial } from "@/lib/api/materials";
import { TODAY_ISO, addDays } from "@/lib/dates";
import type { Material, MaterialKind, MaterialStatus } from "@/types/materials";

const KINDS: {
  id: MaterialKind;
  short: string;
  icon: typeof FileText;
  label: string;
}[] = [
  { id: "note", short: "Note", icon: FileText, label: "Note" },
  { id: "video", short: "Video", icon: Play, label: "Video link" },
  { id: "link", short: "Link", icon: Link2, label: "Link" },
  { id: "text", short: "Text", icon: Type, label: "Text" },
];
const PUBLISH: [MaterialStatus, string, string][] = [
  ["published", "Publish now", "Visible immediately"],
  ["scheduled", "Schedule", "Choose a date"],
  ["draft", "Save draft", "Hidden from students"],
];
const ERRORS: Record<string, string> = {
  title_required: "Enter a title.",
  class_required: "Choose a class.",
  content_required: "Add the file, link or text.",
  url_invalid: "Enter a link starting with https://",
  date_invalid: "Choose a future date.",
};

export function MaterialForm({
  item,
  draftOnly,
  onClose,
}: {
  item?: Material;
  draftOnly: boolean;
  onClose: () => void;
}) {
  const classes = useClassOptions();
  const qc = useQueryClient();
  const [f, setF] = useState({
    kind: item?.kind ?? ("note" as MaterialKind),
    title: item?.title ?? "",
    classId: item?.classId ?? "",
    topic: item?.topic ?? "",
    description: item?.description ?? "",
    content: item?.content ?? "",
    sizeKb: item?.sizeKb ?? null,
    status:
      item?.status ?? ((draftOnly ? "draft" : "published") as MaterialStatus),
    publishOn: item?.publishOn ?? null,
  });
  const set = (patch: Partial<typeof f>) => {
    setF((cur) => ({ ...cur, ...patch }));
    setError("");
  };
  const [error, setError] = useState("");
  const save = useMutation({
    meta: { success: "Material saved.", error: false },
    mutationFn: () => saveMaterial(f, item?.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials"] });
      onClose();
    },
    onError: (e) =>
      setError(ERRORS[e.message] ?? "Could not save. Please try again."),
  });

  function pickFile(file?: File) {
    if (!file) return;
    if (!/^(application\/pdf|image\/(png|jpeg))$/.test(file.type))
      return setError("Choose a PDF, PNG or JPG.");
    if (file.size > 25 * 1024 * 1024)
      return setError("The file must be 25 MB or smaller.");
    set({ content: file.name, sizeKb: Math.ceil(file.size / 1024) });
  }

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div
        aria-hidden
        className="mx-auto mt-2 h-1 w-10 rounded-full bg-line md:hidden"
      />
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <p className="text-xs text-muted">
            {draftOnly ? "Assistant" : "Teacher"} / Upload material
          </p>
          <h2 className="text-base font-bold">
            {item ? "Edit material" : "Upload material"}
          </h2>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-hover"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <div
        role="group"
        aria-label="Material type"
        className="grid grid-cols-4 border-b border-line"
      >
        {KINDS.map(({ id, short, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={f.kind === id}
            onClick={() =>
              f.kind !== id && set({ kind: id, content: "", sizeKb: null })
            }
            className={`flex min-h-11 items-center justify-center gap-1.5 border-b-2 text-[13px] font-semibold ${f.kind === id ? "border-brand text-brand-dark" : "border-transparent text-muted"}`}
          >
            <Icon size={14} aria-hidden />
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>
      <ModalBody>
        <Field label="Title *" htmlFor="m-title">
          <Input
            id="m-title"
            value={f.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class *" htmlFor="m-class">
            <Dropdown
              id="m-class"
              fullWidth
              value={f.classId}
              options={classes}
              placeholder="Choose a class"
              onChange={(classId) => set({ classId })}
            />
          </Field>
          <Field label="Topic" htmlFor="m-topic">
            <Input
              id="m-topic"
              value={f.topic}
              onChange={(e) => set({ topic: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Description" htmlFor="m-desc">
          <textarea
            id="m-desc"
            rows={2}
            className={`${inputClass} py-2`}
            value={f.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </Field>
        {f.kind === "note" ? (
          <div>
            <div className="mb-1.5 flex justify-between text-[13px]">
              <span className="font-semibold">PDF or image *</span>
              <span className="text-muted">Max 25 MB</span>
            </div>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-hover p-3 focus-within:border-brand">
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-dark"
              >
                <FileText size={16} />
              </span>
              <span className="min-w-0 flex-1 text-[13px]">
                <span className="block break-all font-semibold">
                  {f.content || "No file chosen"}
                </span>
                <span className="block text-xs text-muted">
                  {f.content
                    ? `${f.sizeKb ?? "–"} KB · Ready`
                    : "PDF, PNG or JPG"}
                </span>
              </span>
              <span className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px] font-semibold">
                {f.content ? "Replace" : "Choose"}
              </span>
              <input
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
            </label>
          </div>
        ) : f.kind === "text" ? (
          <Field label="Text" htmlFor="m-text">
            <textarea
              id="m-text"
              rows={5}
              className={`${inputClass} py-2`}
              value={f.content}
              onChange={(e) => set({ content: e.target.value })}
            />
          </Field>
        ) : (
          <Field
            label="Link"
            htmlFor="m-url"
            hint={
              f.kind === "video"
                ? "Anyone who has this video link may be able to share it."
                : undefined
            }
          >
            <Input
              id="m-url"
              type="url"
              placeholder="https://"
              value={f.content}
              onChange={(e) => set({ content: e.target.value })}
            />
          </Field>
        )}
        {draftOnly ? (
          <p className="rounded-lg bg-brand-soft px-3 py-2 text-[13px]">
            Saved as a draft. Only the teacher can publish it.
          </p>
        ) : (
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-semibold">
              Publishing
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {PUBLISH.map(([value, label, hint]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer gap-2 rounded-lg border p-2.5 ${f.status === value ? "border-brand bg-brand-soft" : "border-line"}`}
                >
                  <input
                    type="radio"
                    name="m-status"
                    className="accent-brand"
                    checked={f.status === value}
                    onChange={() => set({ status: value })}
                  />
                  <span className="text-[13px] font-semibold">
                    {label}
                    <span className="hidden text-xs font-normal text-muted sm:block">
                      {hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {f.status === "scheduled" && (
              <Input
                type="date"
                aria-label="Publish date"
                className="mt-2"
                min={addDays(TODAY_ISO, 1)}
                value={f.publishOn ?? ""}
                onChange={(e) => set({ publishOn: e.target.value })}
              />
            )}
          </fieldset>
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
      <div className="grid grid-cols-2 gap-2 border-t border-line p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex sm:justify-end">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {f.status === "published"
            ? "Publish"
            : f.status === "draft"
              ? "Save draft"
              : "Schedule"}
        </Button>
      </div>
    </form>
  );
}
