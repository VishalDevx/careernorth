/** Compass needle: half ink, half sun, inside a rounded tile. */
export function LogoMark({
  size = 24,
  className = "",
  tone = "dark",
}: {
  size?: number;
  className?: string;
  /** "light" for use on the dark green brand surface. */
  tone?: "dark" | "light";
}) {
  const tile = tone === "light" ? "#f8f6f1" : "#17503b";
  const needle = tone === "light" ? "#17503b" : "#f8f6f1";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="0.5" y="0.5" width="23" height="23" rx="6" fill={tile} />
      <path d="M12 3.8 15.2 12H8.8Z" fill={needle} />
      <path d="M12 20.2 8.8 12h6.4Z" fill="#e8b44c" />
      <circle cx="12" cy="12" r="1.25" fill={tile} />
    </svg>
  );
}

export default function Logo({
  size = 26,
  withText = true,
  className = "",
}: {
  size?: number;
  withText?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      {withText && <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">CareerNorth</span>}
    </span>
  );
}
