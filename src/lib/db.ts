import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Prisma client singleton. Server-only: never import from a client component.
 *
 * Uses Neon's serverless driver (WebSockets over port 443), which works from
 * Vercel functions and from networks that block Postgres on port 5432. The
 * WebSocket pool supports interactive transactions (needed for stock changes).
 * Node 22+ provides the global WebSocket the driver uses.
 *
 * In dev, Next.js hot reload re-evaluates modules, so the client is cached on
 * globalThis to avoid opening a new connection pool on every edit.
 */

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env (see .env.example).",
    );
  }
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
