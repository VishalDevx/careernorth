"use client";

import { useState } from "react";
import { Plus, Trash2, ChevronLeft, ChevronRight, ExternalLink, StickyNote } from "lucide-react";
import { useDashboard } from "./Dashboard";
import { Heading, EmptyState, Card } from "./shared";
import type { TrackerStatus } from "@/lib/user-store";

const COLUMNS: Array<{ id: TrackerStatus; label: string; dot: string }> = [
  { id: "saved", label: "Saved", dot: "bg-faint" },
  { id: "applied", label: "Applied", dot: "bg-pulse" },
  { id: "interview", label: "Interview", dot: "bg-north" },
  { id: "offer", label: "Offer", dot: "bg-[#16a34a]" },
  { id: "rejected", label: "Rejected", dot: "bg-cyber" },
];

const ORDER: TrackerStatus[] = COLUMNS.map((c) => c.id);

export default function TrackerTab() {
  const { jobs, tracker, trackerFor, setJobStatus, setJobNote, setSelectedJobId } = useDashboard();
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
        eyebrow="// tracker"
        title="Application tracker"
        sub="Move every role through your pipeline and keep notes as you go."
      />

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
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate2">{col.label}</p>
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
                          {job?.source && <span className="uppercase tracking-wider">{job.source}</span>}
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
          <p className="eyebrow">// add from shortlist</p>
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
