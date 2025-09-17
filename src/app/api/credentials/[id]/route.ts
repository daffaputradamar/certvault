import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { credentials } from '@/db/schema';
import { eq } from 'drizzle-orm';

interface Params { params: { id: string } }

export async function GET(_req: NextRequest, { params }: Params) {
  const rows = await db.select({ id: credentials.id, iv: credentials.iv, data: credentials.data })
    .from(credentials)
    .where(eq(credentials.id, params.id));
  const row = rows[0];
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(row);
}

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const body = await req.json();
    const { iv, data } = body || {} as { iv?: string; data?: string };
    if (!iv || !data) return NextResponse.json({ error: 'iv, data required' }, { status: 400 });
  await db.update(credentials).set({ iv, data }).where(eq(credentials.id, params.id));
    // drizzle returns info in result; we can check by re-querying or accept ok
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('PUT /api/credentials/[id] error', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  await db.delete(credentials).where(eq(credentials.id, params.id));
  return NextResponse.json({ ok: true });
}
