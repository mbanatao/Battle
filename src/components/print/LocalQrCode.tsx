import { encodeQrCode, qrCodeSvgPath } from '@/lib/qr/qr-code';

export function LocalQrCode({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const matrix = encodeQrCode(value);
  const quietZone = 4;
  const viewBoxSize = matrix.size + quietZone * 2;

  return (
    <svg
      role="img"
      aria-label={label}
      data-qr-value={value}
      data-qr-version={matrix.version}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      className={className}
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{label}</title>
      <rect width={viewBoxSize} height={viewBoxSize} fill="white" />
      <path d={qrCodeSvgPath(matrix, quietZone)} fill="black" />
    </svg>
  );
}
