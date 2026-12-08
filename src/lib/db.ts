import "server-only";
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "@neondatabase/serverless";
import { assertServerRuntime, getOptionalServerEnv } from "./server-env";

assertServerRuntime("db");

export class DatabaseError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "DatabaseError";
    this.code = code;
  }
}

let cachedPool: Pool | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(getOptionalServerEnv("DATABASE_URL"));
}

export function getDbPool(): Pool {
  const connectionString = getOptionalServerEnv("DATABASE_URL");
  if (!connectionString) {
    throw new DatabaseError(
      "Database is not configured. Set DATABASE_URL in server environment variables.",
      "DB_NOT_CONFIGURED"
    );
  }
  if (!cachedPool) {
    cachedPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return cachedPool;
}

function mapPgError(error: unknown): DatabaseError {
  const code =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : undefined;

  if (code === "23505") {
    return new DatabaseError("A record with this unique value already exists.", code);
  }
  if (code === "23503") {
    return new DatabaseError("Referenced record does not exist.", code);
  }
  if (code === "22P02") {
    return new DatabaseError("Invalid identifier or input format.", code);
  }
  return new DatabaseError("A database operation failed.", code);
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  const pool = getDbPool();
  try {
    return await pool.query<T>(text, params);
  } catch (error) {
    throw mapPgError(error);
  }
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getDbPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof DatabaseError) throw error;
    throw mapPgError(error);
  } finally {
    client.release();
  }
}

