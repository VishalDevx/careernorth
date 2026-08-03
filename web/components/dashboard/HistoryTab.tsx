"use client";

import { useCallback, useEffect, useState } from "react";
import { Database, HardDrive, FileText, Mail, MessageSquare, Trash2, ChevronDown, Sparkles } from "lucide-react";
import { useDashboard } from "./Dashboard";
import { Heading, EmptyState, Card, CopyButton } from "./shared";
import { listHistory, deleteHistory } from "@/lib/history";
import type { HistoryKit } from "@/lib/history";

export default function HistoryTab() {
  const { email } = useDashboard();
  const [items, setItems] = useState<HistoryKit[]>([]);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await listHistory(email);
    setItems(res.data);
    setConfigured(res.configured);
    setLoading(false);
  }, [email]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function remove(id: string) {
    await deleteHistory(email, id);
    setItems((prev) => prev.filter((k) => k.id !== id));
  }

  const blocks: Array<{ key: string; label: string; icon: React.ReactNode; text: string; mono?: boolean }> = [
    { key: "resume", label: "Tailored resume", icon: <FileText className="h-4 w-4 text-pulse" />, text: "", mono: true },
    { key: "pitch", label: "Recruiter pitch", icon: <MessageSquare className="h-4 w-4 text-north" />, text: "" },
    { key: "cover", label: "Cover letter", icon: <Mail className="h-4 w-4 text-pulse" />, text: "" },
  ];

  return (
    <div>
      <Heading
        eyebrow="// history"
        title="Your application history"
        sub="Every apply kit you've generated, stored per account."
      />

      <div className="mb-6 flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-3 text-xs text-slate2">
        {configured ? (
          <>
            <Database className="h-4 w-4 text-[#16a34a]" />
            History synced to your database (Postgres / Supabase).
          </>
        ) : configured === false ? (
          <>
            <HardDrive className="h-4 w-4 text-north" />
            Database not configured — history is stored in this browser. Add{" "}
            <code className="mx-1 rounded bg-bg2 px-1.5 py-0.5 font-mono text-[11px] text-north">DATABASE_URL</code>{" "}
            to <code className="mx-1 rounded bg-bg2 px-1.5 py-0.5 font-mono text-[11px] text-north">web/.env.local</code> to sync across devices.
          </>
        ) : (
          <span className="text-faint">Loading…</span>
        )}
      </div>

      {loading ? (
        <Card className="flex items-center justify-center gap-2 py-10 text-sm text-faint">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-pulse/30 border-t-pulse" /> Loading history…
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          title="No apply kits yet"
          body="Open a job in the Jobs tab and hit Apply now or Redesign resume to generate your first kit. It shows up here."
        />
      ) : (
        <div className="space-y-4">
          {items.map((k) => (
            <Card key={k.id} className="p-0">
              <div className="flex flex-wrap items-center gap-3 p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pulse to-north text-white">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-semibold text-ink">
                    {k.jobTitle ?? "Untitled role"}
                    {k.company && <span className="ml-2 text-sm font-normal text-slate2">@ {k.company}</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-faint">
                    {new Date(k.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    ·{" "}
                    {k.fitScore != null && (
                      <span className={k.fitScore >= 65 ? "text-[#16a34a]" : "text-amber-600"}>
                        {k.fitScore}/100 fit ·{" "}
                      </span>
                    )}
                    kit generated
                  </p>
                </div>
                <button
                  onClick={() => setOpenId(openId === k.id ? null : k.id)}
                  className="flex items-center gap-1 rounded-lg border border-line bg-bg2 px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-pulse/40"
                >
                  {openId === k.id ? "Hide" : "View kit"}
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openId === k.id ? "rotate-180" : ""}`} />
                </button>
                <button
                  onClick={() => remove(k.id)}
                  className="text-faint transition-colors hover:text-cyber"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {openId === k.id && (
                <div className="space-y-3 border-t border-line p-5">
                  {blocks.map((b) => {
                    const text =
                      b.key === "resume" ? k.tailoredResume : b.key === "pitch" ? k.pitch : k.coverLetter;
                    if (!text) return null;
                    return (
                      <div key={b.key}>
                        <div className="flex items-center justify-between gap-3">
                          <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                            {b.icon} {b.label}
                          </p>
                          <CopyButton text={text} label="Copy" />
                        </div>
                        <div
                          className={`mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg bg-bg2 p-3 text-sm leading-relaxed text-slate2 ${
                            b.mono ? "font-mono text-xs" : ""
                          }`}
                        >
                          {text}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
