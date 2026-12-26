import "./load-env";
import postgres from "postgres";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../../src/lib/db/schema";

/**
 * Promotes an existing Better Auth user to `admin` and marks emailVerified = true,
 * following the reference bootstrap-admin.ts security contract (by user id, never
 * trusting client-submitted role fields during sign-up).
 */
async function main() {
  const userId = process.env.ADMIN_USER_ID?.trim();
  const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;

  if (!userId || !url) {
    console.error("ADMIN_USER_ID and DATABASE_URL (or MIGRATION_DATABASE_URL) are required.");
    process.exit(1);
  }

  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });

  try {
    const [updated] = await db
      .update(schema.user)
      .set({ role: "admin", emailVerified: true, updatedAt: new Date() })
      .where(eq(schema.user.id, userId))
      .returning({
        id: schema.user.id,
        email: schema.user.email,
        role: schema.user.role,
        emailVerified: schema.user.emailVerified,
      });

    if (!updated) {
      console.error(`No user found with id=${userId}. Register first, then retry.`);
      process.exit(1);
    }

    console.log("Admin bootstrap complete:", updated);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Bootstrap failed:", err);
  process.exit(1);
});
