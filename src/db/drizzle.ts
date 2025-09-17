import "dotenv/config"; // Load environment variables from .env file
import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';

// DATABASE_URL should be a Neon connection string with sslmode=require
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.warn('[drizzle] DATABASE_URL is not set.');
}

// Prefer sync client creation to reuse across requests
const client = DATABASE_URL ? neon(DATABASE_URL) : (() => { throw new Error('DATABASE_URL not configured'); }) as unknown as ReturnType<typeof neon>;

export const db = drizzle({ client });
