import { NextRequest, NextResponse } from 'next/server';
import { auditWebsite } from '@/lib/auditor';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch (e) {
      body = {};
    }

    const { items = [] } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: true, results: [] });
    }

    // Limit batch to maximum 8 items per request for fast response
    const batchItems = items.slice(0, 8);

    const auditedResults = await Promise.allSettled(
      batchItems.map(async (item: { id: string; url: string }) => {
        try {
          const audit = await auditWebsite(item.url);
          return { id: item.id, audit };
        } catch (err: any) {
          return {
            id: item.id,
            audit: {
              status: 0,
              statusText: 'Connection Failed',
              leadType: 'BROKEN_WEBSITE' as const,
              score: 0,
              issues: ['Website unreachable or connection failed'],
              isParked: false,
              hasSsl: false,
              hasViewport: false,
              hasTitle: false,
              hasMetaDescription: false,
              h1Count: 0,
              loadTimeMs: 0,
              checkedAt: new Date().toISOString(),
            },
          };
        }
      })
    );

    const results = auditedResults
      .filter((r): r is PromiseFulfilledResult<{ id: string; audit: any }> => r.status === 'fulfilled')
      .map((r) => r.value);

    return NextResponse.json({ success: true, results });
  } catch (err: any) {
    console.error('[API /api/audit/batch] Batch audit error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Batch audit failed' },
      { status: 500 }
    );
  }
}
