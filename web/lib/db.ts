import { PrismaClient } from "@prisma/client";
import { existsSync, readFileSync } from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function fallbackFileUrl(): string | undefined {
  try {
    const p = path.join(process.cwd(), ".db-url");
    if (existsSync(p)) {
      const v = readFileSync(p, "utf8").trim();
      return v || undefined;
    }
  } catch {
    /* ignore */
  }
  return undefined;
}

export function resolveDbUrl(): string | undefined {
  return process.env.DATABASE_URL?.trim() || fallbackFileUrl();
}

export function isDbConfigured(): boolean {
  return Boolean(resolveDbUrl());
}

export function getPrisma(): PrismaClient {
  const url = resolveDbUrl();
  if (!url) {
    throw new Error("DATABASE_URL is not configured. Connect a database in the UI or add it to web/.env.local.");
  }
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({ datasources: { db: { url } } });
  }
  return globalForPrisma.prisma;
}
