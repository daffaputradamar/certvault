import { neon } from '@neondatabase/serverless';

// Expect NEON_DATABASE_URL in env (Next.js runtime). This module is server-only.
// For local dev create a .env.local with NEON_DATABASE_URL=...

if (!process.env.NEON_DATABASE_URL) {
  console.warn('[db] NEON_DATABASE_URL is not set. Database calls will fail.');
}

// A tagged-template function from neon; fallback throws if env unset
export const sql: ReturnType<typeof neon> = process.env.NEON_DATABASE_URL
  ? neon(process.env.NEON_DATABASE_URL)
  : ( ( () => { throw new Error('NEON_DATABASE_URL not configured'); } ) as unknown as ReturnType<typeof neon> );

export interface DBCredentialRow {
  id: string;
  iv: string; // base64 IV
  data: string; // base64 encrypted blob (JSON of credential)
  created_at: string
  updated_at: string;
}

export async function ensureMigrations() {
  // Lightweight idempotent table creation (no full migrations framework yet)
  await sql`CREATE TABLE IF NOT EXISTS credentials (
    id TEXT PRIMARY KEY,
    iv TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );`;
}
