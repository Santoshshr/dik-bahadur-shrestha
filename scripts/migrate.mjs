import crypto from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";

const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

async function runMigrations() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

  if (!connectionString) {
    console.error(
      "Missing DATABASE_URL_UNPOOLED or DATABASE_URL environment variable."
    );
    process.exit(1);
  }

  const pool = new Pool({ connectionString });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedRes = await pool.query(
      "SELECT version, checksum FROM schema_migrations"
    );
    const applied = new Map(
      appliedRes.rows.map((row) => [row.version, row.checksum])
    );

    const files = (await readdir(MIGRATIONS_DIR))
      .filter((f) => f.endsWith(".sql"))
      .sort();

    let appliedCount = 0;

    for (const file of files) {
      const sql = await readFile(path.join(MIGRATIONS_DIR, file), "utf-8");
      const checksum = crypto.createHash("sha256").update(sql).digest("hex");

      if (applied.has(file)) {
        if (applied.get(file) !== checksum) {
          throw new Error(
            `Checksum mismatch for already-applied migration "${file}". Never edit applied migrations; create a new numbered SQL file instead.`
          );
        }
        console.log(`Skipped (already applied): ${file}`);
        continue;
      }

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)",
          [file, checksum]
        );
        await client.query("COMMIT");
        appliedCount += 1;
        console.log(`Applied: ${file}`);
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    console.log(
      appliedCount > 0
        ? `Done. Applied ${appliedCount} migration(s).`
        : "Database schema is already up to date."
    );
  } finally {
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error("Migration failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});

