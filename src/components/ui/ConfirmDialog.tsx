"use client";

import { AlertTriangle } from "lucide-react";
import { useSyncExternalStore } from "react";
import { answer, getConfirm, subscribeConfirm } from "@/lib/confirm";
import { Button } from "./Button";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "./Modal";

/** The one warning pop-up of the app. Mounted once, opened with confirm(). */
export function ConfirmDialog() {
  const c = useSyncExternalStore(subscribeConfirm, getConfirm, () => null);
  return (
    <Modal
      open={!!c}
      onClose={() => answer(false)}
      label={c?.title ?? "Confirm"}
    >
      {c && (
        <>
          <ModalHeader title={c.title} onClose={() => answer(false)} />
          <ModalBody>
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={20}
                aria-hidden
                className="shrink-0 text-danger"
              />
              <p className="text-[13px]">{c.text}</p>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button onClick={() => answer(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => answer(true)}>
              {c.action}
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
