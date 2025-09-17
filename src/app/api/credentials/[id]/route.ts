import { NextRequest, NextResponse } from 'next/server';
import { sql, ensureMigrations } from '@/lib/db';

interface Params { params: { id: string } }

export async function GET(_req: NextRequest, { params }: Params) {
  await ensureMigrations();
  const [row] = await sql`SELECT id, iv, data FROM credentials WHERE id = ${params.id}`;
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(row);
}

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await ensureMigrations();
    const body = await req.json();
    const { iv, data } = body || {};
    if (!iv || !data) return NextResponse.json({ error: 'iv, data required' }, { status: 400 });
    const result = await sql`UPDATE credentials SET iv = ${iv}, data = ${data}, updated_at = NOW() WHERE id = ${params.id} RETURNING id`;
    if (result.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('PUT /api/credentials/[id] error', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  await ensureMigrations();
  await sql`DELETE FROM credentials WHERE id = ${params.id}`;
  return NextResponse.json({ ok: true });
}
