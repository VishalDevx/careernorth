"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { CloudUpload, FileText, Loader2, Lock } from "lucide-react";
import { readResumeFile, useDropzone } from "@/lib/resume-file";

const SAMPLE_RESUME = `Vishal Sharma
vishal@example.com
+91 98765 43210
Bangalore, IN
github.com/vishalsharma

SUMMARY
Full-stack engineer with 4+ years building web products with TypeScript, React, Next.js and Node.

EXPERIENCE
Nimbus Cloud — Full-Stack Engineer (2022 - 2024)
  - Built a Next.js dashboard used by 12k monthly users; cut load time 60%.
  - Led a GraphQL API in Node serving 2M requests/day.
  - Dockerized services and deployed to Kubernetes.

FlowForge Labs — Software Engineer (2020 - 2022)
  - Developed React + Tailwind interfaces for a workflow automation tool.
  - Improved CI/CD with GitHub Actions; test coverage 40% to 85%.

EDUCATION
B.Tech Computer Science, Bangalore University (2020)

SKILLS
TypeScript, React, Next.js, Node, GraphQL, PostgreSQL, Docker, Kubernetes, Tailwind, CI/CD
`;

export default function HeroDropzone() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  function goApp() {
    router.push("/app");
    router.refresh();
  }

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const { text, name } = await readResumeFile(file);
      if (text.trim().length < 40) throw new Error("The file looks empty. Is it a text-based resume?");
      localStorage.setItem("cn:pending-resume", JSON.stringify({ name, text }));
      if (status === "authenticated") {
        goApp();
      } else {
        router.push("/login?next=/app");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  function useSample() {
    localStorage.setItem("cn:pending-resume", JSON.stringify({ name: "vishal-resume.txt", text: SAMPLE_RESUME }));
    if (status === "authenticated") {
      goApp();
    } else {
      router.push("/login?next=/app");
    }
  }

  const { onDrop, onDragOver, onSelect, openPicker } = useDropzone(handleFile, inputRef);

  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onClick={openPicker}
      role="button"
      tabIndex={0}
      aria-label="Upload your resume"
      onKeyDown={(e) => e.key === "Enter" && openPicker()}
      className="group relative cursor-pointer rounded-xl border border-ink/80 bg-card shadow-[var(--shadow-pop)] transition-transform hover:-translate-y-0.5"
    >
      <input ref={inputRef} type="file" accept=".pdf,.txt,.md" className="hidden" onChange={onSelect} />
      <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-faint">
        <span>Resume scan</span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-sun" /> ready
        </span>
      </div>
      <div className="p-2">
      <div className="chart-grid rounded-lg border border-dashed border-line2 px-6 py-10 text-center transition-colors group-hover:border-sun group-hover:bg-mint/40">
        {busy ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <Loader2 className="h-6 w-6 animate-spin text-pulse" />
            <p className="text-sm text-slate2">Reading your resume…</p>
          </div>
        ) : (
          <>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-ink text-sun">
              {fileName ? <FileText className="h-5 w-5" /> : <CloudUpload className="h-5 w-5" />}
            </div>
            <p className="text-[15px] font-medium text-ink">{fileName ? `Ready: ${fileName}` : "Drop your resume to get scored"}</p>
            <p className="mt-1 text-[13px] text-faint">PDF, TXT or Markdown · or click to choose a file</p>
            <div className="mt-5 flex justify-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  useSample();
                }}
                className="text-[13px] font-medium text-pulse underline decoration-pulse/30 underline-offset-4 hover:decoration-pulse"
              >
                No resume handy? Use a sample
              </button>
            </div>
          </>
        )}
        {error && <p className="mt-4 text-sm text-cyber">{error}</p>}
      </div>
      </div>
      <p className="flex items-center justify-center gap-1.5 px-3 pb-1 pt-2.5 text-[12px] text-faint">
        <Lock className="h-3 w-3" />
        {status === "unauthenticated" ? "You'll sign in first. Your resume stays in your own workspace." : "Opens in your private workspace."}
      </p>
    </div>
  );
}
