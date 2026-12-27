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

  return (
    <>
      <ModalHeader
        title="Print QR cards"
        description="One card per student in the class, two to a row."
        onClose={onClose}
      />
      <ModalBody>
        <Field label="Class" htmlFor="qs-class">
          <Dropdown
            id="qs-class"
            fullWidth
            value={classId}
            onChange={setPick}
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
          <div className="max-h-96 overflow-auto rounded-lg bg-hover p-3">
            <QrCardStyles />
            <div ref={sheet} className="qrc-sheet">
              {students.map((s) => (
                <QrCardPaper
                  key={s.id}
                  student={s}
                  shopName={shop.data?.name ?? "Class Manager"}
                />
              ))}
            </div>
          </div>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Close</Button>
        <Button
          variant="primary"
          disabled={students.length === 0}
          onClick={() =>
            sheet.current && setBlocked(!printCards(sheet.current.innerHTML))
          }
        >
          <Printer size={15} aria-hidden /> Print {students.length || ""} cards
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
