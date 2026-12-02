import { NextRequest, NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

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
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(10, parseInt(searchParams.get('limit') || '25')));
    const offset = (page - 1) * limit;

    const db = getPool();
    const conditions: string[] = [];
    const params: any[] = [];
    const view = searchParams.get('view') || 'ACTIVE'; // ACTIVE | ARCHIVED | BLACKLIST | DIRECT_ONLY | ALL

    // View-based filtering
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
        // Default: Only ACTIVE, non-archived, non-blacklisted leads
        conditions.push('(l.is_archived = 0 OR l.is_archived IS NULL) AND (l.is_blacklisted = 0 OR l.is_blacklisted IS NULL)');
      }
    }

    // If caller, restrict strictly to leads assigned to them (unless viewing unassigned or their own direct leads)
    if (user.role === 'CALLER') {
      conditions.push('(l.assigned_to = ? OR l.created_by = ?)');
      params.push(user.id, user.id);
    } else if (callerId && callerId !== 'ALL') {
      if (callerId === 'UNASSIGNED') {
        conditions.push('(l.assigned_to IS NULL OR l.assigned_to = 0)');
      } else {
        conditions.push('l.assigned_to = ?');
        params.push(parseInt(callerId));
      }
    }

    if (status && status !== 'ALL') {
      conditions.push('l.status = ?');
      params.push(status);
    }

    const leadType = searchParams.get('leadType');
    if (leadType && leadType !== 'ALL') {
      if (leadType === 'BROKEN_WEBSITE') {
        conditions.push("(l.lead_type = 'BROKEN_WEBSITE' OR l.lead_type = 'EXPIRED_DOMAIN')");
      } else {
        conditions.push('l.lead_type = ?');
        params.push(leadType);
      }
    }

    if (search.trim()) {
      conditions.push('(l.name LIKE ? OR l.owner_name LIKE ? OR l.phone LIKE ? OR l.city LIKE ? OR l.category LIKE ?)');
      const q = `%${search.trim()}%`;
      params.push(q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Run count query and data select query concurrently with Promise.all
    const [
      [countRows],
      [leads],
    ]: any = await Promise.all([
      db.execute(`SELECT COUNT(*) as total FROM leads l ${whereClause}`, params),
      db.execute(
        `SELECT 
          l.id, l.place_id, l.name, l.phone, l.address, l.city, l.sub_area, 
          l.category, l.rating, l.review_count, l.website_url, l.maps_url, 
          l.lead_type, l.audit_score, l.audit_issues, l.assigned_to, l.status,
          l.owner_name, l.lead_score, l.source, l.created_by, l.created_by_name,
          l.deal_value, l.is_blacklisted, l.blacklist_reason, l.is_archived,
          l.created_at, l.updated_at,
          u.name as assigned_caller_name,
          (SELECT COUNT(*) FROM call_logs cl WHERE cl.lead_id = l.id) as total_calls,
          (SELECT cl.created_at FROM call_logs cl WHERE cl.lead_id = l.id ORDER BY cl.id DESC LIMIT 1) as last_called_at,
          (SELECT cl.notes FROM call_logs cl WHERE cl.lead_id = l.id ORDER BY cl.id DESC LIMIT 1) as last_call_notes,
          (SELECT cl.follow_up_date FROM call_logs cl WHERE cl.lead_id = l.id ORDER BY cl.id DESC LIMIT 1) as next_follow_up
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
        ${whereClause}
        ORDER BY 
          CASE 
            WHEN l.source = 'DIRECT_REFERRAL' THEN 0
            WHEN l.status = 'INTERESTED' THEN 1
            WHEN l.status = 'CALLBACK' THEN 2
            WHEN l.status = 'NEW' THEN 3
            WHEN l.status = 'CALLED' THEN 4
            WHEN l.status = 'CONVERTED' THEN 5
            ELSE 6
          END,
          l.updated_at DESC
        LIMIT ? OFFSET ?`,
        [...params, limit.toString(), offset.toString()]
      ),
    ]);

    const totalCount = countRows[0].total;

    return NextResponse.json({
      success: true,
      leads,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (err: any) {
    console.error('[API /api/crm/leads] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error fetching CRM leads' },
      { status: 500 }
    );
  }
}

// POST: Add Direct Client / Employee Referral
export async function POST(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      ownerName,
      phone,
      city = 'Patna',
      subArea = '',
      category = 'Business Service',
      websiteUrl = null,
      dealValue = 0,
      status = 'INTERESTED',
      notes = '',
    } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: 'Business name and phone number are required.' },
        { status: 400 }
      );
    }

    const db = getPool();
    const cleanPhone = phone.trim();
    const uniquePlaceId = `direct_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const parsedDealValue = parseFloat(dealValue) || 0;

    // Check if phone already exists
    const [existing]: any = await db.execute('SELECT id, name FROM leads WHERE phone = ? LIMIT 1', [cleanPhone]);
    if (existing && existing.length > 0) {
      return NextResponse.json(
        { success: false, error: `This phone number is already registered under lead "${existing[0].name}".` },
        { status: 409 }
      );
    }

    // Insert direct client
    const [result]: any = await db.execute(
      `INSERT INTO leads (
        place_id, name, owner_name, phone, address, city, sub_area, category,
        rating, review_count, website_url, lead_type, lead_score, source,
        created_by, created_by_name, assigned_to, status, deal_value
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5.0, 1, ?, ?, 'HOT', 'DIRECT_REFERRAL', ?, ?, ?, ?, ?)`,
      [
        uniquePlaceId,
        name.trim(),
        ownerName?.trim() || 'Owner',
        cleanPhone,
        `${subArea ? subArea + ', ' : ''}${city}`,
        city,
        subArea || city,
        category,
        websiteUrl?.trim() || null,
        websiteUrl ? 'HEALTHY' : 'NO_WEBSITE',
        user.id,
        user.name,
        user.id, // Auto-assign to the employee who brought it
        status,
        parsedDealValue,
      ]
    );

    const newLeadId = result.insertId;

    // Log the creation note if notes provided
    if (notes.trim()) {
      await db.execute(
        `INSERT INTO call_logs (lead_id, caller_id, status, notes) VALUES (?, ?, ?, ?)`,
        [newLeadId, user.id, status, `[Direct Client Added by ${user.name}]: ${notes.trim()}`]
      );
    }

    return NextResponse.json({
      success: true,
      message: `Direct client "${name}" successfully added and credited to ${user.name}!`,
      leadId: newLeadId,
    });
  } catch (err: any) {
    console.error('[API POST /api/crm/leads] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error creating direct client lead' },
      { status: 500 }
    );
  }
}
