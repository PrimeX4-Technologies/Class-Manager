"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Link2,
  Play,
  Plus,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { useClassOptions } from "@/features/classes/useClasses";
import { listMaterials } from "@/lib/api/materials";
import { formatDate } from "@/lib/format";
import type { Material } from "@/types/materials";
import { MaterialForm } from "./MaterialModal";

const PILL = {
  published: ["ok", "Published"],
  scheduled: ["warn", "Scheduled"],
  draft: ["neutral", "Draft"],
} as const;
const meta = (m: Material) =>
  m.kind === "note"
    ? `File · ${m.sizeKb ? (m.sizeKb >= 1024 ? `${(m.sizeKb / 1024).toFixed(1)} MB` : `${m.sizeKb} KB`) : ""}`
    : { video: "Video link", link: "Link", text: "Text" }[m.kind];
const ICON = { note: FileText, text: FileText, video: Play, link: Link2 };
const all = (label: string) => ({ value: "all", label });

export function MaterialsView() {
  const { session } = useAuth();
  const teacher = session?.role === "teacher";
  const assistant = session?.role === "assistant";
  const classes = useClassOptions();
  const query = useQuery({ queryKey: ["materials"], queryFn: listMaterials });
  const [filter, setFilter] = useState({
    q: "",
    cls: "all",
    topic: "all",
    status: "all",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [dates, setDates] = useState(false); // phone: date fields are folded away
  const [editing, setEditing] = useState<{ item?: Material } | null>(null);
  const set = (patch: Partial<typeof filter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const items = query.data?.items ?? [];
  const topics = [...new Set(items.map((m) => m.topic).filter(Boolean))];
  const found = items.filter(
    (m) =>
      m.title.toLowerCase().includes(filter.q.trim().toLowerCase()) &&
      (filter.cls === "all" || m.classId === filter.cls) &&
      (filter.topic === "all" || m.topic === filter.topic) &&
      (filter.status === "all" || m.status === filter.status) &&
      (!filter.from || m.updatedAt >= filter.from) &&
      (!filter.to || m.updatedAt <= filter.to),
  );
  const rows = found.slice((page - 1) * size, page * size);
  const count = (s: Material["status"]) =>
    items.filter((m) => m.status === s).length;

  const action = (m: Material) =>
    teacher || (assistant && m.status === "draft") ? (
      <Button
        size="sm"
        variant="soft"
        aria-label={`Edit ${m.title}`}
        onClick={() => setEditing({ item: m })}
      >
        {m.status === "draft" ? "Edit draft" : "Manage"}
      </Button>
    ) : null;
  const pill = (m: Material) => (
    <StatusPill tone={PILL[m.status][0]}>{PILL[m.status][1]}</StatusPill>
  );

  const info = (
    <div className="rounded-xl bg-brand-soft p-4 text-[13px]">
      <p className="font-semibold text-brand-dark">
        {assistant ? "Draft-only access" : "Publishing and access"}
      </p>
      <p>
        {assistant
          ? "You can upload drafts. Only a teacher can publish materials."
          : "Published materials are for students with open access or an active grace period. Drafts stay staff-only."}
      </p>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Materials</h2>
          <p className="text-[13px] text-muted">
            <span className="md:hidden">
              {classes.find((c) => c.value === filter.cls)?.label ??
                "All classes"}{" "}
              · {assistant ? "Assistant" : "Teacher"}
            </span>
            <span className="hidden md:inline">
              Upload, organise and publish class resources.
            </span>
          </p>
        </div>
        <div className="w-full md:hidden">{info}</div>
        {(teacher || assistant) && (
          <Button
            variant="primary"
            className="w-full !min-h-11 md:w-auto"
            onClick={() => setEditing({})}
          >
            <Plus size={15} aria-hidden />{" "}
            {teacher ? "Upload material" : "Upload draft"}
          </Button>
        )}
      </div>

      <section
        aria-label="Summary"
        className="hidden grid-cols-3 gap-3 md:grid"
      >
        {[
          ["Total resources", items.length],
          ["Published", count("published")],
          ["Drafts", count("draft")],
        ].map(([label, value]) => (
          <Card key={label} className="p-4">
            <div className="text-xs text-muted">{label}</div>
            <div className="mt-1 text-2xl font-bold">
              {query.data ? value : "–"}
            </div>
          </Card>
        ))}
      </section>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 gap-2 border-b border-line p-3 md:flex md:flex-wrap md:items-center">
          <input
            type="search"
            aria-label="Search materials"
            placeholder="Search materials..."
            className={`${inputClass} col-span-2 md:!w-60`}
            value={filter.q}
            onChange={(e) => set({ q: e.target.value })}
          />
          <div className="hidden md:block">
            <Dropdown
              id="mf-class"
              aria-label="Class"
              value={filter.cls}
              options={[all("All classes"), ...classes]}
              onChange={(cls) => set({ cls })}
            />
          </div>
          <Dropdown
            id="mf-topic"
            fullWidth
            className="md:!w-44"
            aria-label="Topic"
            value={filter.topic}
            options={[
              all("All topics"),
              ...topics.map((t) => ({ value: t, label: t })),
            ]}
            onChange={(topic) => set({ topic })}
          />
          <div className="hidden md:block">
            <Dropdown
              id="mf-status"
              aria-label="Status"
              value={filter.status}
              options={[
                all("All statuses"),
                ...Object.entries(PILL).map(([value, [, label]]) => ({
                  value,
                  label,
                })),
              ]}
              onChange={(status) => set({ status })}
            />
          </div>
          <Button
            className="md:hidden"
            aria-expanded={dates}
            onClick={() => setDates((d) => !d)}
          >
            <CalendarDays size={15} aria-hidden /> Date range
          </Button>
          {(["from", "to"] as const).map((k) => (
            <label
              key={k}
              className={`${dates ? "flex" : "hidden"} col-span-2 items-center gap-1.5 text-[13px] capitalize text-muted md:flex`}
            >
              {k}
              <input
                type="date"
                className={`${inputClass} !w-40`}
                value={filter[k]}
                onChange={(e) => set({ [k]: e.target.value })}
              />
            </label>
          ))}
        </div>

        {query.isPending ? (
          <div
            aria-busy="true"
            className="m-4 h-40 animate-pulse rounded-lg bg-hover"
          />
        ) : query.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load materials.</p>
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            No materials found.
          </p>
        ) : (
          <>
            <table className="hidden w-full text-[13px] lg:table">
              <thead>
                <tr className="border-b border-line bg-hover text-left text-xs text-muted">
                  {["Material", "Topic", "Status", "Updated", "Action"].map(
                    (h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-2.5 font-semibold"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-line last:border-b-0 hover:bg-hover"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold">{m.title}</div>
                      <div className="text-xs text-muted">{meta(m)}</div>
                    </td>
                    <td className="px-4 py-3">{m.topic || "–"}</td>
                    <td className="px-4 py-3">{pill(m)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatDate(m.updatedAt)}
                    </td>
                    <td className="px-4 py-3">{action(m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="px-4 lg:hidden">
              {rows.map((m) => {
                const Icon = ICON[m.kind];
                const editable = !!action(m);
                return (
                  <li
                    key={m.id}
                    className="border-b border-line py-3.5 last:border-b-0"
                  >
                    <button
                      type="button"
                      disabled={!editable}
                      onClick={() => setEditing({ item: m })}
                      className="flex w-full items-center gap-3 text-left"
                    >
                      <span
                        aria-hidden
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-dark"
                      >
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-[14px] font-semibold">
                          {m.title}
                        </span>
                        <span className="block text-xs text-muted">
                          {meta(m)} · {formatDate(m.updatedAt)}
                        </span>
                      </span>
                      {editable && (
                        <ChevronRight
                          size={16}
                          aria-hidden
                          className="shrink-0 text-brand-dark"
                        />
                      )}
                    </button>
                    <div className="mt-2.5">{pill(m)}</div>
                    {m.status === "draft" && editable && (
                      <Button
                        className="mt-2.5"
                        onClick={() => setEditing({ item: m })}
                      >
                        Review draft
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <div className={found.length > size ? "" : "hidden md:block"}>
          <Pagination
            page={page}
            pageSize={size}
            total={found.length}
            sizes={[10, 25, 50]}
            noun="materials"
            onPage={setPage}
            onSize={(n) => {
              setSize(n);
              setPage(1);
            }}
          />
        </div>
      </Card>

      <div className="hidden md:block">{info}</div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        label="Material"
        size="lg"
      >
        {editing && (
          <MaterialForm
            item={editing.item}
            draftOnly={!teacher}
            onClose={() => setEditing(null)}
          />
        )}
      </Modal>
    </div>
  );
}
