import { useMemo } from 'preact/hooks';
import { encode } from 'uqr';

/** QR-код. Рисуется прямо в браузере, ссылка никуда не отправляется. */
export function QrCode({ text }: { text: string }) {
  const { size, path } = useMemo(() => {
    const qr = encode(text, { border: 2 });
    const cells = qr.data.flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')),
    );
    return { size: qr.size, path: cells.join('') };
  }, [text]);

  return (
    <svg
      class="qr"
      viewBox={`0 0 ${size} ${size}`}
      shape-rendering="crispEdges"
      role="img"
      aria-label="QR-код со ссылкой на комнату"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#12302b" />
    </svg>
  );
}
