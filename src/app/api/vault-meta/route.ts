import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { vaultMeta } from '@/db/schema';
import { eq } from 'drizzle-orm';

const VAULT_ID = 'default'; // In multi-user, this would be the authenticated user's id

export async function GET() {
  const rows = await db.select().from(vaultMeta).where(eq(vaultMeta.id, VAULT_ID));
  const row = rows[0] ?? null;
  return NextResponse.json(row);
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { salt, verificationIv, verificationData } = body || {} as { salt?: string; verificationIv?: string; verificationData?: string };
    if (!salt || !verificationIv || !verificationData) {
      return NextResponse.json({ error: 'salt, verificationIv, verificationData required' }, { status: 400 });
    }

    const existing = await db.select().from(vaultMeta).where(eq(vaultMeta.id, VAULT_ID));
    if (existing.length === 0) {
      await db.insert(vaultMeta).values({ id: VAULT_ID, salt, verificationIv, verificationData });
    } else {
      await db.update(vaultMeta).set({ salt, verificationIv, verificationData }).where(eq(vaultMeta.id, VAULT_ID));
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('PUT /api/vault-meta error', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
