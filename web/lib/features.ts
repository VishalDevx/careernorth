import { FileSearch, Search, PenLine, Rocket } from "lucide-react";
import type { ComponentType } from "react";

export type FeatureKey = "ats" | "match" | "tailor" | "track";

export const FEATURE_META: Record<
  FeatureKey,
  { icon: ComponentType<{ className?: string }>; grad: string }
> = {
  ats: { icon: FileSearch, grad: "from-pulse to-north" },
  match: { icon: Search, grad: "from-north to-pulse" },
  tailor: { icon: PenLine, grad: "from-pulse to-cyber" },
  track: { icon: Rocket, grad: "from-cyber to-pulse" },
};
