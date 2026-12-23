"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import Logo, { LogoMark } from "@/components/Logo";
import {
  LayoutDashboard,
  FileText,
  Search,
  KanbanSquare,
  GraduationCap,
  UserCircle,
  LogOut,
  History,
  Workflow,
  Cloud,
  CloudOff,
  Loader2,
} from "lucide-react";
import { analyzeJobFit } from "@core/jobs/fit";
import { checkPosting } from "@core/jobs/posting-guard";
import { parseResume } from "@core/resume/parser";
import type { ParsedResume } from "@core/resume/parser";
import { scoreResume } from "@core/ats/scorer";
import type { AtsReport } from "@core/ats/scorer";
import * as store from "@/lib/user-store";
import { candidateConstraints } from "@/lib/candidate";
import type { UserProfile, StoredResume, TrackerEntry, TrackerStatus } from "@/lib/user-store";
import type { LoadedJob, Tab } from "./types";
import OverviewTab from "./OverviewTab";
import PipelineTab from "./PipelineTab";
import ResumesTab from "./ResumesTab";
import JobsTab from "./JobsTab";
import TrackerTab from "./TrackerTab";
import PrepTab from "./PrepTab";
import ProfileTab from "./ProfileTab";
import HistoryTab from "./HistoryTab";
import Onboarding from "./Onboarding";
import { useAutopilot, type AutopilotState } from "./useAutopilot";

interface DashboardCtxValue {
  email: string;
  name: string;
  image: string | null;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>, completeOnboarding?: boolean) => void;
  resumes: StoredResume[];
  activeResume: StoredResume | null;
  parsed: ParsedResume | null;
  baseReport: AtsReport | null;
  addResume: (name: string, text: string) => string;
  setActiveResume: (id: string) => void;
  removeResume: (id: string) => void;
  jobs: LoadedJob[];
  addJobs: (list: LoadedJob[]) => void;
  removeJob: (id: string) => void;
  selectedJobId: string | null;
  setSelectedJobId: (id: string | null) => void;
  tracker: TrackerEntry[];
  trackerFor: (jobId: string) => TrackerEntry | undefined;
  setJobStatus: (jobId: string, status: TrackerStatus) => void;
  setJobNote: (jobId: string, note: string) => void;
  /** Record that a follow-up was sent for an application. */
  logFollowUp: (jobId: string) => void;
  resetWorkspace: () => void;
  syncState: SyncState;
  setActiveTabTo: (t: Tab) => void;
  autopilot: AutopilotState;
}

export type SyncState = "local" | "loading" | "saving" | "synced" | "error";

const DashboardCtx = createContext<DashboardCtxValue | null>(null);

export function useDashboard(): DashboardCtxValue {
  const ctx = useContext(DashboardCtx);
  if (!ctx) throw new Error("useDashboard must be used inside <Dashboard />");
  return ctx;
}

const TABS: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "pipeline", label: "Pipeline", icon: Workflow },
  { id: "resumes", label: "Resumes", icon: FileText },
  { id: "jobs", label: "Jobs", icon: Search },
  { id: "tracker", label: "Tracker", icon: KanbanSquare },
  { id: "prep", label: "Interview prep", icon: GraduationCap },
  { id: "profile", label: "Profile", icon: UserCircle },
  { id: "history", label: "History", icon: History },
];

const NAV_GROUPS: Array<{ label: string; tabs: Tab[] }> = [
  { label: "Home", tabs: ["overview", "pipeline"] },
  { label: "Job search", tabs: ["jobs", "resumes", "tracker"] },
  { label: "Prepare", tabs: ["prep"] },
  { label: "Account", tabs: ["profile", "history"] },
];

type DashboardProps = { email: string; name: string; image: string | null };

/**
 * The dashboard state lives in localStorage, which doesn't exist during server
 * rendering. Rendering it on the server produced different HTML than the
 * client (onboarding vs. dashboard) and a hydration error, so we mount it only
 * in the browser.
 */
export default function Dashboard(props: DashboardProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-slate2">
        <Loader2 className="h-5 w-5 animate-spin text-pulse" />
      </div>
    );
  }
  return <DashboardInner {...props} />;
}

function stripFit(list: LoadedJob[]): LoadedJob[] {
  return list.map(({ fit: _fit, ...j }) => j);
}

