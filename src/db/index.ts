import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// In development, hot reload re-runs this file. Reusing one pool avoids
// opening new database connections on every save.
const globalForDb = globalThis as unknown as { pool?: Pool };

function createPool() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  // Neon closes idle connections. Without this handler that would crash Node.
  pool.on("error", (error) => console.error("Idle database client:", error.message));
  return pool;
}

const pool = (globalForDb.pool ??= createPool());

export const db = drizzle({ client: pool, casing: "snake_case" });