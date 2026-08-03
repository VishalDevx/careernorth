"use client";

import { useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";

export function Heading({
  eyebrow,
  title,
  sub,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="mb-6">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
        {title}
      </h1>
      {sub && (
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate2">
          <Sparkles className="h-3.5 w-3.5 text-pulse" /> {sub}
        </p>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line2 bg-card/50 p-10 text-center">
      <p className="font-display font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate2">{body}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function CopyButton({
  text,
  label = "Copy",
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  return (
    <button onClick={copy} className={`btn-ghost gap-1.5 text-xs ${className}`}>
      {copied ? <Check className="h-3.5 w-3.5 text-[#16a34a]" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

export function VerdictBadge({ verdict }: { verdict: "recommended" | "possible" | "not-recommended" }) {
  const map = {
    recommended: ["Apply", "bg-pulse/10 text-pulse"],
    possible: ["Maybe", "bg-north/10 text-north"],
    "not-recommended": ["Skip", "bg-bg2 text-faint"],
  } as const;
  const [label, cls] = map[verdict];
  return (
    <span className={`rounded-md px-2 py-1 text-xs font-medium ${cls}`}>{label}</span>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-line bg-card p-5 shadow-[var(--shadow-card)] ${className}`}>
      {children}
    </div>
  );
}
