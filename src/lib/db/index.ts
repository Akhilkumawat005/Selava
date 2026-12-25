import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { isDatabaseConfigured } from "@/lib/env";

type DbInstance = PostgresJsDatabase<typeof schema>;

let cachedClient: ReturnType<typeof postgres> | null = null;
let cachedDb: DbInstance | null = null;

/**
 * Returns a pooled Drizzle Postgres client when DATABASE_URL is configured.
 * Note: `prepare: false` ensures full compatibility with Supabase PgBouncer
 * Transaction Pooler (`port 6543`).
 */
export function getDb(): DbInstance | null {
  if (!isDatabaseConfigured()) return null;
  if (cachedDb) return cachedDb;

  const url = process.env.DATABASE_URL!;
  cachedClient = postgres(url, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  cachedDb = drizzle(cachedClient, { schema });
  return cachedDb;
}
