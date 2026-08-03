"use client";

import { useRef, useState } from "react";
import type { ComponentType } from "react";
import {
  Building2,
  Wand2,
  Check,
  Search,
} from "lucide-react";
import { Sparkle } from "@/components/Deco";
import type { FeatureKey } from "@/lib/features";
import { FEATURE_META } from "@/lib/features";

interface Feature {
  key: FeatureKey;
  title: string;
  body: string;
}

function AtsPreview({ active }: { active: boolean }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative flex h-full items-center justify-center gap-4 overflow-hidden rounded-lg bg-gradient-to-br from-bg2 to-bg p-3">
      {/* scan line */}
      <div
        className={`pointer-events-none absolute inset-x-4 top-2 h-[2px] rounded-full bg-gradient-to-r from-transparent via-pulse to-transparent shadow-[0_0_10px_rgba(37,99,235,0.6)] transition-all duration-700 ${
          active ? "top-[calc(100%-6px)] opacity-100" : "opacity-0"
        }`}
      />
      <div className="relative shrink-0">
        <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
          <circle cx="36" cy="36" r={r} fill="none" stroke="#e7e8ea" strokeWidth="6" />
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="url(#fAts)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={active ? c - (82 / 100) * c : c}
            style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.22,1,0.36,1)" }}
          />
          <defs>
            <linearGradient id="fAts" x1="0" y1="0" x2="72" y2="72">
              <stop stopColor="#2563eb" />
              <stop offset="1" stopColor="#2563eb" />
            </linearGradient>
          </defs>
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-bold text-ink">
          {active ? "82" : "—"}
        </span>
      </div>
      <div className="w-24 space-y-2">
        {[
          ["Keywords", 90],
          ["Sections", 100],
          ["Metrics", 74],
        ].map(([l, target], i) => (
          <div key={l as string}>
            <div className="mb-0.5 flex items-center justify-between text-[8px] uppercase tracking-widest text-faint">
              <span>{l}</span>
              {active && <Check className="h-2.5 w-2.5 text-[#16a34a]" />}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pulse to-north"
                style={{
                  width: active ? `${target}%` : "8%",
                  transition: `width 0.7s ease ${active ? 0.15 + i * 0.12 : 0}s`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MatchPreview({ active }: { active: boolean }) {
  const rows = [
    ["Senior Frontend Engineer", "React · Next.js", 94, "#16a34a"],
    ["Full-Stack Engineer", "Node · GraphQL", 88, "#3b82f6"],
    ["Product Engineer", "Rust · Vite", 81, "#2563eb"],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2 rounded-lg bg-gradient-to-br from-bg2 to-bg p-3">
      {rows.map(([role, skills, fit, color], i) => (
        <div
          key={role as string}
          className={`flex items-center gap-2 rounded-md border border-line bg-card px-2.5 py-1.5 transition-all duration-500 ${
            active ? "translate-y-0 opacity-100" : "translate-y-2 opacity-40"
          }`}
          style={{ transitionDelay: active ? `${i * 0.08}s` : "0s" }}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-bg2">
            <Building2 className="h-3 w-3 text-slate2" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-semibold text-ink">{role}</p>
            <p className="truncate text-[9px] text-faint">{skills}</p>
          </div>
          <span
            className="rounded px-1.5 py-px font-mono text-[9px] font-bold transition-transform duration-300"
            style={{
              color: color as string,
              background: `${color}14`,
              transform: active ? "scale(1.15)" : "scale(1)",
            }}
          >
            {fit}%
          </span>
        </div>
      ))}
      {active && (
        <div className="animate-[growBar_0.6s_cubic-bezier(0.22,1,0.36,1)_both] flex items-center gap-2 rounded-md border border-dashed border-pulse/30 bg-pulse/5 px-2.5 py-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-pulse/10">
            <Search className="h-3 w-3 text-pulse" />
          </span>
          <span className="text-[9px] font-medium text-pulse">+3 roles across platforms</span>
        </div>
      )}
    </div>
  );
}

function TailorPreview({ active }: { active: boolean }) {
  const lines = [100, 88, 94, 72, 100, 82];
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-bg2 to-bg p-3">
      <div className="w-full rounded-md border border-line bg-card p-3 shadow-sm">
        <div className="mb-2 flex items-center gap-1.5">
          <Wand2
            className={`h-3.5 w-3.5 text-pulse transition-transform duration-700 ${
              active ? "rotate-180" : "rotate-0"
            }`}
          />
          <span className="text-[9px] font-semibold text-ink">Cover letter · Nimbus</span>
          {active && (
            <span className="ml-auto flex items-center gap-1 rounded bg-[#16a34a]/10 px-1.5 py-px text-[8px] font-medium text-[#16a34a]">
              <Check className="h-2.5 w-2.5" /> tailored
            </span>
          )}
        </div>
        {lines.map((w, i) => (
          <div key={i} className="relative mb-1.5 h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pulse to-north opacity-60"
              style={{
                width: active ? `${Math.min(100, w)}%` : "30%",
                transition: `width 0.6s ease ${active ? 0.1 + i * 0.07 : 0}s`,
              }}
            />
            {active && (
              <div
                className="absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-white/80 to-transparent"
                style={{ animationDelay: `${i * 0.09}s` }}
              />
            )}
          </div>
        ))}
        <div className="mt-2.5 flex items-center gap-1.5 transition-opacity duration-500">
          <span
            className={`rounded bg-pulse/10 px-1.5 py-0.5 font-mono text-[8px] text-pulse transition-all ${
              active ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
            }`}
          >
            scaled
          </span>
          <span
            className={`rounded bg-north/10 px-1.5 py-0.5 font-mono text-[8px] text-north transition-all duration-300 ${
              active ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
            }`}
            style={{ transitionDelay: active ? "0.15s" : "0s" }}
          >
            rewritten
          </span>
          <span
            className={`rounded bg-pulse/10 px-1.5 py-0.5 font-mono text-[8px] text-pulse transition-all duration-300 ${
              active ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
            }`}
            style={{ transitionDelay: active ? "0.3s" : "0s" }}
          >
            pitch
          </span>
        </div>
      </div>
      <Sparkle
        className={`absolute -right-1 -top-1 h-6 w-6 text-pulse/70 transition-all duration-500 ${
          active ? "rotate-90 scale-110 opacity-100" : "rotate-0 scale-75 opacity-60"
        }`}
      />
    </div>
  );
}

function TrackPreview({ active }: { active: boolean }) {
  const stages = ["Applied", "Interview", "Offer"];
  return (
    <div className="flex h-full flex-col justify-end rounded-lg bg-gradient-to-br from-bg2 to-bg p-4">
      <div className="relative flex-1">
        {/* traveling progress dot */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6">
          <div className="relative">
            <div className="h-[3px] rounded-full bg-line" />
            <div
              className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-gradient-to-r from-pulse via-north to-[#16a34a]"
              style={{
                width: active ? "100%" : "0%",
                transition: "width 1s cubic-bezier(0.22,1,0.36,1) 0.2s",
              }}
            />
            <span
              className="absolute -top-[7px] -translate-x-1/2 rounded-full bg-gradient-to-br from-pulse to-north shadow-[0_0_10px_rgba(37,99,235,0.5)] transition-all duration-700 ease-out"
              style={{
                width: active ? "16px" : "12px",
                height: active ? "16px" : "12px",
                left: active ? "100%" : "0%",
                transitionDelay: active ? "1.1s" : "0s",
              }}
            />
          </div>
        </div>
        {/* stage labels + cards */}
        <div className="grid grid-cols-3 gap-2">
          {stages.map((s, i) => (
            <div key={s} className="flex flex-col items-center gap-1.5">
              <div className="flex w-full items-center justify-center gap-1 rounded-md border border-line bg-card px-1 py-2 transition-all duration-500">
                <span className="flex h-4 w-4 items-center justify-center rounded bg-bg2 font-mono text-[8px] font-bold text-slate2">
                  {i + 1}
                </span>
                <span
                  className={`text-[8px] font-semibold uppercase tracking-widest transition-colors duration-500 ${
                    active ? "text-ink" : "text-faint"
                  }`}
                >
                  {s}
                </span>
              </div>
              <div
                className={`h-1.5 w-full rounded-full bg-line transition-all duration-700 ${
                  active ? "bg-gradient-to-r from-pulse to-[#16a34a]" : ""
                }`}
                style={{
                  opacity: active ? 1 : 0.5,
                  transitionDelay: active ? `${0.3 + i * 0.25}s` : "0s",
                }}
              />
            </div>
          ))}
        </div>
      </div>
      {active && (
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[9px] font-medium text-[#16a34a]">
          <Check className="h-3 w-3" /> offer received — keep applying
        </div>
      )}
    </div>
  );
}

export default function FeatureCard({
  feature,
  index,
}: {
  feature: Feature;
  index: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    const rx = ((y / r.height) - 0.5) * -7;
    const ry = ((x / r.width) - 0.5) * 7;
    el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`;
  }

  function onMouseLeave() {
    const el = ref.current;
    if (el) el.style.removeProperty("transform");
    setActive(false);
  }

  const preview =
    feature.key === "ats" ? (
      <AtsPreview active={active} />
    ) : feature.key === "match" ? (
      <MatchPreview active={active} />
    ) : feature.key === "tailor" ? (
      <TailorPreview active={active} />
    ) : (
      <TrackPreview active={active} />
    );

  const meta = FEATURE_META[feature.key];
  const Icon = meta.icon;

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={onMouseLeave}
      className="group relative h-full rounded-2xl border border-line bg-card p-6 shadow-[var(--shadow-card)] transition-transform duration-200 ease-out will-change-transform hover:border-pulse/30 hover:shadow-[0_20px_48px_rgba(37,99,235,0.14)]"
      style={{ transitionDelay: `${index * 30}ms` }}
    >
      {/* spotlight following cursor */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(260px circle at var(--mx, 50%) var(--my, 50%), rgba(37,99,235,0.1), transparent 65%)",
        }}
      />
      {/* top accent */}
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-pulse/40 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

      {/* mini preview window */}
      <div className="relative mb-5 overflow-hidden rounded-xl border border-line2 bg-card shadow-[0_8px_24px_rgba(16,24,40,0.06)]">
        <div className="flex items-center gap-1.5 border-b border-line bg-bg2/80 px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
          <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
          <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
          <span className="ml-2 text-[9px] text-faint">careernorth.app</span>
        </div>
        <div className="h-40">{preview}</div>
      </div>

      <div
        className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${meta.grad} text-white shadow-[0_6px_16px_rgba(37,99,235,0.25)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-semibold tracking-tight">{feature.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate2">{feature.body}</p>
    </div>
  );
}
