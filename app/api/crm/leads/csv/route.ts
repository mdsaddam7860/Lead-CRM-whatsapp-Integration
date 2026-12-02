import { NextRequest, NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: Export leads as CSV file
export async function GET(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const callerId = searchParams.get('callerId');
    const search = searchParams.get('search') || '';
    const view = searchParams.get('view') || 'ACTIVE';

    const db = getPool();
    const conditions: string[] = [];
    const params: any[] = [];

    if (view === 'TRASH') {
      conditions.push('l.is_trashed = 1');
    } else {
      conditions.push('(l.is_trashed = 0 OR l.is_trashed IS NULL)');
      if (view === 'ARCHIVED') {
        conditions.push('l.is_archived = 1');
      } else if (view === 'BLACKLIST') {
        conditions.push('l.is_blacklisted = 1');
      } else if (view === 'DIRECT_ONLY') {
        conditions.push("l.source = 'DIRECT_REFERRAL' AND (l.is_archived = 0 OR l.is_archived IS NULL)");
      } else if (view !== 'ALL') {
        conditions.push('(l.is_archived = 0 OR l.is_archived IS NULL) AND (l.is_blacklisted = 0 OR l.is_blacklisted IS NULL)');
      }
    }

    if (user.role === 'CALLER') {
      conditions.push('(l.assigned_to = ? OR l.created_by = ?)');
      params.push(user.id, user.id);
    } else if (callerId && callerId !== 'ALL') {
      if (callerId === 'UNASSIGNED') {
        conditions.push('l.assigned_to IS NULL');
      } else {
        conditions.push('l.assigned_to = ?');
        params.push(parseInt(callerId));
      }
    }

    if (status && status !== 'ALL') {
      conditions.push('l.status = ?');
      params.push(status);
    }

    if (search.trim()) {
      conditions.push('(l.name LIKE ? OR l.owner_name LIKE ? OR l.phone LIKE ? OR l.city LIKE ? OR l.category LIKE ?)');
      const q = `%${search.trim()}%`;
      params.push(q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows]: any = await db.execute(
      `SELECT 
        l.id, l.name, l.owner_name, l.phone, l.address, l.city, l.sub_area,
        l.category, l.rating, l.review_count, l.website_url, l.maps_url,
        l.lead_type, l.status, l.deal_value, l.source, l.created_at,
        u.name as assigned_caller_name
       FROM leads l
       LEFT JOIN users u ON l.assigned_to = u.id
       ${whereClause}
       ORDER BY l.id DESC`,
      params
    );

    // Escape CSV cell value
    const escapeCsv = (val: any): string => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      'ID',
      'Business Name',
      'Owner / Contact Person',
      'Phone Number',
      'City',
      'Sub Area / Sector',
      'Category / Niche',
      'Rating',
      'Review Count',
      'Website URL',
      'Lead Qualification',
      'Lead Status',
      'Assigned Telecaller',
      'Deal Value (INR)',
      'Lead Source',
      'Created Date',
    ];

    const csvLines = [headers.map(h => `"${h}"`).join(',')];

    for (const r of rows) {
      const line = [
        escapeCsv(r.id),
        escapeCsv(r.name),
        escapeCsv(r.owner_name || ''),
        escapeCsv(r.phone),
        escapeCsv(r.city || ''),
        escapeCsv(r.sub_area || ''),
        escapeCsv(r.category || ''),
        escapeCsv(r.rating || 0),
        escapeCsv(r.review_count || 0),
        escapeCsv(r.website_url || ''),
        escapeCsv(r.lead_type || 'NO_WEBSITE'),
        escapeCsv(r.status || 'NEW'),
        escapeCsv(r.assigned_caller_name || 'Unassigned'),
        escapeCsv(r.deal_value || 0),
        escapeCsv(r.source || 'SCRAPER'),
        escapeCsv(r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : ''),
      ];
      csvLines.push(line.join(','));
    }

    const csvContent = '\uFEFF' + csvLines.join('\r\n'); // UTF-8 BOM for Excel compatibility
    const today = new Date().toISOString().split('T')[0];

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="leads_export_${today}.csv"`,
      },
    });
  } catch (err: any) {
    console.error('[API /api/crm/leads/csv GET Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Export failed' }, { status: 500 });
  }
}

// POST: Bulk Import Leads from CSV data
export async function POST(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser();
    if (!user || (user.role !== 'OWNER' && user.role !== 'MANAGER')) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Only Owner or Manager can import leads via CSV.' }, { status: 403 });
    }

    const body = await req.json();
    const { leads: rawLeads } = body;

    if (!Array.isArray(rawLeads) || rawLeads.length === 0) {
      return NextResponse.json({ success: false, error: 'No lead rows provided for import.' }, { status: 400 });
    }

    const db = getPool();

    // 1. Sanitize input rows and collect phone numbers for deduplication
    const phoneList: string[] = [];
    const validRows: Array<{
      name: string;
      ownerName: string;
      phone: string;
      address: string;
      city: string;
      subArea: string;
      category: string;
      websiteUrl: string | null;
      dealValue: number;
    }> = [];

    for (const item of rawLeads) {
      const name = String(item.name || item['Business Name'] || item['Name'] || '').trim();
      const phone = String(item.phone || item['Phone Number'] || item['Phone'] || item['Mobile'] || '').trim();

      if (!name || !phone) continue; // Skip incomplete records

      const cleanPhone = phone.replace(/[^0-9+]/g, '');
      const ownerName = String(item.ownerName || item['Owner Name'] || item['Contact Person'] || '').trim();
      const address = String(item.address || item['Address'] || '').trim();
      const city = String(item.city || item['City'] || 'India').trim();
      const subArea = String(item.subArea || item['Sub Area'] || item['Area'] || '').trim();
      const category = String(item.category || item['Category'] || 'Business').trim();
      const websiteUrl = String(item.websiteUrl || item['Website URL'] || item['Website'] || '').trim() || null;
      const dealValue = parseFloat(item.dealValue || item['Deal Value'] || 0) || 0;

      validRows.push({
        name,
        ownerName,
        phone: cleanPhone,
        address,
        city,
        subArea,
        category,
        websiteUrl,
        dealValue,
      });

      if (cleanPhone) {
        phoneList.push(cleanPhone);
      }
    }

    if (validRows.length === 0) {
      return NextResponse.json({ success: false, error: 'No valid leads found in CSV. Please ensure Business Name and Phone columns are present.' }, { status: 400 });
    }

    // 2. Check for existing phone numbers to prevent duplicates
    const existingPhones = new Set<string>();
    if (phoneList.length > 0) {
      // Chunk phone checks in batches of 500
      const CHUNK = 500;
      for (let i = 0; i < phoneList.length; i += CHUNK) {
        const chunk = phoneList.slice(i, i + CHUNK);
        const placeholders = chunk.map(() => '?').join(',');
        const [rows]: any = await db.execute(
          `SELECT phone FROM leads WHERE phone IN (${placeholders})`,
          chunk
        );
        for (const r of rows) {
          if (r.phone) existingPhones.add(r.phone);
        }
      }
    }

    // 3. Filter out duplicates
    const uniqueLeads = validRows.filter((r) => !existingPhones.has(r.phone));
    const duplicateCount = validRows.length - uniqueLeads.length;

    if (uniqueLeads.length === 0) {
      return NextResponse.json({
        success: true,
        importedCount: 0,
        duplicateCount,
        message: `All ${duplicateCount} leads already exist in the database (No duplicates added).`,
      });
    }

    // 4. Batch insert unique leads into MySQL
    const now = Date.now();
    const values: any[] = [];
    const valuePlaceholders: string[] = [];

    uniqueLeads.forEach((lead, idx) => {
      const placeId = `CSV_${now}_${idx}_${Math.random().toString(36).substring(2, 7)}`;
      valuePlaceholders.push('(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      values.push(
        placeId,
        lead.name,
        lead.ownerName || null,
        lead.phone,
        lead.address || null,
        lead.city,
        lead.subArea || null,
        lead.category,
        lead.websiteUrl,
        lead.websiteUrl ? 'HEALTHY' : 'NO_WEBSITE',
        lead.dealValue,
        'EXCEL_IMPORT',
        user.id
      );
    });

    await db.execute(
      `INSERT INTO leads (
        place_id, name, owner_name, phone, address, city, sub_area, 
        category, website_url, lead_type, deal_value, source, created_by
      ) VALUES ${valuePlaceholders.join(', ')}`,
      values
    );

    return NextResponse.json({
      success: true,
      importedCount: uniqueLeads.length,
      duplicateCount,
      message: `Successfully imported ${uniqueLeads.length} leads! (${duplicateCount} duplicate phone numbers were skipped).`,
    });
  } catch (err: any) {
    console.error('[API /api/crm/leads/csv POST Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Import failed' }, { status: 500 });
  }
}
