import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma, isDbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

const OFF: Record<string, unknown> = {
  configured: false,
  data: [],
};

export async function GET() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ configured: false, data: [], error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured()) return NextResponse.json(OFF);

  try {
    const prisma = getPrisma();
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email },
    });
    const data = await prisma.application.findMany({
      where: { userEmail: email },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ configured: true, data });
  } catch (err) {
    return NextResponse.json(
      { configured: false, data: [], error: err instanceof Error ? err.message : "DB error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ configured: false, error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured()) return NextResponse.json(OFF);

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ configured: true, error: "Missing id" }, { status: 400 });

  try {
    const prisma = getPrisma();
    await prisma.application.deleteMany({ where: { id, userEmail: email } });
    return NextResponse.json({ configured: true, ok: true });
  } catch (err) {
    return NextResponse.json(
      { configured: false, error: err instanceof Error ? err.message : "DB error" },
      { status: 500 },
    );
  }
}
