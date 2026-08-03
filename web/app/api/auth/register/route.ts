import { NextResponse } from "next/server";
import { isDbConfigured, getPrisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";

export async function POST(req: Request) {
  try {
    if (!isDbConfigured()) {
      return NextResponse.json(
        { error: "Database is not configured. Add DATABASE_URL to web/.env.local to enable username & password accounts." },
        { status: 503 },
      );
    }

    let body: { name?: string; username?: string; email?: string; password?: string };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const name = String(body.name ?? "").trim();
    const username = String(body.username ?? "").trim().toLowerCase();
    const email = String(body.email ?? "").toLowerCase().trim();
    const password = String(body.password ?? "");

    if (!/^[a-z0-9_.-]{3,20}$/.test(username)) {
      return NextResponse.json(
        { error: "Username must be 3-20 characters using letters, numbers, dot, dash, or underscore." },
        { status: 400 },
      );
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    const prisma = getPrisma();
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { email: true, username: true },
    });
    if (existing) {
      const field = existing.email === email ? "email" : "username";
      return NextResponse.json({ error: `That ${field} is already registered.` }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    await prisma.user.create({
      data: { email, username, name: name || null, passwordHash, image: null },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not create the account. Please try again." }, { status: 500 });
  }
}
