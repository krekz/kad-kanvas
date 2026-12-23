import { dbReady } from "../src/db/client.server";

if (!process.env.POSTGRES_URL?.trim()) {
  process.stderr.write("POSTGRES_URL is required to run migrations.\n");
  process.exit(1);
}

await dbReady();
process.stdout.write("Migrations applied.\n");
