"use client";

export default function ScoreRing({ value }: { value: number }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  const grade = value >= 85 ? "Excellent" : value >= 70 ? "Good" : value >= 50 ? "Fair" : "Needs work";
  const color = value >= 70 ? "#1d7a4e" : value >= 50 ? "#cc3d08" : "#c0262d";

  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg className="h-40 w-40 -rotate-90" viewBox="0 0 128 128" aria-hidden>
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#e9e9e4" strokeWidth="7" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-[44px] leading-none">{value}</span>
        <span className="mt-1.5 text-[12px] font-medium" style={{ color }}>
          {grade}
        </span>
      </div>
    </div>
  );
}
