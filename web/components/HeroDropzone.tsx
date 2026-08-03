"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { CloudUpload, FileText, Loader2, ArrowRight, Lock } from "lucide-react";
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
      if (text.trim().length < 40) throw new Error("The file looks empty — is it a plain text resume?");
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
      onKeyDown={(e) => e.key === "Enter" && openPicker()}
      className="group relative cursor-pointer rounded-2xl border border-line2 bg-card p-10 text-center shadow-[var(--shadow-card)] transition-all duration-300 hover:border-pulse/40 hover:shadow-[0_16px_40px_rgba(37,99,235,0.12)] animate-pulse-glow"
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.md,.docx"
        className="hidden"
        onChange={onSelect}
      />
      {busy ? (
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-pulse" />
          <p className="text-sm text-slate2">Reading your resume…</p>
        </div>
      ) : (
        <>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-pulse to-north text-white shadow-[0_8px_20px_rgba(37,99,235,0.25)] transition-transform duration-300 group-hover:scale-110">
            {fileName ? <FileText className="h-6 w-6" /> : <CloudUpload className="h-6 w-6" />}
          </div>
          <p className="text-base font-medium text-ink">
            {fileName ? `Ready: ${fileName}` : "Drop your resume here"}
          </p>
          <p className="mt-1 text-sm text-slate2">
            or click to browse · <span className="text-faint">PDF / TXT / MD</span>
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={(e) => {
                e.stopPropagation();
                useSample();
              }}
              className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
            >
              Try the sample resume
            </button>
            <span className="flex items-center gap-1.5 text-xs text-faint">
              <Lock className="h-3 w-3" /> Private workspace after sign-in
            </span>
          </div>
          {status === "unauthenticated" && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-pulse/25 bg-pulse/5 px-3 py-1 text-xs text-pulse">
              <Lock className="h-3 w-3" /> You&apos;ll sign in before your dashboard opens
            </p>
          )}
        </>
      )}
      {error && <p className="mt-4 text-sm text-cyber">{error}</p>}
    </div>
  );
}
