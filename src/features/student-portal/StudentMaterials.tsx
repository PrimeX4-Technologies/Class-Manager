"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Link2,
  Lock,
  Play,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { getMyMaterials } from "@/lib/api/my-materials";
import { TODAY_ISO, addDays } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import type { Material } from "@/types/materials";

const ICON = { note: FileText, text: FileText, video: Play, link: Link2 };
const OPEN = {
  note: "Download",
  text: "Read",
  video: "Open video",
  link: "Open link",
};
/** "PDF · 1.8 MB · 16 Dec 2026" */
export function materialMeta(m: Material) {
  const kind =
    m.kind === "note"
      ? m.content.toLowerCase().endsWith(".pdf")
        ? "PDF"
        : "Image"
      : { video: "Video link", link: "Link", text: "Text" }[m.kind];
  const size = m.sizeKb
    ? m.sizeKb >= 1024
      ? `${(m.sizeKb / 1024).toFixed(1)} MB`
      : `${m.sizeKb} KB`
    : "";
  return [kind, size, formatDate(m.updatedAt)].filter(Boolean).join(" · ");
}
const BLOCKED: Record<string, string> = {
  overdue:
    "Your grace period has ended. Ask your guardian to pay the class fee or send the bank slip to your teacher.",
  suspended:
    "Your teacher has paused your access. Please speak to your teacher.",
  not_enrolled: "Your registration is waiting for the teacher's approval.",
};

export function StudentMaterials() {
  const { session } = useAuth();
  const id = session?.studentId;
  const query = useQuery({
    queryKey: ["me", id, "materials"],
    queryFn: () => getMyMaterials(id!),
    enabled: !!id,
    staleTime: 0, // access can change at any time
  });
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState<Material | null>(null);
  const [dates, setDates] = useState(false);

  if (query.isError) {
    const reason =
      query.error instanceof ApiError && query.error.status === 403
        ? query.error.body.reason
        : null;
    if (reason)
      return (
        <Card className="space-y-3 p-8 text-center" role="alert">
          <Lock size={24} aria-hidden className="mx-auto text-danger" />
          <h2 className="text-base font-bold">Class materials are locked</h2>
          <p className="text-[13px] text-muted">{BLOCKED[reason]}</p>
          {reason === "overdue" && (
            <Link href="/student/fees" className={buttonClass("secondary")}>
              View fees
            </Link>
          )}
        </Card>
      );
    return (
      <Card className="p-8 text-center" role="alert">
        <p className="font-semibold">Could not load materials.</p>
        <Button className="mt-3" onClick={() => query.refetch()}>
          Retry
        </Button>
      </Card>
    );
  }
  if (query.isPending)
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-line bg-surface"
      />
    );

  const { items, className, graceLeft } = query.data;
  const topics = [...new Set(items.map((m) => m.topic).filter(Boolean))];
  const found = items.filter(
    (m) =>
      m.title.toLowerCase().includes(q.trim().toLowerCase()) &&
      (topic === "all" || m.topic === topic) &&
      (!from || m.updatedAt >= from) &&
      (!to || m.updatedAt <= to),
  );
  const isUrl = open?.kind === "video" || open?.kind === "link";

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase text-brand-dark">
          {className}
        </p>
        <h2 className="text-2xl font-bold">Materials</h2>
        <p className="text-[13px] text-muted">
          <span className="md:hidden">
            {session?.name} · Files and recordings
          </span>
          <span className="hidden md:inline">
            Files, links and lesson recordings shared by your teacher.
          </span>
        </p>
      </div>

      {graceLeft !== null && (
        <div
          role="status"
          className="rounded-xl bg-warn-soft px-4 py-3 text-[13px] text-warn"
        >
          <div className="flex flex-wrap justify-between gap-2 font-bold">
            <span>Learning access</span>
            <span>
              ● Grace · {graceLeft} {graceLeft === 1 ? "day" : "days"} left
            </span>
          </div>
          <p className="mt-1">
            Access is available through{" "}
            {formatDate(addDays(TODAY_ISO, graceLeft))}. Check{" "}
            <Link href="/student/fees" className="font-semibold underline">
              Fees
            </Link>{" "}
            to avoid an interruption.
          </p>
        </div>
      )}

      <Card className="grid grid-cols-2 gap-2 p-3 md:flex md:flex-wrap md:items-center">
        <input
          type="search"
          aria-label="Search materials"
          placeholder="Search materials..."
          className={`${inputClass} col-span-2 md:!w-60`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Dropdown
          id="sm-topic"
          fullWidth
          className="md:!w-40"
          aria-label="Topic"
          value={topic}
          onChange={setTopic}
          options={[
            { value: "all", label: "All topics" },
            ...topics.map((t) => ({ value: t, label: t })),
          ]}
        />
        <Button aria-expanded={dates} onClick={() => setDates((d) => !d)}>
          <CalendarDays size={15} aria-hidden /> Date range
        </Button>
        {(
          [
            ["From", from, setFrom],
            ["To", to, setTo],
          ] as const
        ).map(([label, value, set]) => (
          <label
            key={label}
            className={`${dates ? "flex" : "hidden"} col-span-2 items-center gap-1.5 text-[13px] text-muted`}
          >
            {label}
            <input
              type="date"
              className={`${inputClass} !w-40`}
              value={value}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        ))}
      </Card>

      <Card>
        <CardHeader
          title="Class resources"
          hint={`${found.length} ${found.length === 1 ? "resource" : "resources"} · newest first`}
        />
        {found.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            {items.length
              ? "No materials match your search."
              : "Nothing has been published yet."}
          </p>
        ) : (
          <ul className="px-4">
            {found.map((m) => {
              const Icon = ICON[m.kind];
              return (
                <li
                  key={m.id}
                  className="flex items-center gap-3 border-b border-line py-3 last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => setOpen(m)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      aria-hidden
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-dark"
                    >
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-[13px] font-semibold">
                        {m.title}
                      </span>
                      <span className="block text-xs text-muted">
                        {materialMeta(m)}
                      </span>
                    </span>
                    <ChevronRight
                      size={16}
                      aria-hidden
                      className="shrink-0 text-brand-dark md:hidden"
                    />
                  </button>
                  <Button
                    size="sm"
                    className="!hidden md:!inline-flex"
                    aria-label={`${OPEN[m.kind]}: ${m.title}`}
                    onClick={() => setOpen(m)}
                  >
                    {OPEN[m.kind]}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal open={!!open} onClose={() => setOpen(null)} label="Material">
        {open && (
          <>
            <ModalHeader title={open.title} onClose={() => setOpen(null)} />
            <ModalBody>
              <p className="whitespace-pre-wrap break-words text-[13px]">
                {isUrl
                  ? "You are opening an external site."
                  : open.kind === "text"
                    ? open.content
                    : "File download will work once file storage is connected."}
              </p>
            </ModalBody>
            <ModalFooter>
              <Button onClick={() => setOpen(null)}>Close</Button>
              {isUrl && open.content.startsWith("https://") && (
                <a
                  href={open.content}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("primary")}
                  onClick={() => setOpen(null)}
                >
                  {OPEN[open.kind]}
                </a>
              )}
            </ModalFooter>
          </>
        )}
      </Modal>
    </div>
  );
}
