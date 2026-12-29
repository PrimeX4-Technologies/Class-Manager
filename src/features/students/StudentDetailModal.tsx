"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { useAuth } from "@/features/auth/AuthProvider";
import { approveStudent, getStudent } from "@/lib/api/students";
import type { Student } from "@/types";
import { StudentDetailsList } from "./StudentDetails";
import { StudentAdminActions } from "./StudentAdminActions";

function Flow({ initial, onClose }: { initial: Student; onClose: () => void }) {
  const { session } = useAuth();
  const qc = useQueryClient();
  // The row from the list is shown instantly, then refreshed from the API.
  const { data: s = initial } = useQuery({
    queryKey: ["student", initial.id],
    queryFn: () => getStudent(initial.id),
    initialData: initial,
  });
  const approve = useMutation({
    meta: { success: "Student approved." },
    mutationFn: () => approveStudent(s.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student", s.id] });
      qc.invalidateQueries({ queryKey: ["students"] });
    },
  });

  return (
    <>
      <ModalHeader
        title={s.name}
        description={`${s.id} · ${s.className}`}
        onClose={onClose}
      />
      <ModalBody>
        <div className="-mx-4 -my-2">
          <StudentDetailsList s={s} />
          <StudentAdminActions s={s} onDeleted={onClose} />
        </div>
      </ModalBody>
      <ModalFooter>
        {s.enrollment === "pending" && session?.role === "teacher" && (
          <Button
            variant="primary"
            disabled={approve.isPending}
            onClick={() => approve.mutate()}
          >
            {approve.isPending ? "Approving…" : "Approve student"}
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </ModalFooter>
    </>
  );
}

/** Quick view of a student without leaving the list (ticket #9). */
export function StudentDetailModal({
  student,
  onClose,
}: {
  student: Student | null;
  onClose: () => void;
}) {
  return (
    <Modal open={!!student} onClose={onClose} label="Student details">
      {student && <Flow initial={student} onClose={onClose} />}
    </Modal>
  );
}