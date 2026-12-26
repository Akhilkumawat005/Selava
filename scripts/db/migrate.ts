import "./load-env";
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

async function main() {
  const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    console.error("MIGRATION_DATABASE_URL or DATABASE_URL is required.");
    process.exit(1);
  }

  const sqlPath = path.join(
    process.cwd(),
    "drizzle",
    "migrations",
    "0000_selava_app_private.sql"
  );
  const ddl = fs.readFileSync(sqlPath, "utf8");
  const client = postgres(url, { prepare: false, max: 1 });

  try {
    console.log("Applying 0000_selava_app_private.sql...");
    await client.unsafe(ddl);
    console.log("Migration complete: app_private schema is ready.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
