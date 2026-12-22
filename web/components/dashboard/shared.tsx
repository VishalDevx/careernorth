"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function Heading({
  eyebrow,
  title,
  sub,
  action,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1 font-serif text-[32px] font-medium leading-tight tracking-[-0.01em] text-ink">{title}</h1>
        {sub && <p className="mt-1.5 max-w-2xl text-sm text-slate2">{sub}</p>}
      </div>
      {action}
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
    <div className="rounded-xl border border-dashed border-line2 bg-card/60 px-8 py-12 text-center">
      <p className="font-serif text-xl text-ink">{title}</p>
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
      {copied ? <Check className="h-3.5 w-3.5 text-pulse" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

export function VerdictBadge({ verdict }: { verdict: "recommended" | "possible" | "not-recommended" }) {
  const map = {
    recommended: ["Apply", "bg-mint text-north"],
    possible: ["Maybe", "bg-sun/20 text-[#7a5410]"],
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
    <div className={`rounded-xl border border-line bg-card p-5 ${className}`}>
      {children}
    </div>
  );
}
