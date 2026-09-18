import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { parseResume } from "@core/resume/parser";
import {
  executeRun,
  newRunId,
  profileDir,
  pruneRuns,
  storeRun,
  getRun,
  type ApplyRun,
} from "@/lib/apply/run";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    query?: string;
    resumeText?: string;
    target?: number;
    minAts?: number;
    platforms?: string[];
    mode?: "automated" | "guided";
  };

  const query = body.query?.trim() ?? "";
  const resumeText = body.resumeText?.trim() ?? "";
  if (!query || resumeText.length < 40) {
    return NextResponse.json({ error: "Query and a resume are required." }, { status: 400 });
  }

  const target = Math.max(1, Math.min(50, Math.round(body.target ?? 5)));
  const minAts = Math.max(50, Math.min(100, Math.round(body.minAts ?? 80)));
  const platforms = (body.platforms?.length ? body.platforms : ["linkedin", "naukri", "indeed"]);
  const mode = body.mode === "guided" ? "guided" : "automated";

  const run: ApplyRun = {
    runId: newRunId(),
    email,
    status: "running",
    mode,
    target,
    minAts,
    query,
    platforms,
    created: Date.now(),
    jobs: [],
    summary: { discovered: 0, applied: 0, needsReview: 0, skipped: 0, failed: 0 },
  };
  storeRun(run);
  pruneRuns(email);

  void executeRun(run, parseResume(resumeText), profileDir());

  return NextResponse.json({ runId: run.runId });
}

export async function GET(request: NextRequest) {
  const runId = request.nextUrl.searchParams.get("runId");
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });
  const run = getRun(runId);
  if (!run) return NextResponse.json({ error: "Run not found" }, { status: 404 });
  return NextResponse.json(run);
}
