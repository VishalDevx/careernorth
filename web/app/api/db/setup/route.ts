import { NextResponse } from "next/server";
import { spawnSync } from "child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "fs";
import path from "path";

const ENV_PATH = path.join(process.cwd(), ".env.local");
const URL_PATH = path.join(process.cwd(), ".db-url");

function upsertEnv(envPath: string, url: string) {
  const line = `DATABASE_URL="${url.replace(/"/g, '\\"')}"`;
  let content = "";
  if (existsSync(envPath)) content = readFileSync(envPath, "utf8");
  if (/^DATABASE_URL=/m.test(content)) {
    writeFileSync(envPath, content.replace(/^DATABASE_URL=.*$/m, line));
  } else {
    appendFileSync(envPath, (content.endsWith("\n") ? "" : "\n") + line + "\n");
  }
}

export async function POST(req: Request) {
  try {
    let url = "";
    try {
      const body = (await req.json()) as { url?: string };
      url = String(body.url ?? "").trim();
    } catch {
      /* fall through with empty url */
    }
    if (!url) url = process.env.DATABASE_URL?.trim() ?? "";
    if (!url) {
      return NextResponse.json(
        { error: "Paste your Postgres or Supabase connection string to continue." },
        { status: 400 },
      );
    }
    if (!url.startsWith("postgres://") && !url.startsWith("postgresql://")) {
      return NextResponse.json(
        { error: "That doesn't look like a Postgres connection string. It should start with postgres:// or postgresql://." },
        { status: 400 },
      );
    }

    writeFileSync(URL_PATH, url, "utf8");
    upsertEnv(ENV_PATH, url);

    const prismaBin = path.join(process.cwd(), "node_modules", ".bin", "prisma");
    const res = spawnSync(prismaBin, ["db", "push", "--skip-generate"], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: url },
      encoding: "utf8",
      timeout: 120_000,
    });

    if (res.status !== 0) {
      const detail = (res.stderr ?? res.stdout ?? "")
        .split("\n")
        .filter(Boolean)
        .slice(-4)
        .join(" ")
        .slice(0, 400);
      return NextResponse.json(
        { error: detail || "Could not connect to the database. Check the connection string." },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Database connected and ready. Create your account below.",
    });
  } catch (e) {
    return NextResponse.json(
      { error: String(e instanceof Error ? e.message : e).slice(0, 300) },
      { status: 500 },
    );
  }
}
