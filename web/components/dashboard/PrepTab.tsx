"use client";

import { useMemo, useState } from "react";
import { GraduationCap, Lightbulb, MessagesSquare, Mic } from "lucide-react";
import { analyzeJobFit } from "@core/jobs/fit";
import { generatePrep } from "@/lib/prep";
import { useDashboard } from "./Dashboard";
import { Heading, EmptyState, Card, CopyButton } from "./shared";

export default function PrepTab() {
  const { jobs, parsed, selectedJobId, setSelectedJobId, tracker } = useDashboard();
  const [local, setLocal] = useState<string | null>(selectedJobId);

  const job = jobs.find((j) => j.id === local) ?? null;
  const track = job ? tracker.find((t) => t.jobId === job.id) : undefined;

  const plan = useMemo(() => {
    if (!parsed || !job) return null;
    const fit =
      job.fit ??
      analyzeJobFit(parsed, { title: job.title, company: job.company, description: job.description });
    return generatePrep(parsed, job, fit);
  }, [parsed, job]);

  if (jobs.length === 0) {
    return (
      <div>
        <Heading
          eyebrow="// interview prep"
          title="Interview prep"
          sub="Pick a job and get a practice plan built from your resume and the role."
        />
        <EmptyState title="No jobs to prep for" body="Add jobs in the Jobs tab first." />
      </div>
    );
  }

  const fullText = useMemo(() => {
    if (!plan) return "";
    const lines = [`# CareerNorth interview prep — ${plan.role} at ${plan.company}`, ""];
    if (plan.focusAreas.length) {
      lines.push("## Focus areas", ...plan.focusAreas.map((f) => `- ${f}`), "");
    }
    lines.push("## Technical questions");
    plan.technical.forEach((q, i) => lines.push(`${i + 1}. ${q.question}`, ...(q.tip ? [`   Tip: ${q.tip}`] : [])));
    lines.push("", "## Behavioral questions");
    plan.behavioral.forEach((q, i) => lines.push(`${i + 1}. ${q.question}`, ...(q.tip ? [`   Tip: ${q.tip}`] : [])));
    lines.push("", "## Why this role");
    plan.roleFit.forEach((q, i) => lines.push(`${i + 1}. ${q.question}`, ...(q.tip ? [`   Tip: ${q.tip}`] : [])));
    lines.push("", "## Talking points", ...plan.talkingPoints.map((t) => `- ${t}`));
    lines.push("", "## Questions to ask them", ...plan.askThem.map((q) => `- ${q}`));
    return lines.join("\n");
  }, [plan]);

  return (
    <div>
      <Heading
        eyebrow="// interview prep"
        title="Interview prep"
        sub="A practice plan generated from your resume and the target role."
      />

      {parsed ? (
        <>
          <div className="flex flex-wrap gap-2">
            {jobs.map((j) => (
              <button
                key={j.id}
                onClick={() => setLocal(j.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  local === j.id
                    ? "border-pulse/40 bg-pulse/10 font-medium text-pulse"
                    : "border-line bg-card text-slate2 hover:text-ink"
                }`}
              >
                {j.title ?? "Untitled"} {j.fit ? `· ${j.fit.score}` : ""}
              </button>
            ))}
          </div>

          {job && plan ? (
            <div className="mt-6 space-y-5">
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-pulse" />
                  <p className="font-display text-lg font-semibold">{plan.role}</p>
                  <span className="text-sm text-slate2">@ {plan.company}</span>
                  {track && (
                    <span className="rounded-md bg-pulse/10 px-2 py-0.5 text-xs font-medium capitalize text-pulse">
                      {track.status}
                    </span>
                  )}
                  <div className="ml-auto">
                    <CopyButton text={fullText} label="Copy full plan" />
                  </div>
                </div>
              </Card>

              {plan.focusAreas.length > 0 && (
                <Card>
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-north" />
                    <p className="eyebrow">// what to prep first</p>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {plan.focusAreas.map((f) => (
                      <li key={f} className="flex gap-2 text-sm text-slate2">
                        <span className="text-north">›</span> {f}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              <PrepSection
                icon={<Mic className="h-4 w-4 text-pulse" />}
                label="// technical questions"
                items={plan.technical}
              />
              <PrepSection
                icon={<MessagesSquare className="h-4 w-4 text-north" />}
                label="// behavioral questions"
                items={plan.behavioral}
              />
              <PrepSection
                icon={<GraduationCap className="h-4 w-4 text-pulse" />}
                label="// why this role"
                items={plan.roleFit}
              />

              <Card>
                <p className="eyebrow">// talking points</p>
                <ul className="mt-3 space-y-2">
                  {plan.talkingPoints.map((t) => (
                    <li key={t} className="flex gap-2 text-sm text-slate2">
                      <span className="text-pulse">›</span> {t}
                    </li>
                  ))}
                </ul>
              </Card>

              <Card>
                <p className="eyebrow">// questions to ask them</p>
                <ul className="mt-3 space-y-2">
                  {plan.askThem.map((q) => (
                    <li key={q} className="flex gap-2 text-sm text-slate2">
                      <span className="text-pulse">›</span> {q}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate2">Select a job to generate its prep plan.</p>
          )}
        </>
      ) : (
        <EmptyState title="Add a resume first" body="Interview prep is built from your resume and the job." />
      )}
    </div>
  );
}

function PrepSection({
  icon,
  label,
  items,
}: {
  icon: React.ReactNode;
  label: string;
  items: Array<{ question: string; tip?: string }>;
}) {
  return (
    <Card>
      <div className="flex items-center gap-2">
        {icon}
        <p className="eyebrow">{label}</p>
      </div>
      <ol className="mt-3 space-y-4">
        {items.map((q, i) => (
          <li key={q.question} className="flex gap-3">
            <span className="mt-0.5 font-mono text-xs text-pulse">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <p className="text-sm font-medium text-ink">{q.question}</p>
              {q.tip && <p className="mt-1 text-xs leading-relaxed text-faint">{q.tip}</p>}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