function DashboardInner({ email, name, image }: DashboardProps) {
  const [tab, setTab] = useState<Tab>(() => {
    const fromHash = typeof window !== "undefined" ? window.location.hash.slice(1) : "";
    return (TABS.some((t) => t.id === fromHash) ? fromHash : "overview") as Tab;
  });
  const [profile, setProfile] = useState<UserProfile>(() => store.getProfile(email));
  const [resumes, setResumes] = useState<StoredResume[]>(() => store.getResumes(email));
  const [activeResumeId, setActiveResumeId] = useState<string | null>(() =>
    store.getActiveResumeId(email),
  );
  // Jobs are stored without fit scores; scores are derived from the active resume
  // below so they stay correct when the resume changes.
  const [rawJobs, setJobs] = useState<LoadedJob[]>(() => stripFit(store.getJobs<LoadedJob>(email)));
  const [tracker, setTracker] = useState<TrackerEntry[]>(() => store.getTracker(email));
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  useEffect(() => store.setProfile(email, profile), [email, profile]);
  useEffect(() => store.setResumes(email, resumes), [email, resumes]);
  useEffect(() => store.setActiveResumeId(email, activeResumeId), [email, activeResumeId]);
  useEffect(() => store.setJobs(email, rawJobs), [email, rawJobs]);
  useEffect(() => store.setTracker(email, tracker), [email, tracker]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("cn:pending-resume");
    if (!raw) return;
    try {
      const { name, text } = JSON.parse(raw) as { name: string; text: string };
      if (text && text.trim().length >= 40) {
        const entry: StoredResume = {
          id: `res-${Date.now()}`,
          name: name || "resume.txt",
          text,
          createdAt: Date.now(),
        };
        setResumes((prev) => [entry, ...prev]);
        setActiveResumeId(entry.id);
      }
    } catch {
      /* ignore malformed payload */
    }
    localStorage.removeItem("cn:pending-resume");
  }, []);

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === activeResumeId) ?? null,
    [resumes, activeResumeId],
  );

  useEffect(() => {
    if (resumes.length > 0 && !activeResume) setActiveResumeId(resumes[0].id);
  }, [resumes, activeResume]);

  const parsed = useMemo(
    () => (activeResume ? parseResume(activeResume.text) : null),
    [activeResume],
  );
  const baseReport = useMemo(() => (parsed ? scoreResume(parsed) : null), [parsed]);

  const constraints = useMemo(() => candidateConstraints(profile), [profile]);
  const jobs = useMemo<LoadedJob[]>(
    () =>
      parsed
        ? rawJobs.map((j) => {
            const check = checkPosting(j.description ?? "");
            return {
              ...j,
              integrityWarning: check.warning,
              fit: analyzeJobFit(parsed, { title: j.title, company: j.company, description: check.clean }, constraints),
            };
          })
        : rawJobs,
    [rawJobs, parsed, constraints],
  );

  useEffect(() => {
    if (typeof window !== "undefined") window.history.replaceState(null, "", `#${tab}`);
  }, [tab]);

  // ── Cross-device sync (when a database is configured) ───────────────────
  const [syncState, setSyncState] = useState<SyncState>("loading");
  const [loaded, setLoaded] = useState(false);
  const serverReady = useRef(false);
  const applyingRemote = useRef(false);

  const snapshot = useMemo<store.WorkspaceSnapshot>(
    () => ({ profile, resumes, activeResumeId, jobs: rawJobs, tracker, goal: store.getDailyGoal(email) }),
    [profile, resumes, activeResumeId, rawJobs, tracker, email],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/workspace", { cache: "no-store" });
        const body = (await res.json()) as { configured: boolean; data: store.WorkspaceSnapshot | null; updatedAt: number | null };
        if (cancelled) return;
        if (!body.configured) {
          setSyncState("local");
          setLoaded(true);
          return;
        }
        const localAt = store.getLocalUpdatedAt(email);
        if (body.data && (body.updatedAt ?? 0) > localAt) {
          applyingRemote.current = true;
          const d = body.data;
          if (d.profile) setProfile(store.normalizeProfile(d.profile));
          if (Array.isArray(d.resumes)) setResumes(d.resumes);
          if (d.activeResumeId !== undefined) setActiveResumeId(d.activeResumeId);
          if (Array.isArray(d.jobs)) setJobs(stripFit(d.jobs as LoadedJob[]));
          if (Array.isArray(d.tracker)) setTracker(d.tracker);
          if (typeof d.goal === "number") store.setDailyGoal(email, d.goal);
          store.setLocalUpdatedAt(email, body.updatedAt ?? Date.now());
        }
        serverReady.current = true;
        setSyncState("synced");
        setLoaded(true);
      } catch {
        if (!cancelled) {
          setSyncState("local");
          setLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [email]);

  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const push = useCallback(
    (snap: store.WorkspaceSnapshot) => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(async () => {
        setSyncState("saving");
        try {
          const res = await fetch("/api/workspace", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(snap),
          });
          const body = (await res.json()) as { configured: boolean; updatedAt?: number };
          if (res.ok && body.configured) {
            store.setLocalUpdatedAt(email, body.updatedAt ?? Date.now());
            setSyncState("synced");
          } else setSyncState(body.configured === false ? "local" : "error");
        } catch {
          setSyncState("error");
        }
      }, 1200);
    },
    [email],
  );

  useEffect(() => {
    // Nothing is "changed" until we know what the server has.
    if (!loaded) return;
    if (applyingRemote.current) {
      // Skip echoing back the state we just pulled from the server.
      applyingRemote.current = false;
      return;
    }
    store.setLocalUpdatedAt(email, Date.now());
    if (serverReady.current) push(snapshot);
  }, [snapshot, email, push, loaded]);

  function updateProfile(patch: Partial<UserProfile>, completeOnboarding = false) {
    setProfile((prev) => ({
      ...prev,
      ...patch,
      onboarded: completeOnboarding ? true : prev.onboarded,
    }));
  }

  function addResume(rname: string, text: string): string {
    const id = `res-${Date.now()}`;
    const entry: StoredResume = { id, name: rname, text, createdAt: Date.now() };
    setResumes((prev) => [entry, ...prev]);
    setActiveResumeId(id);
    return id;
  }

  function removeResume(id: string) {
    setResumes((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activeResumeId === id) setActiveResumeId(next[0]?.id ?? null);
      return next;
    });
  }

  function addJobs(list: LoadedJob[]) {
    setJobs((prev) => {
      const existing = new Set(prev.map((j) => j.id));
      const fresh = list.filter((j) => !existing.has(j.id));
      return [...fresh, ...prev];
    });
  }

  function removeJob(id: string) {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    setTracker((prev) => prev.filter((t) => t.jobId !== id));
  }

  function upsertTracker(jobId: string, patch: Partial<TrackerEntry>) {
    setTracker((prev) => {
      const existing = prev.find((t) => t.jobId === jobId);
      if (!existing) {
        return [
          { jobId, status: "saved", note: "", updatedAt: Date.now(), ...patch },
          ...prev,
        ];
      }
      return prev.map((t) =>
        t.jobId === jobId ? { ...t, ...patch, updatedAt: Date.now() } : t,
      );
    });
  }

  const trackerFor = (jobId: string) => tracker.find((t) => t.jobId === jobId);

  const autopilot = useAutopilot({
    email,
    profile,
    parsed,
    rawJobs,
    tracker,
    ready: loaded,
    addJobs,
    upsertTracker,
  });

  function resetWorkspace() {
    store.clearUserData(email);
    setProfile(store.DEFAULT_PROFILE);
    setResumes([]);
    setActiveResumeId(null);
    setJobs([]);
    setTracker([]);
    setSelectedJobId(null);
  }

  const value: DashboardCtxValue = {
    email,
    name,
    image,
    profile,
    updateProfile,
    resumes,
    activeResume,
    parsed,
    baseReport,
    addResume,
    setActiveResume: setActiveResumeId,
    removeResume,
    jobs,
    addJobs,
    removeJob,
    selectedJobId,
    setSelectedJobId,
    tracker,
    trackerFor,
    setJobStatus: (jobId, status) => {
      const cur = tracker.find((t) => t.jobId === jobId);
      const patch: Partial<TrackerEntry> = { status };
      if (status !== "saved" && !cur?.appliedAt) patch.appliedAt = Date.now();
      if (status === "interview" || status === "offer") patch.reachedInterview = true;
      upsertTracker(jobId, patch);
    },
    logFollowUp: (jobId) => {
      const cur = tracker.find((t) => t.jobId === jobId);
      upsertTracker(jobId, { followUps: [...(cur?.followUps ?? []), Date.now()] });
    },
    setJobNote: (jobId, note) => upsertTracker(jobId, { note }),
    resetWorkspace,
    syncState,
    setActiveTabTo: setTab,
    autopilot,
  };

  const displayName = profile.name || name || "there";

  return (
    <DashboardCtx.Provider value={value}>
      {!profile.onboarded ? (
        <Onboarding />
      ) : (
      <div className="flex min-h-screen bg-bg">
        {/* Sidebar */}
        <aside className="sticky top-0 flex h-screen w-[64px] shrink-0 flex-col bg-north py-4 text-white sm:w-60 sm:px-3">
          <Link href="/" className="mb-6 flex items-center gap-2 px-2.5" title="CareerNorth home">
            <LogoMark size={28} tone="light" className="sm:hidden" />
            <Logo size={28} tone="light" className="hidden sm:inline-flex" />
          </Link>

          <nav className="flex flex-col gap-4 overflow-y-auto">
            {NAV_GROUPS.map((g) => (
              <div key={g.label}>
                <p className="mb-1.5 hidden px-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/35 sm:block">{g.label}</p>
                <div className="flex flex-col gap-px">
                  {g.tabs.map((id) => {
                    const t = TABS.find((x) => x.id === id)!;
                    const count = id === "jobs" ? jobs.length : id === "tracker" ? tracker.length : id === "resumes" ? resumes.length : 0;
                    const active = tab === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] transition-colors ${
                          active ? "bg-white/[0.08] font-medium text-white shadow-[inset_2px_0_0_var(--color-sun)]" : "text-white/60 hover:bg-white/[0.04] hover:text-white"
                        }`}
                        title={t.label}
                      >
                        <t.icon className={`h-4 w-4 shrink-0 ${active ? "text-sun" : ""}`} strokeWidth={1.8} />
                        <span className="hidden flex-1 text-left sm:block">{t.label}</span>
                        {count > 0 && (
                          <span aria-hidden className="hidden font-mono text-[11px] text-white/35 sm:block">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="mt-auto border-t border-white/10 pt-3">
            <div className="flex items-center gap-2.5 px-1.5">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-white/20" />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sun text-xs font-semibold text-ink">
                  {(displayName[0] ?? "U").toUpperCase()}
                </span>
              )}
              <div className="hidden min-w-0 flex-1 sm:block">
                <p className="truncate text-[13px] font-medium text-white">{displayName}</p>
                <p className="truncate text-[11px] text-white/45">{email}</p>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-white/45 transition-colors hover:bg-white/10 hover:text-white sm:flex"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-line bg-bg/90 px-5 backdrop-blur sm:px-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-faint">
              <span className="hidden sm:inline">Workspace</span>
              <span className="mx-1.5 hidden text-line2 sm:inline">/</span>
              <span className="font-medium text-ink">{TABS.find((t) => t.id === tab)?.label}</span>
            </p>
            <div className="flex items-center gap-4">
              <SyncBadge state={syncState} />
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex h-8 w-8 items-center justify-center rounded-md text-faint hover:text-cyber sm:hidden"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </header>

          <main key={tab} className="tab-in mx-auto max-w-5xl px-5 py-8 sm:px-10 sm:py-10">
            {tab === "overview" && <OverviewTab onNavigate={setTab} />}
            {tab === "pipeline" && <PipelineTab onNavigate={setTab} />}
            {tab === "resumes" && <ResumesTab />}
            {tab === "jobs" && <JobsTab onNavigate={setTab} />}
            {tab === "tracker" && <TrackerTab />}
            {tab === "prep" && <PrepTab />}
            {tab === "profile" && <ProfileTab />}
            {tab === "history" && <HistoryTab />}
          </main>
        </div>
      </div>
      )}
    </DashboardCtx.Provider>
  );
}

function SyncBadge({ state }: { state: SyncState }) {
  const map: Record<SyncState, { icon: typeof Cloud; label: string; title: string; cls: string }> = {
    loading: { icon: Loader2, label: "Loading", title: "Loading your workspace…", cls: "text-faint" },
    saving: { icon: Loader2, label: "Saving", title: "Saving to your account…", cls: "text-faint" },
    synced: { icon: Cloud, label: "Synced", title: "Saved to your account, available on every device.", cls: "text-pulse" },
    local: {
      icon: CloudOff,
      label: "This device",
      title: "Saved in this browser only. Sign in with an account and configure DATABASE_URL to sync across devices.",
      cls: "text-faint",
    },
    error: { icon: CloudOff, label: "Not synced", title: "Couldn't reach the server. Changes are kept in this browser.", cls: "text-amber-600" },
  };
  const m = map[state];
  return (
    <span title={m.title} className={`hidden items-center gap-1.5 text-xs sm:flex ${m.cls}`}>
      <m.icon className={`h-3.5 w-3.5 ${state === "saving" || state === "loading" ? "animate-spin" : ""}`} />
      {m.label}
    </span>
  );
}
