import { NextRequest, NextResponse } from "next/server";
import { getPrisma, isDbConfigured } from "@/lib/db";
import { getAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

const MAX_FIELD = 50_000;
const str = (v: unknown, max = 500) => (typeof v === "string" && v.trim() ? v.slice(0, max) : null);

export async function POST(request: NextRequest) {
  const account = await getAccount();
  if (!account) return NextResponse.json({ configured: false, error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured() || account.isDemo) return NextResponse.json({ configured: false, data: null });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ configured: true, error: "Invalid JSON" }, { status: 400 });
  }

  const tailoredResume = str(body.tailoredResume, MAX_FIELD);
  const coverLetter = str(body.coverLetter, MAX_FIELD);
  if (!tailoredResume || !coverLetter) {
    return NextResponse.json({ configured: true, error: "Missing kit fields" }, { status: 400 });
  }
  const fitScore = typeof body.fitScore === "number" && Number.isFinite(body.fitScore) ? Math.round(body.fitScore) : null;

  try {
    const prisma = getPrisma();
    await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: { email: account.email, name: account.name },
    });

    // The client-side job id isn't a DB Job row, so it's stored only as metadata.
    const application = await prisma.application.create({
      data: {
        userEmail: account.email,
        jobTitle: str(body.jobTitle),
        company: str(body.company),
        url: str(body.url, 2000),
        fitScore,
        tailoredResume,
        coverLetter,
        pitch: str(body.pitch, MAX_FIELD) ?? "",
        clientJobId: str(body.jobId, 200),
      },
    });

    await prisma.activity.create({
      data: {
        userEmail: account.email,
        kind: "apply-kit",
        message: `Generated application kit for ${str(body.jobTitle) ?? "a role"}`,
        meta: { jobId: str(body.jobId, 200), company: str(body.company) },
      },
    });

    return NextResponse.json({ configured: true, data: { ...application, jobId: application.clientJobId } });
  } catch (err) {
    console.error("[history] save failed", err);
    return NextResponse.json({ configured: false, data: null, error: "Database unavailable" }, { status: 503 });
  }
}
