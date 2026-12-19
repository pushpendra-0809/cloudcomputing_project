import pg from "pg";

const { Pool } = pg;

let pool = null;
let initialized = false;
let dbStatus = "not_configured";

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getDatabaseStatus() {
  if (!isDatabaseConfigured()) return "not_configured";
  return dbStatus;
}

export function getPool() {
  if (!isDatabaseConfigured()) {
    return null;
  }
  if (!pool) {
    const connectionString = process.env.DATABASE_URL.trim();
    const isLocal =
      connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 8000,
    });

    pool.on("error", (err) => {
      console.error("[DB] Unexpected pool error:", err.message);
      dbStatus = "disconnected";
    });
  }
  return pool;
}

export async function ensureSchema() {
  const activePool = getPool();
  if (!activePool) {
    dbStatus = "not_configured";
    return false;
  }

  try {
    await activePool.query(`
      CREATE TABLE IF NOT EXISTS scenarios (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        workload JSONB NOT NULL,
        result JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    initialized = true;
    dbStatus = "connected";
    return true;
  } catch (err) {
    console.error("[DB] Schema initialization failed:", err.message);
    dbStatus = "disconnected";
    throw err;
  }
}

export async function query(text, params) {
  const activePool = getPool();
  if (!activePool) {
    const err = new Error(
      "Cloud database is not configured. Set DATABASE_URL in environment variables (Neon or Supabase Postgres) to save and share scenarios."
    );
    err.statusCode = 503;
    err.code = "DB_NOT_CONFIGURED";
    throw err;
  }

  if (!initialized) {
    await ensureSchema();
  }

  try {
    const res = await activePool.query(text, params);
    dbStatus = "connected";
    return res;
  } catch (err) {
    dbStatus = "disconnected";
    throw err;
  }
}
