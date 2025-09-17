import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { credentials } from '@/db/schema';
import { desc } from 'drizzle-orm';

// GET: list all encrypted credentials
export async function GET() {
  const rows = await db.select({ id: credentials.id, iv: credentials.iv, data: credentials.data })
    .from(credentials)
    .orderBy(desc(credentials.createdAt));
  return NextResponse.json(rows);
}

// POST: create credential (expects { id, iv, data })
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, iv, data } = body || {} as { id?: string; iv?: string; data?: string };
    if (!id || !iv || !data) {
      return NextResponse.json({ error: 'id, iv, data required' }, { status: 400 });
    }
    await db.insert(credentials).values({ id, iv, data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('POST /api/credentials error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// DELETE all (dangerous) - mostly for dev/reset
export async function DELETE() {
  await db.delete(credentials);
  return NextResponse.json({ ok: true });
}
