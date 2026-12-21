"use client";

import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { useAuth } from "@/features/auth/AuthProvider";
import { getClass } from "@/lib/api/classes";
import { formatTimeRange } from "@/lib/format";
import type { ClassItem } from "@/types";
import { ClassSections } from "./ClassSections";

function Flow({
  initial,
  onEdit,
  onClose,
}: {
  initial: ClassItem;
  onEdit: (c: ClassItem) => void;
  onClose: () => void;
}) {
  const { session } = useAuth();
  // The row from the list shows instantly, then refreshes from the API.
  const { data: c = initial } = useQuery({
    queryKey: ["class", initial.id],
    queryFn: () => getClass(initial.id),
    initialData: initial,
  });

  return (
    <>
      <ModalHeader
        title={c.name}
        description={`${c.days.join(", ")} · ${formatTimeRange(c.startTime, c.endTime)}${c.room ? ` · ${c.room}` : ""}`}
        onClose={onClose}
      />
      <ModalBody>
        <div className="-m-4">
          <ClassSections c={c} />
        </div>
      </ModalBody>
      <ModalFooter>
        {session?.role === "teacher" && (
          <Button onClick={() => onEdit(c)}>
            <Pencil size={14} aria-hidden /> Edit class
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </ModalFooter>
    </>
  );
}

/** Quick view of a class without leaving the list (ticket #12). Same details as the class page. */
export function ClassDetailModal({
  cls,
  onEdit,
  onClose,
}: {
  cls: ClassItem | null;
  onEdit: (c: ClassItem) => void;
  onClose: () => void;
}) {
  return (
    <Modal open={!!cls} onClose={onClose} label="Class details" size="lg">
      {cls && <Flow initial={cls} onEdit={onEdit} onClose={onClose} />}
    </Modal>
  );
}
