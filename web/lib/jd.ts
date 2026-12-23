/** Small helpers for working with job descriptions and job links on the client. */

const ROLE_WORDS =
  /\b(engineer|developer|manager|analyst|designer|scientist|lead|intern|architect|consultant|specialist|administrator|devops|sre|programmer|writer|marketer|executive|associate|director|head of|officer|coordinator)\b/i;

/** Best-effort title/company from a pasted job description. */
export function guessJobMeta(description: string): { title?: string; company?: string } {
  const lines = description
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 15);

  let title = description.match(/(?:job\s*title|position|role)\s*[:\-–]\s*(.{3,80})/i)?.[1]?.trim();
  if (!title) title = lines.find((l) => l.length <= 80 && ROLE_WORDS.test(l) && !/[.!?]$/.test(l));

  let company = description.match(/(?:company|employer|organi[sz]ation)\s*[:\-–]\s*(.{2,60})/i)?.[1]?.trim();
  if (!company) company = description.match(/^\s*About\s+(?:us\s*[-–:]\s*)?([A-Z][\w&.\- ]{1,40}?)(?:\s*[:\n]|$)/m)?.[1]?.trim();
  if (!company && title) company = title.match(/\s(?:at|@)\s+([A-Z][\w&.\- ]{1,40})$/)?.[1]?.trim();
  if (title && company) {
    const escaped = company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    title = title.replace(new RegExp(`\\s(?:at|@)\\s+${escaped}$`), "");
  }

  return {
    title: title?.replace(/[|•].*$/, "").trim() || undefined,
    company: company && !/^(us|the role|the team|you|this role)$/i.test(company) ? company : undefined,
  };
}

/** Hostname of a URL, or null if it isn't a valid http(s) URL. Never throws. */
export function safeHost(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}
