"use client";

export interface HistoryKit {
  id: string;
  jobId?: string | null;
  jobTitle?: string | null;
  company?: string | null;
  url?: string | null;
  fitScore?: number | null;
  tailoredResume: string;
  coverLetter: string;
  pitch: string;
  status: string;
  createdAt: string;
}

function slug(email: string): string {
  return email.replace(/[^a-z0-9@._-]/gi, "").toLowerCase();
}

function localKey(email: string): string {
  return `cn:${slug(email)}:history`;
}

function localRead(email: string): HistoryKit[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(localKey(email));
    return raw ? (JSON.parse(raw) as HistoryKit[]) : [];
  } catch {
    return [];
  }
}

function localWrite(email: string, list: HistoryKit[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(localKey(email), JSON.stringify(list));
}

export async function saveApplyKit(
  email: string,
  kit: Omit<HistoryKit, "id" | "createdAt" | "status">,
): Promise<{ configured: boolean; id: string }> {
  try {
    const res = await fetch("/api/history/apply-kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(kit),
    });
    const data = (await res.json()) as { configured: boolean; data?: HistoryKit; error?: string };
    if (res.ok && data.data) {
      return { configured: true, id: data.data.id };
    }
    if (!data.configured) throw new Error("not-configured");
    throw new Error(data.error ?? "Could not save");
  } catch (err) {
    if ((err as Error).message !== "not-configured") {
      // still fall back to local storage if the API is reachable but DB is missing
    }
    const local: HistoryKit = {
      id: `local-${Date.now()}`,
      status: "kit-generated",
      createdAt: new Date().toISOString(),
      ...kit,
    };
    localWrite(email, [local, ...localRead(email)]);
    return { configured: false, id: local.id };
  }
}

export async function listHistory(email: string): Promise<{ configured: boolean; data: HistoryKit[] }> {
  try {
    const res = await fetch(`/api/history?email=${encodeURIComponent(email)}`);
    const data = (await res.json()) as { configured: boolean; data?: HistoryKit[]; error?: string };
    if (data.configured && data.data) return { configured: true, data: data.data };
    if (!data.configured) throw new Error("not-configured");
    return { configured: true, data: [] };
  } catch {
    return { configured: false, data: localRead(email) };
  }
}

export async function deleteHistory(
  email: string,
  id: string,
): Promise<{ configured: boolean }> {
  try {
    const res = await fetch(`/api/history?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = (await res.json()) as { configured: boolean };
    if (data.configured) return { configured: true };
    throw new Error("not-configured");
  } catch {
    localWrite(
      email,
      localRead(email).filter((k) => k.id !== id),
    );
    return { configured: false };
  }
}
