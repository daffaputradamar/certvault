import { NextRequest, NextResponse } from 'next/server';
import { sql, ensureMigrations } from '@/lib/db';

// GET: list all encrypted credentials
export async function GET() {
  await ensureMigrations();
  const rows = await sql`SELECT id, iv, data FROM credentials ORDER BY created_at DESC`;
  return NextResponse.json(rows);
}

// POST: create credential (expects { id, iv, data })
export async function POST(req: NextRequest) {
  try {
    await ensureMigrations();
    const body = await req.json();
    const { id, iv, data } = body || {};
    if (!id || !iv || !data) {
      return NextResponse.json({ error: 'id, iv, data required' }, { status: 400 });
    }
    await sql`INSERT INTO credentials (id, iv, data) VALUES (${id}, ${iv}, ${data})`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('POST /api/credentials error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// DELETE all (dangerous) - mostly for dev/reset
export async function DELETE() {
  await ensureMigrations();
  await sql`DELETE FROM credentials`;
  return NextResponse.json({ ok: true });
}
