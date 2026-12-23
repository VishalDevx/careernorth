import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getPrisma, isDbConfigured } from "@/lib/db";
import { getAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

/** ~2 MB is plenty for a profile, a handful of resumes and a few hundred jobs. */
const MAX_BYTES = 2 * 1024 * 1024;

export async function GET() {
  const account = await getAccount();
  if (!account) return NextResponse.json({ configured: false, error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured() || account.isDemo) return NextResponse.json({ configured: false, data: null });

  try {
    const row = await getPrisma().workspace.findUnique({ where: { userEmail: account.email } });
    return NextResponse.json({
      configured: true,
      data: row?.data ?? null,
      updatedAt: row?.updatedAt?.getTime() ?? null,
    });
  } catch (err) {
    console.error("[workspace] load failed", err);
    return NextResponse.json({ configured: false, data: null, error: "Database unavailable" }, { status: 503 });
  }
}

export async function PUT(request: NextRequest) {
  const account = await getAccount();
  if (!account) return NextResponse.json({ configured: false, error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured() || account.isDemo) return NextResponse.json({ configured: false });

  const raw = await request.text();
  if (raw.length > MAX_BYTES) {
    return NextResponse.json({ configured: true, error: "Workspace too large to sync" }, { status: 413 });
  }
  let data: Prisma.InputJsonValue;
  try {
    data = JSON.parse(raw) as Prisma.InputJsonValue;
  } catch {
    return NextResponse.json({ configured: true, error: "Invalid JSON" }, { status: 400 });
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ configured: true, error: "Invalid workspace" }, { status: 400 });
  }

  try {
    const prisma = getPrisma();
    await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: { email: account.email, name: account.name },
    });
    const row = await prisma.workspace.upsert({
      where: { userEmail: account.email },
      update: { data },
      create: { userEmail: account.email, data },
    });
    return NextResponse.json({ configured: true, updatedAt: row.updatedAt.getTime() });
  } catch (err) {
    console.error("[workspace] save failed", err);
    return NextResponse.json({ configured: false, error: "Database unavailable" }, { status: 503 });
  }
}
