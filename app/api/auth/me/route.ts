import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { initDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await initDatabase();
    const user = getSessionUser();
    return NextResponse.json({ success: true, user });
  } catch (err: any) {
    return NextResponse.json({ success: false, user: null, error: err.message });
  }
}
