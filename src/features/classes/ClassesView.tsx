"use client";

import { Eye, Pencil, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { inputClass } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import { formatRs, formatTimeRange } from "@/lib/format";
import type { ClassItem } from "@/types";
import { ClassDetailModal } from "./ClassDetailModal";
import { ClassFormModal } from "./ClassFormModal";
import { useClasses } from "./useClasses";

const SIZES = [8, 16, 32];

function Skeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading classes">
      {Array.from({ length: 4 }, (_, i) => (
        <li
          key={i}
          className="flex animate-pulse items-center gap-4 border-b border-line px-4 py-4 last:border-b-0"
        >
          <div className="h-8 flex-1 rounded bg-hover" />
          <div className="h-5 w-24 rounded bg-hover" />
        </li>
      ))}
    </ul>
  );
}

export function ClassesView() {
  const { session } = useAuth();
  const isTeacher = session?.role === "teacher"; // assistants can view classes only (SRS §3)
  const query = useClasses();

  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(SIZES[0]);
  const [form, setForm] = useState<{ open: boolean; cls?: ClassItem }>({
    open: false,
  });
  const [viewing, setViewing] = useState<ClassItem | null>(null);

  const all = query.data?.items ?? [];
  const term = q.trim().toLowerCase();
  const filtered = term
    ? all.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.room.toLowerCase().includes(term),
      )
    : all;
  const items = filtered.slice((page - 1) * size, page * size);

  const edit = (c: ClassItem) =>
    isTeacher ? (
      <Button
        size="sm"
        aria-label={`Edit ${c.name}`}
        onClick={() => setForm({ open: true, cls: c })}
      >
        <Pencil size={14} aria-hidden /> Edit
      </Button>
    ) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Classes</h2>
          <p className="text-[13px] text-muted">
            Schedules, monthly fees and grace periods for every class.
          </p>
        </div>
        {isTeacher && (
          <Button variant="primary" onClick={() => setForm({ open: true })}>
            <Plus size={15} aria-hidden /> Add class
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-3">
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search classes</span>
            <Search
              size={15}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search class or room"
              className={`${inputClass} pl-9`}
            />
          </label>
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <label htmlFor="c-size">Show</label>
            <Dropdown
              id="c-size"
              className="w-[4.5rem]"
              value={String(size)}
              onChange={(v) => {
                setSize(+v);
                setPage(1);
              }}
              options={SIZES.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
            />
            <span>entries</span>
          </div>
        </div>

        {query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load classes.</p>
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-semibold">
              {term ? "No classes match your search." : "No classes yet."}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {term
                ? "Try a different search."
                : "Add your first class to get started."}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line bg-hover text-left text-xs font-semibold text-muted">
                    {[
                      "Class",
                      "Schedule",
                      "Monthly fee",
                      "Grace",
                      "Students",
                      "",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-2 font-semibold"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b border-line last:border-b-0 hover:bg-hover"
                    >
                      <td className="min-w-44 px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => setViewing(c)}
                          className="text-left text-[13px] font-semibold hover:underline"
                        >
                          {c.name}
                        </button>
                        <div className="text-xs text-muted">
                          {c.room || "No room set"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {c.days.join(", ")}
                        <div className="text-xs text-muted">
                          {formatTimeRange(c.startTime, c.endTime)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {formatRs(c.monthlyFee)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {c.graceDays} days
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px]">
                        {c.studentCount}
                        {c.pendingCount > 0 && (
                          <div className="text-xs text-warn">
                            {c.pendingCount} pending
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-2">
                          {edit(c)}
                          <Button
                            size="sm"
                            variant="soft"
                            aria-label={`View ${c.name}`}
                            onClick={() => setViewing(c)}
                          >
                            <Eye size={14} aria-hidden /> View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="lg:hidden">
              {items.map((c) => (
                <li
                  key={c.id}
                  className="space-y-1.5 border-b border-line px-4 py-3 last:border-b-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setViewing(c)}
                      className="min-w-0 text-left"
                    >
                      <div className="break-words text-[14px] font-semibold">
                        {c.name}
                      </div>
                      <div className="text-xs text-muted">
                        {c.days.join(", ")} ·{" "}
                        {formatTimeRange(c.startTime, c.endTime)}
                      </div>
                    </button>
                    {edit(c)}
                  </div>
                  <div className="text-[13px] text-muted">
                    {c.room || "No room set"} · {formatRs(c.monthlyFee)} ·{" "}
                    {c.studentCount} students
                    {c.pendingCount > 0 && (
                      <span className="text-warn">
                        {" "}
                        ({c.pendingCount} pending)
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {filtered.length > 0 && (
          <Pagination
            page={page}
            pageSize={size}
            total={filtered.length}
            noun="classes"
            onPage={setPage}
          />
        )}
      </Card>

      <ClassDetailModal
        cls={viewing}
        onClose={() => setViewing(null)}
        onEdit={(c) => {
          setViewing(null); // close the view pop-up, then open the edit form
          setForm({ open: true, cls: c });
        }}
      />
      <ClassFormModal
        open={form.open}
        cls={form.cls}
        onClose={() => setForm({ open: false })}
      />
    </div>
  );
}
