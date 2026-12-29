"use client";

import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { useClassOptions } from "@/features/classes/useClasses";
import { useShopProfile } from "@/features/settings/useShopProfile";
import { listStudents } from "@/lib/api/students";
import { QrCardPaper, QrCardStyles, printCards } from "./QrCardPaper";

type View = "scroll" | "tiles";
const VIEWS: { id: View; label: string }[] = [
  { id: "scroll", label: "Scroll view" },
  { id: "tiles", label: "Tile view" },
];

/** Smaller cards for the tile preview only. The print window does not get these, so paper size is unchanged. */
const TILE_CSS = `
.qr-tiles .qrc{width:100%;height:100%;padding:10px 6px}
.qr-tiles .qrc-shop{padding:0 18px;font-size:11px}
.qr-tiles .qrc-sub,.qr-tiles .qrc-foot{display:none}
.qr-tiles .qrc-qr{width:100%;max-width:104px;height:auto;aspect-ratio:1;margin-top:4px}
.qr-tiles .qrc-name{font-size:13px}
.qr-tiles .qrc-id{font-size:12px;letter-spacing:.02em}
`;

function Flow({ onClose }: { onClose: () => void }) {
  const classes = useClassOptions();
  const shop = useShopProfile();
  const [pick, setPick] = useState("");
  const classId = pick || classes[0]?.value || "";
  const sheet = useRef<HTMLDivElement>(null);
  const [blocked, setBlocked] = useState(false);

  const query = useQuery({
    queryKey: ["students", { classId, sheet: true }],
    queryFn: () =>
      listStudents({ q: "", classId, status: "", page: 1, pageSize: 100 }),
    enabled: !!classId,
  });
  const students = query.data?.items ?? [];
  const [view, setView] = useState<View>("tiles");
  // Unticked IDs are stored, so every card starts selected.
  const [skipped, setSkipped] = useState<Set<string>>(() => new Set());
  const count = students.filter((s) => !skipped.has(s.id)).length;
  const all = students.length > 0 && count === students.length;

  const toggle = (id: string) =>
    setSkipped((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  function print() {
    const cards = sheet.current?.querySelectorAll(
      '[data-selected="true"] .qrc',
    );
    if (!cards?.length) return;
    setBlocked(!printCards(Array.from(cards, (c) => c.outerHTML).join("")));
  }

  return (
    <>
      <ModalHeader
        title="Print QR cards"
        description="Choose which cards to print. They print two to a row."
        onClose={onClose}
      />
      <ModalBody>
        <Field label="Class" htmlFor="qs-class">
          <Dropdown
            id="qs-class"
            fullWidth
            value={classId}
            onChange={(v) => {
              setPick(v);
              setSkipped(new Set());
            }}
            options={classes}
            placeholder="Choose a class"
          />
        </Field>
        {blocked && (
          <p
            role="alert"
            className="rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn"
          >
            Your browser blocked the print window. Allow pop-ups for this site
            and try again.
          </p>
        )}
        {query.isPending ? (
          <div
            aria-busy="true"
            className="h-40 animate-pulse rounded-lg bg-hover"
          />
        ) : query.isError ? (
          <div role="alert" className="py-6 text-center">
            <p className="font-semibold">Could not load students.</p>
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : students.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted">
            No students in this class yet.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex min-h-9 cursor-pointer items-center gap-2 text-[13px] font-semibold">
                <input
                  type="checkbox"
                  className="size-4 accent-brand"
                  checked={all}
                  ref={(el) => {
                    if (el) el.indeterminate = count > 0 && !all;
                  }}
                  onChange={() =>
                    setSkipped(
                      all ? new Set(students.map((s) => s.id)) : new Set(),
                    )
                  }
                />
                Select all
                <span className="font-normal text-muted">
                  {count} of {students.length} selected
                </span>
              </label>
              <div role="group" aria-label="Card view" className="flex gap-1">
                {VIEWS.map((v) => (
                  <Button
                    key={v.id}
                    size="sm"
                    variant={view === v.id ? "primary" : "secondary"}
                    aria-pressed={view === v.id}
                    onClick={() => setView(v.id)}
                  >
                    {v.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="max-h-96 overflow-auto rounded-lg bg-hover p-3">
              <QrCardStyles />
              <style>{TILE_CSS}</style>
              <div
                ref={sheet}
                className={
                  view === "tiles"
                    ? "qr-tiles grid grid-cols-2 gap-2 sm:grid-cols-3"
                    : "space-y-3"
                }
              >
                {students.map((s) => {
                  const on = !skipped.has(s.id);
                  return (
                    <div
                      key={s.id}
                      data-selected={on}
                      className={
                        view === "tiles"
                          ? "relative min-w-0"
                          : "relative mx-auto w-[86mm] max-w-full"
                      }
                    >
                      <QrCardPaper
                        student={s}
                        shopName={shop.data?.name ?? "Class Manager"}
                      />
                      {/* Covers the card, so a click anywhere on it ticks the box. */}
                      <label
                        className={`absolute inset-0 cursor-pointer rounded-xl ${on ? "ring-2 ring-brand" : ""}`}
                      >
                        <input
                          type="checkbox"
                          className="absolute left-2 top-2 size-4 accent-brand"
                          aria-label={`Select ${s.name}, ${s.id}`}
                          checked={on}
                          onChange={() => toggle(s.id)}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" disabled={count === 0} onClick={print}>
          <Printer size={15} aria-hidden /> Print {count || ""}{" "}
          {count === 1 ? "card" : "cards"}
        </Button>
      </ModalFooter>
    </>
  );
}

/** Print the QR cards of a whole class at once (e.g. at the start of the term). */
export function QrSheetModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label="Print QR cards" size="lg">
      <Flow onClose={onClose} />
    </Modal>
  );
}
