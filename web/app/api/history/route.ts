import { NextRequest, NextResponse } from "next/server";
import { getPrisma, isDbConfigured } from "@/lib/db";
import { getAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

const LOCAL_ONLY = { configured: false, data: [] };

export async function GET() {
  const account = await getAccount();
  if (!account) return NextResponse.json({ ...LOCAL_ONLY, error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured() || account.isDemo) return NextResponse.json(LOCAL_ONLY);

  try {
    const prisma = getPrisma();
    const data = await prisma.application.findMany({
      where: { userEmail: account.email },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return NextResponse.json({
      configured: true,
      data: data.map((a) => ({ ...a, jobId: a.clientJobId ?? a.jobId })),
    });
  } catch (err) {
    console.error("[history] list failed", err);
    return NextResponse.json({ ...LOCAL_ONLY, error: "Database unavailable" }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  const account = await getAccount();
  if (!account) return NextResponse.json({ configured: false, error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured() || account.isDemo) return NextResponse.json({ configured: false });

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ configured: true, error: "Missing id" }, { status: 400 });

  try {
    await getPrisma().application.deleteMany({ where: { id, userEmail: account.email } });
    return NextResponse.json({ configured: true, ok: true });
  } catch (err) {
    console.error("[history] delete failed", err);
    return NextResponse.json({ configured: false, error: "Database unavailable" }, { status: 503 });
  }
}
