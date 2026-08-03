/**
 * Decorative SVG primitives used to enrich the landing page.
 * All are purely visual (aria-hidden) and theme-aware.
 */

export function OrbitalRings({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 320" fill="none" className={className} aria-hidden>
      <circle cx="160" cy="160" r="148" stroke="url(#orb1)" strokeWidth="1.5" />
      <circle cx="160" cy="160" r="104" stroke="url(#orb2)" strokeWidth="1" strokeDasharray="3 7" />
      <circle cx="160" cy="160" r="64" stroke="url(#orb3)" strokeWidth="1" strokeDasharray="2 5" />
      <circle cx="160" cy="160" r="18" fill="url(#orb4)" />
      <defs>
        <linearGradient id="orb1" x1="0" y1="0" x2="320" y2="320">
          <stop stopColor="#3b82f6" stopOpacity="0.5" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="orb2" x1="320" y1="0" x2="0" y2="320">
          <stop stopColor="#2563eb" stopOpacity="0.45" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="orb3" x1="0" y1="320" x2="320" y2="0">
          <stop stopColor="#2563eb" stopOpacity="0.4" />
          <stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="orb4" cx="0" cy="0" r="1">
          <stop stopColor="#3b82f6" stopOpacity="0.35" />
          <stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 0c.6 6.6 4.8 10.8 12 12-7.2 1.2-11.4 5.4-12 12-.6-6.6-4.8-10.8-12-12C7.2 10.8 11.4 6.6 12 0Z" />
    </svg>
  );
}

export function CrossDots({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="currentColor" className={className} aria-hidden>
      <circle cx="48" cy="48" r="3" opacity="0.7" />
      <circle cx="24" cy="24" r="2.2" opacity="0.45" />
      <circle cx="72" cy="24" r="2.2" opacity="0.45" />
      <circle cx="24" cy="72" r="2.2" opacity="0.45" />
      <circle cx="72" cy="72" r="2.2" opacity="0.45" />
      <circle cx="48" cy="6" r="1.6" opacity="0.3" />
      <circle cx="90" cy="48" r="1.6" opacity="0.3" />
      <circle cx="6" cy="48" r="1.6" opacity="0.3" />
      <circle cx="48" cy="90" r="1.6" opacity="0.3" />
    </svg>
  );
}

export function ConnectorDots({
  className = "",
  direction = "horizontal",
}: {
  className?: string;
  direction?: "horizontal" | "vertical";
}) {
  const d =
    direction === "horizontal"
      ? "M2 24 C 40 24 56 24 94 24"
      : "M24 2 C 24 40 24 56 24 94";
  return (
    <svg viewBox="0 0 96 48" fill="none" className={className} aria-hidden>
      <path d={d} stroke="url(#cdg)" strokeWidth="2" className="animate-dash" />
      <defs>
        <linearGradient id="cdg" x1="0" y1="0" x2="96" y2="0">
          <stop stopColor="#3b82f6" stopOpacity="0.25" />
          <stop offset="0.5" stopColor="#3b82f6" stopOpacity="0.75" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0.25" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function MiniBarChart({ className = "" }: { className?: string }) {
  const bars = [34, 52, 44, 70, 58, 86, 74, 96];
  return (
    <svg viewBox="0 0 96 56" fill="none" className={className} aria-hidden>
      {bars.map((h, i) => (
        <rect
          key={i}
          x={i * 12 + 4}
          y={56 - h}
          width="8"
          height={h}
          rx="2.5"
          fill={i === bars.length - 1 ? "url(#mbg)" : "#d5d7db"}
        />
      ))}
      <defs>
        <linearGradient id="mbg" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#2563eb" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
