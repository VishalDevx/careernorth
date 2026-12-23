"use client";

import { useState } from "react";
import { Plus, Trash2, ChevronLeft, ChevronRight, ExternalLink, StickyNote, BellRing, Send, Archive } from "lucide-react";
import { daysQuiet, followUpDraft, followUpDue, isStale, MAX_FOLLOW_UPS, STALE_AFTER_DAYS } from "@core/tracker/followup";
import { useDashboard } from "./Dashboard";
import { Heading, EmptyState, Card, CopyButton } from "./shared";
import type { TrackerStatus } from "@/lib/user-store";

const COLUMNS: Array<{ id: TrackerStatus; label: string; dot: string }> = [
  { id: "saved", label: "Saved", dot: "bg-faint" },
  { id: "applied", label: "Applied", dot: "bg-pulse" },
  { id: "interview", label: "Interview", dot: "bg-north" },
  { id: "offer", label: "Offer", dot: "bg-pulse" },
  { id: "rejected", label: "Rejected", dot: "bg-cyber" },
];

const ORDER: TrackerStatus[] = COLUMNS.map((c) => c.id);

export default function TrackerTab() {
  const { jobs, tracker, trackerFor, setJobStatus, setJobNote, logFollowUp, profile } = useDashboard();
  const now = Date.now();
  const due = tracker.filter((t) => followUpDue(t, now));
  const stale = tracker.filter((t) => isStale(t, now));

  function closeStale() {
    for (const t of stale) {
      const days = daysQuiet(t, now);
      setJobStatus(t.jobId, "rejected");
      setJobNote(t.jobId, [t.note, `No reply after ${days} days; closed.`].filter(Boolean).join(" "));
    }
  }
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const trackedIds = new Set(tracker.map((t) => t.jobId));
  const untracked = jobs.filter((j) => !trackedIds.has(j.id));

  function move(jobId: string, dir: -1 | 1) {
    const cur = trackerFor(jobId);
    const idx = cur ? ORDER.indexOf(cur.status) : 0;
    const next = Math.max(0, Math.min(ORDER.length - 1, idx + dir));
    setJobStatus(jobId, ORDER[next]);
  }

  function startNote(jobId: string) {
    setEditingNote(jobId);
    setNoteDraft(trackerFor(jobId)?.note ?? "");
  }

  return (
    <div>
      <Heading
        eyebrow="Tracker"
        title="Application tracker"
        sub="Move every role through your pipeline and keep notes as you go."
      />

      {(due.length > 0 || stale.length > 0) && (
        <Card className="mb-6">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-pulse" />
            <p className="eyebrow">Needs a nudge</p>
          </div>
          {due.length > 0 && (
            <p className="mt-2 text-sm text-slate2">
              {due.length} application{due.length > 1 ? "s have" : " has"} been quiet for 10+ days. One short, polite follow-up
              is normal; two is the limit.
            </p>
          )}
          <div className="mt-3 space-y-2">
            {due.map((t) => {
              const job = jobs.find((j) => j.id === t.jobId);
              const sent = t.followUps?.length ?? 0;
              const draft = followUpDraft({
                company: job?.company,
                role: job?.title,
                name: profile.name,
                appliedAt: t.appliedAt,
                sent,
              });
              return (
                <div key={t.jobId} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-bg2/60 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {job?.title ?? "Untitled role"}
                      {job?.company ? <span className="font-normal text-slate2"> · {job.company}</span> : null}
                    </p>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-faint">
                      {daysQuiet(t, now)} days quiet · {sent}/{MAX_FOLLOW_UPS} follow-ups sent
                    </p>
                  </div>
                  <CopyButton text={draft} label="Copy follow-up" />
                  <button onClick={() => logFollowUp(t.jobId)} className="btn-ghost gap-1.5 text-xs" title="Record that you sent it">
                    <Send className="h-3.5 w-3.5" /> I sent it
                  </button>
                </div>
              );
            })}
          </div>
          {stale.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-sm text-slate2">
              <Archive className="h-4 w-4 text-faint" />
              <p className="flex-1">
                {stale.length} application{stale.length > 1 ? "s have" : " has"} had no reply for {STALE_AFTER_DAYS}+ days. Close{" "}
                {stale.length > 1 ? "them" : "it"} to keep the pipeline honest.
              </p>
              <button onClick={closeStale} className="btn-ghost text-xs">
                Close as no reply
              </button>
            </div>
          )}
        </Card>
      )}

      {tracker.length === 0 ? (
        <EmptyState
          title="Nothing tracked yet"
          body="Use the status dropdown on any job in the Jobs tab, or add shortlist items below."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {COLUMNS.map((col) => {
            const items = tracker.filter((t) => t.status === col.id);
            return (
              <div key={col.id} className="min-h-[160px] rounded-2xl border border-line bg-bg2/50 p-3">
                <div className="mb-3 flex items-center gap-2 px-1">
                  <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                  <p className="text-xs font-semibold text-slate2">{col.label}</p>
                  <span className="ml-auto rounded-md bg-card px-1.5 py-0.5 font-mono text-[10px] text-faint">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((t) => {
                    const job = jobs.find((j) => j.id === t.jobId);
                    return (
                      <div key={t.jobId} className="rounded-xl border border-line bg-card p-3 shadow-sm">
                        <p className="text-sm font-medium leading-snug text-ink">{job?.title ?? "Untitled role"}</p>
                        {job?.company && <p className="text-xs text-slate2">{job.company}</p>}
                        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-faint">
                          {job?.fit && <span className="font-mono">fit {job.fit.score}</span>}
                          {job?.source && <span className="">{job.source}</span>}
                          {t.status === "applied" && (
                            <span className={`ml-auto font-mono ${daysQuiet(t, now) >= 10 ? "text-pulse" : ""}`}>
                              {daysQuiet(t, now)}d quiet
                            </span>
                          )}
                        </div>

                        {editingNote === t.jobId ? (
                          <div className="mt-2">
                            <textarea
                              autoFocus
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              className="h-14 w-full resize-none rounded-lg border border-line bg-bg2 p-2 text-xs outline-none focus:border-pulse/50"
                              placeholder="Interview date, contact, next step…"
                            />
                            <button
                              onClick={() => {
                                setJobNote(t.jobId, noteDraft.trim());
                                setEditingNote(null);
                              }}
                              className="mt-1 rounded-md bg-pulse/10 px-2 py-1 text-[11px] font-medium text-pulse hover:bg-pulse/15"
                            >
                              Save note
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startNote(t.jobId)}
                            className="mt-2 flex w-full items-center gap-1.5 rounded-lg border border-dashed border-line2 px-2 py-1.5 text-left text-[11px] text-faint transition-colors hover:border-pulse/40 hover:text-slate2"
                          >
                            <StickyNote className="h-3 w-3 shrink-0" />
                            <span className="truncate">{t.note || "Add a note"}</span>
                          </button>
                        )}

                        <div className="mt-2 flex items-center gap-1">
                          <button onClick={() => move(t.jobId, -1)} className="rounded-md border border-line p-1 text-faint hover:text-ink" title="Previous stage">
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => move(t.jobId, 1)} className="rounded-md border border-line p-1 text-faint hover:text-ink" title="Next stage">
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                          {job?.url && (
                            <a href={job.url} target="_blank" rel="noreferrer" className="ml-auto rounded-md border border-line p-1 text-faint hover:text-pulse" title="Open job">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => setJobStatus(t.jobId, "rejected")}
                            className="rounded-md border border-line p-1 text-faint hover:text-cyber"
                            title="Mark rejected"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {untracked.length > 0 && (
        <Card className="mt-6">
          <p className="eyebrow">Add from shortlist</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {untracked.slice(0, 12).map((j) => (
              <button
                key={j.id}
                onClick={() => {
                  setJobStatus(j.id, "saved");
                }}
                className="flex items-center gap-1.5 rounded-lg border border-line bg-bg2 px-3 py-1.5 text-xs text-slate2 transition-colors hover:border-pulse/40 hover:text-ink"
              >
                <Plus className="h-3 w-3 text-pulse" />
                <span className="max-w-40 truncate">{j.title ?? "Untitled role"}</span>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
