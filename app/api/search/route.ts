import { NextRequest, NextResponse } from 'next/server';
import { fetchAllGmbLeads } from '@/lib/places-api';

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

    const { location = 'Noida', niche = 'School', deepSearch = true } = body;

    console.log(`[API /api/search] Real Search request: Location=${location}, Niche=${niche}`);

    // Extract deduplicated 100% REAL GMB leads via Google Places API
    const { leads, apiError } = await fetchAllGmbLeads(location, niche, deepSearch);

    return NextResponse.json({
      success: true,
      totalCount: leads.length,
      isMock: false,
      apiError: apiError || null,
      location,
      niche,
      leads,
    });
  } catch (err: any) {
    console.error('[API /api/search] Search failed:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal Search Error' },
      { status: 500 }
    );
  }
}
