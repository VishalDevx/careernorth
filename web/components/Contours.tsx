/**
 * Topographic contour lines drawn from a fixed seed: the site's signature
 * decoration. Pure SVG, rendered on the server, no client JS.
 */
function ring(cx: number, cy: number, r: number, seed: number, wobble: number): string {
  const pts: Array<[number, number]> = [];
  const steps = 72;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const n =
      Math.sin(a * 3 + seed) * 0.5 +
      Math.sin(a * 5 - seed * 1.7) * 0.3 +
      Math.sin(a * 2 + seed * 0.6) * 0.45;
    const rr = r * (1 + n * wobble);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.82]);
  }
  // Smooth closed curve through the points (Catmull-Rom → cubic Bézier).
  const p = (i: number) => pts[(i + steps) % steps];
  let d = `M${p(0)[0].toFixed(1)},${p(0)[1].toFixed(1)}`;
  for (let i = 0; i < steps; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

export default function Contours({
  className = "",
  rings = 14,
  accentRing = 4,
}: {
  className?: string;
  rings?: number;
  /** Index of the ring drawn in signal orange (-1 for none). */
  accentRing?: number;
}) {
  const paths = Array.from({ length: rings }, (_, i) => ring(400, 400, 26 + i * 27, 1.3 + i * 0.21, 0.16 + i * 0.006));
  return (
    <svg viewBox="0 0 800 800" className={className} aria-hidden fill="none">
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke={i === accentRing ? "#ff5a1f" : "currentColor"}
          strokeWidth={i === accentRing ? 1.6 : 1}
          strokeOpacity={i === accentRing ? 0.9 : Math.max(0.12, 0.5 - i * 0.025)}
        />
      ))}
      {/* Summit marker */}
      <path d="M400 372 408 386H392Z" fill="#ff5a1f" />
      <circle cx="400" cy="400" r="3" fill="currentColor" />
    </svg>
  );
}
