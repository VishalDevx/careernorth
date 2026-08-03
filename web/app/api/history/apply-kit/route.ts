import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma, isDbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ configured: false, error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured()) return NextResponse.json({ configured: false, data: null });

  const body = (await request.json()) as {
    jobId?: string;
    jobTitle?: string;
    company?: string;
    url?: string;
    fitScore?: number;
    tailoredResume: string;
    coverLetter: string;
    pitch: string;
  };

  if (!body.tailoredResume || !body.coverLetter) {
    return NextResponse.json({ configured: true, error: "Missing kit fields" }, { status: 400 });
  }

  try {
    const prisma = getPrisma();
    await prisma.user.upsert({
      where: { email },
      update: { name: session.user.name ?? undefined },
      create: { email, name: session.user.name ?? null },
    });

    const application = await prisma.application.create({
      data: {
        userEmail: email,
        jobId: body.jobId ?? null,
        jobTitle: body.jobTitle ?? null,
        company: body.company ?? null,
        url: body.url ?? null,
        fitScore: body.fitScore ?? null,
        tailoredResume: body.tailoredResume,
        coverLetter: body.coverLetter,
        pitch: body.pitch ?? "",
      },
    });

    await prisma.activity.create({
      data: {
        userEmail: email,
        kind: "apply-kit",
        message: `Generated application kit for ${body.jobTitle ?? "a role"}`,
        meta: { jobId: body.jobId ?? null, company: body.company ?? null },
      },
    });

    return NextResponse.json({ configured: true, data: application });
  } catch (err) {
    return NextResponse.json(
      { configured: false, data: null, error: err instanceof Error ? err.message : "DB error" },
      { status: 500 },
    );
  }
}
