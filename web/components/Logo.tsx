export function LogoMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="1" y="1" width="22" height="22" rx="6.5" fill="#2563eb" />
      <path d="M12 4.6 16.6 10.4h-3.1V16h-3v-5.6H7.4Z" fill="#ffffff" />
    </svg>
  );
}

export default function Logo({
  size = 28,
  withText = true,
  className = "",
}: {
  size?: number;
  withText?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {withText && (
        <span className="font-display text-lg font-semibold tracking-tight">
          Career<span className="text-north">North</span>
        </span>
      )}
    </span>
  );
}
