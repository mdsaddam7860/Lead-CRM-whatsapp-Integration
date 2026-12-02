import { NextRequest, NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { Lead } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser(req);
    // Allow import if user is logged in (or guest if testing, but ideally authenticated)

    const { leads } = await req.json();
    if (!Array.isArray(leads) || leads.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No leads provided for import' },
        { status: 400 }
      );
    }

    const db = getPool();
    let imported = 0;

    for (const lead of leads as Lead[]) {
      try {
        const issuesJson = JSON.stringify(lead.audit?.issues || []);
        const ownerName = lead.ownerName || null;
        const leadScore = lead.leadScore || (lead.audit?.leadType === 'NO_WEBSITE' ? 'HOT' : 'WARM');

        await db.execute(
          `INSERT INTO leads (
            place_id, name, phone, address, city, sub_area, category, 
            rating, review_count, website_url, maps_url, lead_type, 
            audit_score, audit_issues, owner_name, lead_score, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW')
          ON DUPLICATE KEY UPDATE 
            rating = VALUES(rating),
            review_count = VALUES(review_count),
            audit_score = VALUES(audit_score),
            audit_issues = VALUES(audit_issues),
            owner_name = COALESCE(VALUES(owner_name), owner_name),
            lead_score = VALUES(lead_score),
            updated_at = CURRENT_TIMESTAMP`,
          [
            lead.placeId || lead.id,
            lead.name || 'Unnamed Business',
            lead.phone || 'N/A',
            lead.address || '',
            lead.city || '',
            lead.subArea || '',
            lead.category || 'Business',
            lead.rating || 0.0,
            lead.reviewCount || 0,
            lead.websiteUrl || null,
            lead.mapsUrl || null,
            lead.audit?.leadType || 'NO_WEBSITE',
            lead.audit?.score || 0,
            issuesJson,
            ownerName,
            leadScore,
          ]
        );
        imported++;
      } catch (insertErr) {
        console.warn('[CRM Import] Lead insert error:', insertErr);
      }
    }

    const savedPlaceIds = (leads as Lead[]).map((l) => l.placeId || l.id);

    return NextResponse.json({
      success: true,
      importedCount: imported,
      savedPlaceIds,
      message: `Successfully imported ${imported} leads into MySQL CRM!`,
    });
  } catch (err: any) {
    console.error('[API /api/crm/import] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error importing leads' },
      { status: 500 }
    );
  }
}
