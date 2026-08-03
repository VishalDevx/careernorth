import type { AtsReport } from "./ats/scorer.js";
import { atsGrade } from "./ats/scorer.js";
import type { JobFit } from "./jobs/fit.js";
import type { TailoredResume } from "./tailor/tailor.js";

export function printAtsReport(report: AtsReport): void {
  console.log("");
  console.log("ATS RESUME SCORE");
  console.log("  " + bar(report.total) + `  ${report.total}/100 — ${atsGrade(report.total)}`);
  console.log("");
  for (const key of ["contact", "sections", "keywords", "actionVerbs", "quantification", "bullets", "length", "formatting"] as const) {
    const c = report.breakdown[key];
    console.log(`  ${label(key).padEnd(18)} ${c.earned}/${c.max}  ${c.notes.join(" ")}`);
  }
  if (report.matchedSkills.length > 0) {
    console.log(`\nMatched skills: ${report.matchedSkills.join(", ")}`);
  }
  if (report.missingSkills.length > 0) {
    console.log(`Missing skills: ${report.missingSkills.join(", ")}`);
  }
  if (report.improvements.length > 0) {
    console.log("\nTop improvements:");
    report.improvements.slice(0, 6).forEach((i, n) => console.log(`  ${n + 1}. ${i}`));
  }
}

export function printJobFit(fit: JobFit): void {
  console.log("");
  console.log("JOB FIT ANALYSIS");
  console.log("  " + bar(fit.score) + `  ${fit.score}/100 — grade ${fit.grade} — ${verdictLabel(fit.verdict)}`);
  console.log("");
  fit.reasoning.forEach((r) => console.log(`  • ${r}`));
  if (fit.seniority.length > 0) console.log(`  • Seniority signals: ${fit.seniority.join(", ")}`);
  if (fit.matchedSkills.length > 0) console.log(`  • Strong on: ${fit.matchedSkills.slice(0, 8).join(", ")}`);
  if (fit.missingSkills.length > 0) console.log(`  • Missing: ${fit.missingSkills.slice(0, 8).join(", ")}`);
}

export function printTailored(t: TailoredResume): void {
  console.log("\nTAILORED RESUME");
  console.log("\nSummary draft:");
  console.log("  " + t.summaryDraft);
  console.log("\nHighlight skills:");
  console.log("  " + t.highlightSkills.join(", "));
  console.log("\nBullet guidance:");
  t.bulletGuidance.forEach((b) => console.log(`  • ${b}`));
  console.log("\nStructure notes:");
  t.structureNotes.forEach((s) => console.log(`  • ${s}`));
  console.log("\nRECRUITER PITCH");
  console.log("  " + t.pitch);
  console.log("\nCOVER LETTER\n");
  console.log(t.coverLetter);
}

function label(key: string): string {
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}

function bar(value: number): string {
  const filled = Math.round(value / 10);
  return "█".repeat(filled) + "░".repeat(10 - filled);
}

function verdictLabel(v: JobFit["verdict"]): string {
  if (v === "recommended") return "Apply — strong fit";
  if (v === "possible") return "Borderline — consider";
  return "Skip — weak fit";
}
