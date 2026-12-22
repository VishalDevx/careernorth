/**
 * The CareerNorth mark: one continuous route that draws an "N" and leaves the
 * tile as a north-pointing arrow. The path is the job hunt (up, across, up);
 * the orange arrowhead is where it ends: north.
 */
export function LogoMark({
  size = 24,
  className = "",
  tone = "dark",
}: {
  size?: number;
  className?: string;
  /** "light" for use on dark surfaces. */
  tone?: "dark" | "light";
}) {
  const tile = tone === "light" ? "#f3f3f0" : "#111110";
  const route = tone === "light" ? "#111110" : "#f3f3f0";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="7" fill={tile} />
      <path
        d="M9 24V9.5L20.5 22.5V12"
        fill="none"
        stroke={route}
        strokeWidth="3.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M20.5 4.5 25.5 12.5H15.5Z" fill="#ff5a1f" />
    </svg>
  );
}

export default function Logo({
  size = 28,
  withText = true,
  className = "",
  tone = "dark",
}: {
  size?: number;
  withText?: boolean;
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} tone={tone} />
      {withText && (
        <span
          className={`font-display text-[19px] font-bold leading-none tracking-[-0.045em] ${
            tone === "light" ? "text-white" : "text-ink"
          }`}
        >
          career<span className="text-pulse">north</span>
        </span>
      )}
    </span>
  );
}
