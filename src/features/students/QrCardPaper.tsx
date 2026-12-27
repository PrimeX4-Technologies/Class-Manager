import { QrCode } from "@/components/ui/QrCode";

/**
 * Card styles. Used on screen and copied into the print window so both look the same.
 * Fixed black on white on purpose: this is paper output (and a QR needs the contrast), not app UI.
 * Card size is credit-card width (86 mm).
 */
export const QR_CARD_CSS = `
.qrc{box-sizing:border-box;width:86mm;max-width:100%;margin:0 auto;padding:5mm;background:#fff;color:#000;border:1px solid #000;border-radius:3mm;font:12px/1.35 Arial,Helvetica,sans-serif;text-align:center;break-inside:avoid}
.qrc *{box-sizing:border-box}
.qrc-shop{font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:.03em}
.qrc-sub{margin-bottom:2mm;font-size:10px}
.qrc-qr{display:block;width:44mm;height:44mm;margin:0 auto}
.qrc-name{margin-top:2mm;font-size:15px;font-weight:700;overflow-wrap:anywhere}
.qrc-id{font:700 14px "Courier New",ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em}
.qrc-class{font-size:11px}
.qrc-foot{margin-top:2mm;font-size:9px}
.qrc-sheet{display:grid;grid-template-columns:repeat(auto-fill,minmax(86mm,1fr));gap:6mm;justify-items:center}
`;

export function QrCardStyles() {
    return <style>{QR_CARD_CSS}</style>;
}

export interface CardStudent {
    id: string;
    name: string;
    className: string;
}

/** One student's QR card. The QR holds only the student ID: that is what the attendance scanner reads. */
export function QrCardPaper({
    student,
    shopName,
    paperRef,
}: {
    student: CardStudent;
    shopName: string;
    paperRef?: React.Ref<HTMLDivElement>;
}) {
    return (
        <div ref={paperRef} className="qrc">
            <div className="qrc-shop">{shopName}</div>
            <div className="qrc-sub">Student attendance card</div>
            <QrCode
                value={student.id}
                size={256}
                className="qrc-qr"
                title={`QR code for ${student.id}`}
            />
            <div className="qrc-name">{student.name}</div>
            <div className="qrc-id">{student.id}</div>
            <div className="qrc-class">{student.className}</div>
            <div className="qrc-foot">Show this card when you arrive for class.</div>
        </div>
    );
}

/** Opens a print window with the given card(s). "Save as PDF" in the print dialog gives the PDF. Returns false if blocked. */
export function printCards(innerHtml: string): boolean {
    const w = window.open("", "_blank", "width=720,height=900");
    if (!w) return false;
    w.document.write(
        `<!doctype html><html><head><meta charset="utf-8"><title>QR cards</title><style>${QR_CARD_CSS}` +
        `@page{margin:10mm}html,body{margin:0;background:#fff}.qrc{margin:0}</style></head>` +
        `<body><div class="qrc-sheet">${innerHtml}</div></body></html>`,
    );
    w.document.close();
    const go = () => {
        w.focus();
        w.print();
    };
    if (w.document.readyState === "complete") go();
    else w.addEventListener("load", go);
    return true;
}

/** Draws the card onto a canvas and downloads it as a PNG (for sharing on a phone). */
export async function downloadCardPng(
    paper: HTMLElement,
    student: CardStudent,
    shopName: string,
) {
    const svg = paper.querySelector("svg");
    if (!svg) return;
    const src = URL.createObjectURL(
        new Blob([new XMLSerializer().serializeToString(svg)], {
            type: "image/svg+xml",
        }),
    );
    const img = new Image();
    await new Promise<void>((ok, fail) => {
        img.onload = () => ok();
        img.onerror = () => fail(new Error("qr_image"));
        img.src = src;
    });
    const W = 600;
    const H = 820;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    c.strokeStyle = "#000";
    c.lineWidth = 3;
    c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = "#000";
    c.textAlign = "center";
    c.font = "bold 32px Arial, sans-serif";
    c.fillText(shopName.toUpperCase().slice(0, 28), W / 2, 70);
    c.font = "20px Arial, sans-serif";
    c.fillText("Student attendance card", W / 2, 102);
    c.imageSmoothingEnabled = false;
    c.drawImage(img, (W - 420) / 2, 130, 420, 420);
    c.font = "bold 36px Arial, sans-serif";
    c.fillText(student.name.slice(0, 26), W / 2, 610);
    c.font = "bold 34px 'Courier New', monospace";
    c.fillText(student.id, W / 2, 665);
    c.font = "24px Arial, sans-serif";
    c.fillText(student.className, W / 2, 710);
    c.font = "20px Arial, sans-serif";
    c.fillText("Show this card when you arrive for class.", W / 2, 765);
    URL.revokeObjectURL(src);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `qr-${student.id}.png`;
    a.click();
}
