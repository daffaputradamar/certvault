import { ensureMigrations, sql } from '@/lib/db';

async function main() {
  if (!process.env.NEON_DATABASE_URL) {
    console.log('Skip: NEON_DATABASE_URL not set.');
    return;
  }
  await ensureMigrations();
  const rows = await sql`SELECT COUNT(*)::int as count FROM credentials`;
  console.log('Credential rows:', rows[0].count);
}

main().catch(e => { console.error(e); process.exit(1); });
