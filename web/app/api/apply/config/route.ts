import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { llmConfigured, llmProvider } from "@core/apply/llm";
import { existsSync } from "node:fs";
import { profileDir } from "@/lib/apply/run";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const provider = llmProvider();
  return NextResponse.json({
    llmConfigured: llmConfigured(),
    provider,
    profileExists: existsSync(profileDir()),
    platforms: [
      "linkedin",
      "naukri",
      "indeed",
      "cutshort",
      "wellfound",
      "instahyre",
      "ycombinator",
      "remoteok",
      "flexjobs",
      "hired",
      "google",
    ],
  });
}
