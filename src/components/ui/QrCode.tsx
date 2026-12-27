import { QRCodeSVG } from "qrcode.react";

/**
 * QR code as SVG, so it stays sharp on screen and on paper.
 * Always black on white with a quiet zone: scanners need the contrast, so this ignores the app theme.
 */
export function QrCode({
  value,
  size = 160,
  className,
  title,
}: {
  value: string;
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <QRCodeSVG
      value={value}
      size={size}
      level="M"
      marginSize={2}
      bgColor="#ffffff"
      fgColor="#000000"
      className={className}
      title={title}
    />
  );
}
