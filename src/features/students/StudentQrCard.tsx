"use client";

import { Download, Printer } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useShopProfile } from "@/features/settings/useShopProfile";
import {
  QrCardPaper,
  QrCardStyles,
  downloadCardPng,
  printCards,
  type CardStudent,
} from "./QrCardPaper";

/** On-screen QR card with Print (or save as PDF) and Download PNG (SRS FR-C1). Used by staff and by the student portal. */
export function StudentQrCard({
  student,
  primary,
}: {
  student: CardStudent;
  /** Make Print the one main button of the screen. */
  primary?: boolean;
}) {
  const shop = useShopProfile();
  const paper = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState("");
  const shopName = shop.data?.name ?? "Class Manager"; // the card still works if the shop profile fails to load

  return (
    <div className="space-y-4 p-4">
      <div className="overflow-x-auto rounded-lg bg-hover p-3">
        <QrCardStyles />
        <QrCardPaper student={student} shopName={shopName} paperRef={paper} />
      </div>

      {problem && (
        <p
          role="alert"
          className="rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn"
        >
          {problem}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant={primary ? "primary" : "secondary"}
          onClick={() => {
            if (!paper.current) return;
            setProblem(
              printCards(paper.current.outerHTML)
                ? ""
                : "Your browser blocked the print window. Allow pop-ups for this site and try again.",
            );
          }}
        >
          <Printer size={15} aria-hidden /> Print or save as PDF
        </Button>
        <Button
          onClick={() =>
            paper.current &&
            downloadCardPng(paper.current, student, shopName).catch(() =>
              setProblem("Could not create the image. Please try again."),
            )
          }
        >
          <Download size={15} aria-hidden /> Download image
        </Button>
      </div>
    </div>
  );
}
