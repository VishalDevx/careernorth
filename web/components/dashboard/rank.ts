import type { LoadedJob } from "./types";

/** Best fit first; jobs a deal-breaker rules out sink to the bottom. */
export function byFit(a: LoadedJob, b: LoadedJob): number {
  const blocked = Number(Boolean(a.fit?.blocked)) - Number(Boolean(b.fit?.blocked));
  return blocked || (b.fit?.score ?? 0) - (a.fit?.score ?? 0);
}
