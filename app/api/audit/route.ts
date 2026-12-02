import { NextRequest, NextResponse } from 'next/server';
import { auditWebsite } from '@/lib/auditor';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch (e) {
      body = {};
    }
    const { url } = body;
    const result = await auditWebsite(url);
    return NextResponse.json({ success: true, audit: result });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Audit Failed' },
      { status: 500 }
    );
  }
}
