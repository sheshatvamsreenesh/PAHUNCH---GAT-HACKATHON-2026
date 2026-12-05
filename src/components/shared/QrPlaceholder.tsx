/**
 * Decorative QR-style placeholder derived from a string.
 * NOT a scannable code. Replace with a real QR generator once
 * booking references are issued by the backend.
 */
function Finder({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={7} height={7} fill="var(--color-ink)" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="var(--color-paper)" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="var(--color-ink)" />
    </g>
  );
}

export function QrPlaceholder({ value, size = 160 }: { value: string; size?: number }) {
  const n = 21;
  let seed = [...value].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const finder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const cells: [number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && rand() > 0.52) cells.push([x, y]);
  return (
    <figure className="inline-flex flex-col items-center gap-2">
      <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className="border border-line bg-paper" role="img" aria-label="QR code placeholder">
        {cells.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="var(--color-ink)" />
        ))}
        <Finder x={0} y={0} />
        <Finder x={n - 7} y={0} />
        <Finder x={0} y={n - 7} />
      </svg>
      <figcaption className="text-[11px] text-muted">QR placeholder · not scannable</figcaption>
    </figure>
  );
}
