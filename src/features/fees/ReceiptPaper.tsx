import { METHOD_LABEL } from "@/lib/api/fees";
import { formatAmount, formatDate, formatMonth } from "@/lib/format";
import type { FeeRecord, ShopProfile } from "@/types";

/**
 * Receipt styles. Used on screen (preview) and copied into the print window, so both look the same.
 * Fixed black on white and a monospace font on purpose: this is paper output, not app UI.
 * The paper width comes from the shop settings (--rcp-w), 80 mm by default.
 */
export const RECEIPT_CSS = `
.rcp{box-sizing:border-box;width:var(--rcp-w,80mm);max-width:100%;margin:0 auto;padding:4mm;background:#fff;color:#000;font:12px/1.4 "Courier New",ui-monospace,Menlo,Consolas,monospace}
.rcp *{box-sizing:border-box}
.rcp-c{text-align:center}
.rcp-logo{display:block;margin:0 auto 2mm;max-width:40mm;max-height:16mm;object-fit:contain}
.rcp-name{font-size:16px;font-weight:700;text-transform:uppercase;letter-spacing:.03em}
.rcp-title{margin:1mm 0;font-weight:700;letter-spacing:.12em}
.rcp-hr{margin:2.5mm 0;border:0;border-top:1px dashed #000}
.rcp-row{display:flex;justify-content:space-between;gap:3mm}
.rcp-row>span:last-child{text-align:right;overflow-wrap:anywhere}
.rcp-head{font-weight:700}
.rcp-total{font-size:14px;font-weight:700}
.rcp-small{font-size:10px}
`;

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="rcp-row">
    <span>{k}</span>
    <span>{v}</span>
  </div>
);

/** A paid-fee receipt in thermal-receipt style. The header comes from the shop profile (Settings). */
export function ReceiptPaper({
  rec,
  shop,
  paperRef,
}: {
  rec: FeeRecord;
  shop: ShopProfile;
  paperRef?: React.Ref<HTMLDivElement>;
}) {
  return (
    <>
      <style>{RECEIPT_CSS}</style>
      <div
        ref={paperRef}
        className="rcp"
        style={{ "--rcp-w": `${shop.receiptWidthMm}mm` } as React.CSSProperties}
      >
        <div className="rcp-c">
          {shop.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="rcp-logo" src={shop.logoUrl} alt="" />
          )}
          <div className="rcp-name">{shop.name}</div>
          {shop.address && <div>{shop.address}</div>}
          {shop.phone && <div>Tel: {shop.phone}</div>}
          <hr className="rcp-hr" />
          <div className="rcp-title">PAYMENT RECEIPT</div>
        </div>
        <hr className="rcp-hr" />

        <Row k="Receipt No" v={rec.receiptNo ?? ""} />
        <Row k="Date" v={rec.paidOn ? formatDate(rec.paidOn) : ""} />
        <hr className="rcp-hr" />

        <Row k="Student" v={rec.studentName} />
        <Row k="Student ID" v={rec.studentId} />
        <Row k="Class" v={rec.className} />
        <hr className="rcp-hr" />

        <div className="rcp-row rcp-head">
          <span>Description</span>
          <span>Rs.</span>
        </div>
        <Row
          k={`Monthly fee, ${formatMonth(rec.month)}`}
          v={formatAmount(rec.amount)}
        />
        <hr className="rcp-hr" />

        <div className="rcp-row rcp-total">
          <span>TOTAL PAID</span>
          <span>{formatAmount(rec.amount)}</span>
        </div>
        <hr className="rcp-hr" />

        <Row k="Method" v={rec.method ? METHOD_LABEL[rec.method] : ""} />
        {rec.reference && <Row k="Reference" v={rec.reference} />}
        <hr className="rcp-hr" />

        <div className="rcp-c">
          {shop.receiptFooter && <div>{shop.receiptFooter}</div>}
          <div className="rcp-small">This is a computer-generated receipt.</div>
        </div>
      </div>
    </>
  );
}

/** Opens the receipt in a print window sized to the paper width. Returns false if the browser blocked the window. */
export function printReceipt(paper: HTMLElement, widthMm: number): boolean {
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) return false;
  w.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>Receipt</title><style>${RECEIPT_CSS}` +
      `@page{size:${widthMm}mm auto;margin:0}html,body{margin:0;background:#fff}.rcp{max-width:none}</style></head><body>${paper.outerHTML}</body></html>`,
  );
  w.document.close();
  const go = () => {
    w.focus();
    w.print(); // wait for the logo image, if any, to load first
  };
  if (w.document.readyState === "complete") go();
  else w.addEventListener("load", go);
  return true;
}
