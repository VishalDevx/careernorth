"use client";

export default function ScoreRing({ value }: { value: number }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  const grade = value >= 85 ? "Excellent" : value >= 70 ? "Good" : value >= 50 ? "Fair" : "Weak";
  const color = value >= 85 ? "#2563eb" : value >= 70 ? "#3b82f6" : value >= 50 ? "#f59e0b" : "#dc2626";

  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg className="h-40 w-40 -rotate-90" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#222" strokeWidth="8" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-bold tracking-tight">{value}</span>
        <span className="mt-0.5 text-xs uppercase tracking-[0.18em]" style={{ color }}>
          {grade}
        </span>
      </div>
    </div>
  );
}
