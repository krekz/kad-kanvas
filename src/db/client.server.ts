import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import { databaseUrl } from "../lib/env.server";
import * as schema from "./schema";

declare global {
  var __kadKanvasDb: ReturnType<typeof createDb> | undefined;
  var __kadKanvasDbReady: Promise<void> | undefined;
}

function createDb() {
  const url = databaseUrl();
  // Transaction poolers reject prepared statements; disable them there.
  let pooled = false;
  try {
    const parsed = new URL(url);
    pooled =
      parsed.port === "6543" ||
      parsed.port === "6432" ||
      parsed.hostname.includes("-pooler.") ||
      parsed.hostname.includes(".pooler.");
  } catch {
    // Unparseable URL counts as direct.
  }
  if (pooled) {
    return drizzle({ schema, connection: { url, prepare: false, max: 1 } });
  }
  return drizzle(url, { schema });
}

export function getDb() {
  if (!globalThis.__kadKanvasDb) {
    if (!existsSync("./src/db/migrations")) {
      process.stderr.write(
        "[kad-kanvas] migrations folder not found at runtime. On Vercel, ensure the build runs `bun run db:migrate`. See vercel.json.\n",
      );
    }
    globalThis.__kadKanvasDb = createDb();
    globalThis.__kadKanvasDbReady = migrate(globalThis.__kadKanvasDb, {
      migrationsFolder: "./src/db/migrations",
    });
    globalThis.__kadKanvasDbReady.catch((error: unknown) => {
      process.stderr.write(
        `[kad-kanvas] database migration failed: ${error instanceof Error ? error.message : String(error)}\n`,
      );
    });
  }
  return globalThis.__kadKanvasDb;
}

export async function dbReady(): Promise<void> {
  getDb();
  await globalThis.__kadKanvasDbReady;
}
