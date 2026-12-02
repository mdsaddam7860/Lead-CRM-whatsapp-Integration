import { NextRequest, NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const {
      leadId,
      status,
      notes,
      followUpDate,
      dealValue,
      isBlacklisted,
      blacklistReason,
      isArchived,
    } = await req.json();

    if (!leadId || !status) {
      return NextResponse.json(
        { success: false, error: 'Lead ID and call status are required' },
        { status: 400 }
      );
    }

    const validStatuses = ['CALLED', 'INTERESTED', 'CALLBACK', 'CONVERTED', 'NOT_INTERESTED', 'WRONG_NUMBER'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid call status' },
        { status: 400 }
      );
    }

    const db = getPool();

    // 1. Insert Call Log
    await db.execute(
      `INSERT INTO call_logs (lead_id, caller_id, status, notes, follow_up_date) 
       VALUES (?, ?, ?, ?, ?)`,
      [
        leadId,
        user.id,
        status,
        notes || '',
        followUpDate ? new Date(followUpDate) : null,
      ]
    );

    // 2. Determine archive state (auto-archive WRONG_NUMBER and NOT_INTERESTED or if explicitly flagged)
    const shouldArchive = isArchived || status === 'WRONG_NUMBER' || status === 'NOT_INTERESTED' ? 1 : 0;
    const shouldBlacklist = isBlacklisted ? 1 : 0;
    const parsedDealValue = dealValue ? parseFloat(dealValue) || 0 : 0;

    // 3. Update Lead's Current Status & Assigned Caller (if unassigned, caller claims it)
    await db.execute(
      `UPDATE leads 
       SET status = ?, 
           assigned_to = COALESCE(assigned_to, ?), 
           deal_value = CASE WHEN ? > 0 THEN ? ELSE deal_value END,
           is_blacklisted = CASE WHEN ? = 1 THEN 1 ELSE is_blacklisted END,
           blacklist_reason = CASE WHEN ? = 1 THEN ? ELSE blacklist_reason END,
           is_archived = ?,
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [
        status,
        user.id,
        parsedDealValue,
        parsedDealValue,
        shouldBlacklist,
        shouldBlacklist,
        blacklistReason || 'Requested by client during call',
        shouldArchive,
        leadId,
      ]
    );

    return NextResponse.json({
      success: true,
      message: `Call logged successfully as "${status}"!`,
      isArchived: shouldArchive === 1,
      isBlacklisted: shouldBlacklist === 1,
    });
  } catch (err: any) {
    console.error('[API /api/crm/call POST] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error logging call' },
      { status: 500 }
    );
  }
}

// GET: Retrieve call logs, period-wise summaries for Owner/Admin, and EOD CSV export
export async function GET(req: NextRequest) {
  try {
    await initDatabase();
    const user = getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') || 'today'; // today | yesterday | week | month | all
    const callerId = searchParams.get('callerId');
    const status = searchParams.get('status');
    const leadId = searchParams.get('leadId');
    const format = searchParams.get('format'); // 'csv' or null

    const db = getPool();
    const conditions: string[] = [];
    const params: any[] = [];

    // Date/period condition
    let dateConditionSql = '';
    if (period === 'today') {
      dateConditionSql = 'DATE(cl.created_at) = CURDATE()';
    } else if (period === 'yesterday') {
      dateConditionSql = 'DATE(cl.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)';
    } else if (period === 'week') {
      dateConditionSql = 'cl.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
    } else if (period === 'month') {
      dateConditionSql = 'cl.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
    }

    if (dateConditionSql) {
      conditions.push(dateConditionSql);
    }

    // Role restrictions: Callers can only view their own call logs
    if (user.role === 'CALLER') {
      conditions.push('cl.caller_id = ?');
      params.push(user.id);
    } else if (callerId && callerId !== 'ALL') {
      conditions.push('cl.caller_id = ?');
      params.push(parseInt(callerId));
    }

    if (status && status !== 'ALL') {
      conditions.push('cl.status = ?');
      params.push(status);
    }

    if (leadId) {
      conditions.push('cl.lead_id = ?');
      params.push(parseInt(leadId));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // If CSV export is requested for EOD reporting
    if (format === 'csv') {
      const [csvRows]: [any[], any] = await db.execute(
        `SELECT 
           cl.id,
           cl.created_at,
           cl.status,
           cl.notes,
           cl.follow_up_date,
           u.name AS caller_name,
           u.email AS caller_email,
           l.name AS lead_name,
           l.phone AS lead_phone,
           l.city AS lead_city,
           l.category AS lead_category,
           l.deal_value
         FROM call_logs cl
         LEFT JOIN users u ON cl.caller_id = u.id
         LEFT JOIN leads l ON cl.lead_id = l.id
         ${whereClause}
         ORDER BY cl.created_at DESC`,
        params
      );

      const escapeCsv = (val: any) => {
        if (val === null || val === undefined) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const headers = [
        'Log ID',
        'Date & Time',
        'Caller Name',
        'Caller Email',
        'Client / Business Name',
        'Client Phone',
        'City',
        'Category',
        'Call Status',
        'Discussion Notes (Client ne kya kaha)',
        'Follow-Up Date',
        'Deal Value',
      ];

      const csvLines = [headers.map((h) => `"${h}"`).join(',')];
      for (const row of csvRows) {
        const line = [
          escapeCsv(row.id),
          escapeCsv(row.created_at ? new Date(row.created_at).toLocaleString('en-IN') : ''),
          escapeCsv(row.caller_name || 'N/A'),
          escapeCsv(row.caller_email || ''),
          escapeCsv(row.lead_name || 'N/A'),
          escapeCsv(row.lead_phone || ''),
          escapeCsv(row.lead_city || ''),
          escapeCsv(row.lead_category || ''),
          escapeCsv(row.status || ''),
          escapeCsv(row.notes || ''),
          escapeCsv(row.follow_up_date ? new Date(row.follow_up_date).toISOString().split('T')[0] : ''),
          escapeCsv(row.deal_value || 0),
        ];
        csvLines.push(line.join(','));
      }

      const csvContent = '\uFEFF' + csvLines.join('\r\n');
      const filenameDate = new Date().toISOString().split('T')[0];
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="eod_calls_report_${period}_${filenameDate}.csv"`,
        },
      });
    }

    // 1. Fetch Detailed Call Logs (limit 150 most recent for quick inspection)
    const [callLogs]: [any[], any] = await db.execute(
      `SELECT 
         cl.id,
         cl.lead_id,
         cl.caller_id,
         cl.status,
         cl.notes,
         cl.follow_up_date,
         cl.created_at,
         u.name AS caller_name,
         u.email AS caller_email,
         l.name AS lead_name,
         l.phone AS lead_phone,
         l.city AS lead_city,
         l.category AS lead_category,
         l.deal_value,
         l.website_url AS lead_website
       FROM call_logs cl
       LEFT JOIN users u ON cl.caller_id = u.id
       LEFT JOIN leads l ON cl.lead_id = l.id
       ${whereClause}
       ORDER BY cl.created_at DESC
       LIMIT 150`,
      params
    );

    // 2. Aggregate Caller Summaries (Owner/Manager sees team, Caller sees their own activity card)
    let callerSummaries: any[] = [];
    const summaryDateCond = dateConditionSql ? `AND ${dateConditionSql}` : '';
    const callerFilterSql = user.role === 'CALLER' ? 'AND u.id = ?' : '';
    const summaryParams = user.role === 'CALLER' ? [user.id] : [];

    const [summaries]: [any[], any] = await db.execute(
      `SELECT 
         u.id AS caller_id,
         u.name AS caller_name,
         u.email AS caller_email,
         COUNT(cl.id) AS total_calls,
         SUM(CASE WHEN cl.status = 'INTERESTED' THEN 1 ELSE 0 END) AS interested_count,
         SUM(CASE WHEN cl.status = 'CALLBACK' THEN 1 ELSE 0 END) AS callback_count,
         SUM(CASE WHEN cl.status = 'CONVERTED' THEN 1 ELSE 0 END) AS converted_count,
         SUM(CASE WHEN cl.status = 'NOT_INTERESTED' THEN 1 ELSE 0 END) AS not_interested_count,
         SUM(CASE WHEN cl.status = 'WRONG_NUMBER' THEN 1 ELSE 0 END) AS wrong_number_count,
         SUM(CASE WHEN cl.status = 'CALLED' THEN 1 ELSE 0 END) AS called_count,
         MAX(cl.created_at) AS last_call_at
       FROM users u
       LEFT JOIN call_logs cl ON cl.caller_id = u.id ${summaryDateCond}
       WHERE (u.role = 'CALLER' OR u.role = 'MANAGER') AND (u.status = 'ACTIVE' OR u.status IS NULL) ${callerFilterSql}
       GROUP BY u.id, u.name, u.email
       ORDER BY total_calls DESC`,
      summaryParams
    );
    callerSummaries = summaries;

    // 3. Overall Totals for this period
    const totalCalls = callLogs.length;
    const interestedTotal = callLogs.filter((c: any) => c.status === 'INTERESTED').length;
    const callbackTotal = callLogs.filter((c: any) => c.status === 'CALLBACK').length;
    const convertedTotal = callLogs.filter((c: any) => c.status === 'CONVERTED').length;
    const notInterestedTotal = callLogs.filter((c: any) => c.status === 'NOT_INTERESTED').length;

    return NextResponse.json({
      success: true,
      period,
      stats: {
        totalCalls,
        interestedTotal,
        callbackTotal,
        convertedTotal,
        notInterestedTotal,
      },
      callerSummaries,
      calls: callLogs,
    });
  } catch (err: any) {
    console.error('[API /api/crm/call GET Error]:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error fetching call records' },
      { status: 500 }
    );
  }
}
