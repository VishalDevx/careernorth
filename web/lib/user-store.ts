"use client";

export interface UserProfile {
  name: string;
  headline: string;
  targetRole: string;
  experience: "entry" | "mid" | "senior" | "lead";
  location: string;
  workModes: ("remote" | "hybrid" | "onsite")[];
  platforms: string[];
  bio: string;
  onboarded: boolean;
  /** Details most application forms ask for; reused to prefill answers. */
  apply: ApplyDetails;
}

export interface ApplyDetails {
  phone: string;
  linkedin: string;
  github: string;
  portfolio: string;
  noticePeriod: string;
  currentSalary: string;
  expectedSalary: string;
  workAuthorization: string;
  /** Languages you can work in, comma-separated, e.g. "English, Hindi". */
  languages: string;
  relocate: "yes" | "no" | "depends";
  yearsExperience: string;
  pronouns: string;
}

export const DEFAULT_APPLY: ApplyDetails = {
  phone: "",
  linkedin: "",
  github: "",
  portfolio: "",
  noticePeriod: "",
  currentSalary: "",
  expectedSalary: "",
  workAuthorization: "",
  languages: "",
  relocate: "depends",
  yearsExperience: "",
  pronouns: "",
};

export interface StoredResume {
  id: string;
  name: string;
  text: string;
  createdAt: number;
}

export type TrackerStatus = "saved" | "applied" | "interview" | "offer" | "rejected";

export interface TrackerEntry {
  jobId: string;
  status: TrackerStatus;
  note: string;
  updatedAt: number;
  /** When it was first marked applied; follow-up timing counts from here. */
  appliedAt?: number;
  /** Times a follow-up was sent. */
  followUps?: number[];
  /** Got to an interview at some point, even if later rejected. */
  reachedInterview?: boolean;
}

export const DEFAULT_PROFILE: UserProfile = {
  name: "",
  headline: "",
  targetRole: "",
  experience: "mid",
  location: "",
  workModes: ["remote", "hybrid"],
  platforms: ["linkedin", "naukri", "indeed"],
  bio: "",
  onboarded: false,
  apply: DEFAULT_APPLY,
};

function slug(email: string): string {
  return email.replace(/[^a-z0-9@._-]/gi, "").toLowerCase();
}

function key(email: string, k: string): string {
  return `cn:${slug(email)}:${k}`;
}

function read<T>(email: string, k: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key(email, k));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(email: string, k: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key(email, k), JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled (private mode): keep working in memory.
  }
}

export function getProfile(email: string): UserProfile {
  return normalizeProfile(read<Partial<UserProfile>>(email, "profile", DEFAULT_PROFILE));
}

/** Fill fields added in newer versions so older saved profiles keep working. */
export function normalizeProfile(p: Partial<UserProfile> | null | undefined): UserProfile {
  return { ...DEFAULT_PROFILE, ...(p ?? {}), apply: { ...DEFAULT_APPLY, ...(p?.apply ?? {}) } };
}

export function setProfile(email: string, profile: UserProfile) {
  write(email, "profile", profile);
}

export function getResumes(email: string): StoredResume[] {
  return read<StoredResume[]>(email, "resumes", []);
}

export function setResumes(email: string, resumes: StoredResume[]) {
  write(email, "resumes", resumes);
}

export function getActiveResumeId(email: string): string | null {
  return read<string | null>(email, "active-resume", null);
}

export function setActiveResumeId(email: string, id: string | null) {
  write(email, "active-resume", id);
}

export function getJobs<T>(email: string): T[] {
  return read<T[]>(email, "jobs", []);
}

export function setJobs<T>(email: string, jobs: T[]) {
  write(email, "jobs", jobs);
}

export function getTracker(email: string): TrackerEntry[] {
  return read<TrackerEntry[]>(email, "tracker", []);
}

export function setTracker(email: string, tracker: TrackerEntry[]) {
  write(email, "tracker", tracker);
}

const DAILY_DEFAULT_GOAL = 20;

export function getDailyGoal(email: string): number {
  const v = read<number>(email, "goal", DAILY_DEFAULT_GOAL);
  return Number.isFinite(v) && v >= 1 && v <= 100 ? v : DAILY_DEFAULT_GOAL;
}

export function setDailyGoal(email: string, n: number) {
  write(email, "goal", Math.max(1, Math.min(100, Math.round(n))));
}

export interface WorkspaceSnapshot {
  profile: UserProfile;
  resumes: StoredResume[];
  activeResumeId: string | null;
  jobs: unknown[];
  tracker: TrackerEntry[];
  goal: number;
}

/** When this browser last changed the workspace (ms). Used to resolve sync conflicts. */
export function getLocalUpdatedAt(email: string): number {
  return read<number>(email, "updated-at", 0);
}

export function setLocalUpdatedAt(email: string, ts: number) {
  write(email, "updated-at", ts);
}

export function clearUserData(email: string) {
  if (typeof window === "undefined") return;
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(`cn:${slug(email)}`)) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
