import { NextRequest, NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: Retrieve caller distribution overview, list of all assigned leads, or export CSV
export async function GET(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'MANAGER')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Only Owner or Manager can view assigned work.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const callerId = searchParams.get('callerId');
    const status = searchParams.get('status');
    const search = searchParams.get('search') || '';
    const format = searchParams.get('format'); // 'csv' or null

    const db = getPool();

    // 1. Fetch Caller Distribution Overview (Total assigned, pending, completed per caller)
    const [distributions]: [any[], any] = await db.execute(
      `SELECT 
         u.id AS caller_id,
         u.name AS caller_name,
         u.email AS caller_email,
         COUNT(l.id) AS total_assigned,
         SUM(CASE WHEN l.status = 'NEW' THEN 1 ELSE 0 END) AS pending_calls,
         SUM(CASE WHEN l.status != 'NEW' THEN 1 ELSE 0 END) AS completed_calls,
         SUM(CASE WHEN l.status = 'INTERESTED' THEN 1 ELSE 0 END) AS interested_count,
         SUM(CASE WHEN l.status = 'CONVERTED' THEN 1 ELSE 0 END) AS converted_count,
         SUM(CASE WHEN l.status = 'CALLBACK' THEN 1 ELSE 0 END) AS callback_count,
         SUM(CASE WHEN l.status = 'NOT_INTERESTED' THEN 1 ELSE 0 END) AS not_interested_count,
         SUM(CASE WHEN l.status = 'WRONG_NUMBER' THEN 1 ELSE 0 END) AS wrong_number_count
       FROM users u
       LEFT JOIN leads l ON l.assigned_to = u.id AND (l.is_trashed = 0 OR l.is_trashed IS NULL)
       WHERE u.role = 'CALLER' AND (u.status = 'ACTIVE' OR u.status IS NULL)
       GROUP BY u.id, u.name, u.email
       ORDER BY total_assigned DESC`
    );

    // 2. Build conditions for assigned leads list
    const conditions: string[] = [
      'l.assigned_to IS NOT NULL',
      '(l.is_trashed = 0 OR l.is_trashed IS NULL)',
    ];
    const params: any[] = [];

    if (callerId && callerId !== 'ALL') {
      conditions.push('l.assigned_to = ?');
      params.push(parseInt(callerId, 10));
    }

    if (status && status !== 'ALL') {
      conditions.push('l.status = ?');
      params.push(status);
    }

    if (search.trim()) {
      conditions.push('(l.name LIKE ? OR l.phone LIKE ? OR l.city LIKE ? OR l.category LIKE ?)');
      const q = `%${search.trim()}%`;
      params.push(q, q, q, q);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    // 3. Export CSV if requested
    if (format === 'csv') {
      const [csvRows]: [any[], any] = await db.execute(
        `SELECT 
           l.id,
           l.name,
           l.phone,
           l.city,
           l.category,
           l.status,
           l.deal_value,
           l.updated_at,
           u.name AS caller_name,
           u.email AS caller_email
         FROM leads l
         JOIN users u ON l.assigned_to = u.id
         ${whereClause}
         ORDER BY l.updated_at DESC`,
        params
      );

      const escapeCsv = (val: any) => {
        if (val === null || val === undefined) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const headers = [
        'Lead ID',
        'Business Name',
        'Phone',
        'City',
        'Category',
        'Assigned Caller',
        'Caller Email',
        'Calling Status',
        'Deal Value (INR)',
        'Assigned / Updated At',
      ];

      const csvLines = [headers.map((h) => `"${h}"`).join(',')];
      for (const r of csvRows) {
        csvLines.push(
          [
            escapeCsv(r.id),
            escapeCsv(r.name),
            escapeCsv(r.phone),
            escapeCsv(r.city || ''),
            escapeCsv(r.category || ''),
            escapeCsv(r.caller_name || 'Unassigned'),
            escapeCsv(r.caller_email || ''),
            escapeCsv(r.status || 'NEW'),
            escapeCsv(r.deal_value || 0),
            escapeCsv(r.updated_at ? new Date(r.updated_at).toLocaleString('en-IN') : ''),
          ].join(',')
        );
      }

      const csvContent = '\uFEFF' + csvLines.join('\r\n');
      const filenameDate = new Date().toISOString().split('T')[0];
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="assigned_leads_distribution_${filenameDate}.csv"`,
        },
      });
    }

    // 4. Fetch Assigned Leads List
    const [assignedLeads]: [any[], any] = await db.execute(
      `SELECT 
         l.id,
         l.name,
         l.owner_name,
         l.phone,
         l.city,
         l.sub_area,
         l.category,
         l.website_url,
         l.status,
         l.deal_value,
         l.updated_at AS assigned_at,
         l.assigned_to,
         u.name AS caller_name,
         u.email AS caller_email
       FROM leads l
       JOIN users u ON l.assigned_to = u.id
       ${whereClause}
       ORDER BY l.updated_at DESC
       LIMIT 300`,
      params
    );

    const totalAssigned = distributions.reduce((sum, c) => sum + Number(c.total_assigned || 0), 0);

    return NextResponse.json({
      success: true,
      totalAssigned,
      callerDistributions: distributions,
      assignedLeads,
    });
  } catch (err: any) {
    console.error('[API /api/crm/assign GET] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error fetching assigned leads' },
      { status: 500 }
    );
  }
}

// POST: Assign or unassign leads to a telecaller, or perform Auto Round-Robin distribution
export async function POST(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'MANAGER')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Only Owner or Manager can assign leads.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { leadIds, callerId } = body;
    const db = getPool();

    // =========================================================================
    // STANDARD TARGETED ASSIGNMENT / UNASSIGNMENT
    // =========================================================================
    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Please select at least one lead to assign.' },
        { status: 400 }
      );
    }

    const placeholders = leadIds.map(() => '?').join(',');
    const targetCaller = callerId && callerId > 0 ? parseInt(callerId, 10) : null;

    await db.execute(
      `UPDATE leads 
       SET assigned_to = ?, 
           updated_at = CURRENT_TIMESTAMP 
       WHERE id IN (${placeholders})`,
      [targetCaller, ...leadIds]
    );

    return NextResponse.json({
      success: true,
      message: targetCaller
        ? `Successfully assigned ${leadIds.length} lead(s) to telecaller!`
        : `Successfully unassigned ${leadIds.length} lead(s) back to the pool!`,
      assignedLeadIds: leadIds,
      callerId: targetCaller,
    });
  } catch (err: any) {
    console.error('[API /api/crm/assign POST] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error assigning leads' },
      { status: 500 }
    );
  }
}
