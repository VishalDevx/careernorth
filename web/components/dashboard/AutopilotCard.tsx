"use client";

import { useState } from "react";
import { Bot, Loader2, Play, Settings2, ExternalLink, Check, AlertTriangle, Sparkles } from "lucide-react";
import { useDashboard } from "./Dashboard";
import { Card } from "./shared";

function ago(ts: number): string {
  const m = Math.round((Date.now() - ts) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}

function until(ts: number): string {
  const m = Math.round((ts - Date.now()) / 60_000);
  if (m <= 0) return "now";
  if (m < 60) return `in ${m} min`;
  return `in ${Math.round(m / 60)} h`;
}

export default function AutopilotCard() {
  const { autopilot: ap, trackerFor, setJobStatus, setActiveTabTo } = useDashboard();
  const [showSettings, setShowSettings] = useState(false);
  const s = ap.settings;
  const ready = (ap.lastRun?.ready ?? []).filter((j) => {
    const st = trackerFor(j.id)?.status;
    return !st || st === "saved";
  });

  const numCls = "w-16 rounded-md border border-line2 bg-card px-2 py-1 text-center font-mono text-xs outline-none focus:border-pulse";

  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-pulse/10 text-pulse">
          <Bot className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-medium text-ink">Autopilot</p>
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                s.enabled ? "bg-pulse/10 text-pulse" : "bg-bg2 text-faint"
              }`}
            >
              {s.enabled ? "on" : "off"}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-slate2">
            {ap.running
              ? ap.step
              : ap.blocker
                ? ap.blocker
                : `Finds jobs, ranks them against your resume and writes a tailored application for the top ${s.perRun}. ` +
                  (ap.lastRun ? `Last run ${ago(ap.lastRun.at)}` : "Not run yet") +
                  (s.enabled && ap.nextRunAt ? `, next ${until(ap.nextRunAt)}.` : ".")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowSettings((v) => !v)} className="btn-ghost text-xs" aria-label="Autopilot settings">
            <Settings2 className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => void ap.run()} disabled={ap.running || !!ap.blocker} className="btn-primary gap-1.5 text-xs disabled:opacity-40">
            {ap.running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            {ap.running ? "Running…" : "Run now"}
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="mt-4 grid gap-3 rounded-xl border border-line bg-bg2 p-4 text-[13px] text-slate2 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-3">
            Run automatically
            <input type="checkbox" checked={s.enabled} onChange={(e) => ap.setSettings({ enabled: e.target.checked })} />
          </label>
          <label className="flex items-center justify-between gap-3">
            Every (hours)
            <input
              type="number"
              min={1}
              max={168}
              value={s.everyHours}
              onChange={(e) => ap.setSettings({ everyHours: Math.min(168, Math.max(1, Number(e.target.value) || 12)) })}
              className={numCls}
            />
          </label>
          <label className="flex items-center justify-between gap-3">
            Applications per run
            <input
              type="number"
              min={1}
              max={25}
              value={s.perRun}
              onChange={(e) => ap.setSettings({ perRun: Math.min(25, Math.max(1, Number(e.target.value) || 5)) })}
              className={numCls}
            />
          </label>
          <label className="flex items-center justify-between gap-3">
            Minimum fit score
            <input
              type="number"
              min={0}
              max={100}
              value={s.minFit}
              onChange={(e) => ap.setSettings({ minFit: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
              className={numCls}
            />
          </label>
          <label className="flex items-center justify-between gap-3">
            Rewrite each kit with AI
            <input type="checkbox" checked={s.useAi} onChange={(e) => ap.setSettings({ useAi: e.target.checked })} />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            Also search for (comma separated)
            <input
              value={s.extraQueries}
              onChange={(e) => ap.setSettings({ extraQueries: e.target.value })}
              placeholder="e.g. Full Stack Developer, Node.js Engineer"
              className="rounded-md border border-line2 bg-card px-2.5 py-1.5 text-sm outline-none focus:border-pulse"
            />
          </label>
        </div>
      )}

      {ap.lastRun && !ap.running && (
        <div className="mt-4">
          <p className="text-xs text-faint">
            Last run: {ap.lastRun.found} jobs found, {ap.lastRun.fresh} new, {ap.lastRun.ready.length} applications prepared.
          </p>
          {ap.lastRun.errors.slice(0, 3).map((e) => (
            <p key={e} className="mt-1 flex items-center gap-1.5 text-xs text-amber-600">
              <AlertTriangle className="h-3 w-3" /> {e}
            </p>
          ))}
          {ap.lastRun.ready.length === 0 && (
            <p className="mt-1 text-xs text-slate2">
              No new job reached a fit score of {s.minFit}. Lower the minimum or add search terms in settings.
            </p>
          )}
          {ready.length > 0 && (
            <div className="mt-3 divide-y divide-line rounded-xl border border-line">
              {ready.map((j) => (
                <div key={j.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <span className="w-9 font-mono text-xs font-semibold text-pulse">{j.score}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {j.title ?? "Role"}
                      {j.company ? <span className="font-normal text-slate2"> · {j.company}</span> : null}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-faint">
                      {j.ai && <Sparkles className="h-3 w-3" />}
                      {j.ai ? "AI-tailored kit ready" : "Kit ready"}
                      {j.applyType === "direct" ? " · direct apply on the employer's site" : ""}
                    </p>
                  </div>
                  <button onClick={() => setActiveTabTo("history")} className="btn-ghost text-xs">
                    Open kit
                  </button>
                  {(j.applyUrl || j.url) && (
                    <a href={j.applyUrl || j.url} target="_blank" rel="noopener noreferrer" className="btn-ghost gap-1 text-xs">
                      Apply <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button onClick={() => setJobStatus(j.id, "applied")} className="btn-ghost gap-1 text-xs">
                    <Check className="h-3 w-3" /> Applied
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
