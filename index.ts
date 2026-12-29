import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __myOderPostgresPool?: Pool;
};

// Vercel serverless: keep one small pool per warm function instance.
// Use Supabase's Transaction pooler connection string (port 6543).
export const pool =
  globalForDb.__myOderPostgresPool ??
  new Pool({
    connectionString: databaseUrl,
    max: 1,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 10_000,
    ssl: { rejectUnauthorized: true },
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__myOderPostgresPool = pool;
}

export const db = drizzle(pool);
