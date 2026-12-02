import { NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await initDatabase();
    const user = getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = getPool();

    // Run all stats and leaderboard queries in parallel for ultra-fast response
    const followupsPromise = user.role === 'CALLER'
      ? db.execute(
          `SELECT l.id, l.name, l.phone, l.city, cl.notes, cl.follow_up_date
           FROM call_logs cl
           JOIN leads l ON cl.lead_id = l.id
           WHERE cl.caller_id = ? 
             AND l.status = 'CALLBACK'
           ORDER BY cl.follow_up_date ASC, cl.created_at DESC
           LIMIT 10`,
          [user.id]
        )
      : db.execute(
          `SELECT l.id, l.name, l.phone, l.city, cl.notes, cl.follow_up_date, u.name as caller_name
           FROM call_logs cl
           JOIN leads l ON cl.lead_id = l.id
           JOIN users u ON cl.caller_id = u.id
           WHERE l.status = 'CALLBACK'
           ORDER BY cl.follow_up_date ASC, cl.created_at DESC
           LIMIT 15`
        );

    const isCaller = user.role === 'CALLER';

    // 1. Status breakdown query (Role-based scope)
    const statusQuery = isCaller
      ? `SELECT 
          COUNT(*) as total,
          0 as unassigned,
          COUNT(*) as assigned,
          SUM(CASE WHEN status = 'NEW' THEN 1 ELSE 0 END) as count_new,
          SUM(CASE WHEN status = 'CALLED' THEN 1 ELSE 0 END) as count_called,
          SUM(CASE WHEN status = 'INTERESTED' THEN 1 ELSE 0 END) as count_interested,
          SUM(CASE WHEN status = 'CALLBACK' THEN 1 ELSE 0 END) as count_callback,
          SUM(CASE WHEN status = 'CONVERTED' THEN 1 ELSE 0 END) as count_converted,
          SUM(CASE WHEN status = 'NOT_INTERESTED' THEN 1 ELSE 0 END) as count_not_interested,
          SUM(CASE WHEN source = 'DIRECT_REFERRAL' THEN 1 ELSE 0 END) as count_direct
        FROM leads
        WHERE (assigned_to = ? OR created_by = ?)
          AND (is_archived = 0 OR is_archived IS NULL)
          AND (is_blacklisted = 0 OR is_blacklisted IS NULL)
          AND (is_trashed = 0 OR is_trashed IS NULL)`
      : `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN (assigned_to IS NULL OR assigned_to = 0) AND (is_archived = 0 OR is_archived IS NULL) THEN 1 ELSE 0 END) as unassigned,
          SUM(CASE WHEN assigned_to IS NOT NULL AND assigned_to > 0 AND (is_archived = 0 OR is_archived IS NULL) THEN 1 ELSE 0 END) as assigned,
          SUM(CASE WHEN status = 'NEW' AND (is_archived = 0 OR is_archived IS NULL) THEN 1 ELSE 0 END) as count_new,
          SUM(CASE WHEN status = 'CALLED' AND (is_archived = 0 OR is_archived IS NULL) THEN 1 ELSE 0 END) as count_called,
          SUM(CASE WHEN status = 'INTERESTED' AND (is_archived = 0 OR is_archived IS NULL) THEN 1 ELSE 0 END) as count_interested,
          SUM(CASE WHEN status = 'CALLBACK' AND (is_archived = 0 OR is_archived IS NULL) THEN 1 ELSE 0 END) as count_callback,
          SUM(CASE WHEN status = 'CONVERTED' AND (is_archived = 0 OR is_archived IS NULL) THEN 1 ELSE 0 END) as count_converted,
          SUM(CASE WHEN status = 'NOT_INTERESTED' OR is_archived = 1 THEN 1 ELSE 0 END) as count_not_interested,
          SUM(CASE WHEN source = 'DIRECT_REFERRAL' THEN 1 ELSE 0 END) as count_direct,
          SUM(CASE WHEN is_blacklisted = 1 THEN 1 ELSE 0 END) as count_blacklisted,
          SUM(CASE WHEN is_archived = 1 THEN 1 ELSE 0 END) as count_archived
        FROM leads
        WHERE (is_trashed = 0 OR is_trashed IS NULL)`;

    // 2. Call stats query (Caller sees their own calls, Owner sees company total)
    const callStatsQuery = isCaller
      ? `SELECT 
          COUNT(*) as total_calls_all,
          SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as calls_today
        FROM call_logs WHERE caller_id = ?`
      : `SELECT 
          COUNT(*) as total_calls_all,
          SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as calls_today
        FROM call_logs`;

    const statusParams = isCaller ? [user.id, user.id] : [];
    const callStatsParams = isCaller ? [user.id] : [];

    const [
      [statusRows],
      [callStatsRows],
      [leaderboard],
      [followups],
    ]: any = await Promise.all([
      db.execute(statusQuery, statusParams),
      db.execute(callStatsQuery, callStatsParams),
      db.execute(`
        SELECT 
          u.id, 
          u.name, 
          u.email, 
          u.role,
          COUNT(DISTINCT l.id) as assigned_leads,
          COUNT(DISTINCT cl.id) as total_calls,
          SUM(CASE WHEN cl.status = 'CONVERTED' THEN 1 ELSE 0 END) as converted_count,
          SUM(CASE WHEN cl.status = 'INTERESTED' THEN 1 ELSE 0 END) as interested_count,
          SUM(CASE WHEN cl.status = 'CALLBACK' THEN 1 ELSE 0 END) as callback_count,
          SUM(CASE WHEN DATE(cl.created_at) = CURDATE() THEN 1 ELSE 0 END) as calls_today
        FROM users u
        LEFT JOIN leads l ON l.assigned_to = u.id AND (l.is_archived = 0 OR l.is_archived IS NULL)
        LEFT JOIN call_logs cl ON cl.caller_id = u.id
        WHERE u.role = 'CALLER'
        GROUP BY u.id, u.name, u.email, u.role
        ORDER BY converted_count DESC, total_calls DESC
      `),
      followupsPromise,
    ]);

    const stats = statusRows[0];
    const totalLeads = Number(stats.total) || 0;
    const converted = Number(stats.count_converted) || 0;
    const contacted = totalLeads - (Number(stats.count_new) || 0);
    const conversionRate = contacted > 0 ? ((converted / contacted) * 100).toFixed(1) : '0.0';
    const callsToday = Number(callStatsRows[0]?.calls_today) || 0;
    const totalCallsAll = Number(callStatsRows[0]?.total_calls_all) || 0;

    // Workload calculation
    const totalAssigned = Number(stats.assigned) || 0;
    const workload = leaderboard.map((c: any) => ({
      id: c.id,
      name: c.name,
      assignedLeads: Number(c.assigned_leads) || 0,
      sharePercent: totalAssigned > 0 ? Math.round(((Number(c.assigned_leads) || 0) / totalAssigned) * 100) : 0,
    }));

    // If caller, get their personal target & achieved revenue quota
    let callerTarget = null;
    let callerPeriods = {
      today: { calls: 0, converted: 0, revenue: 0 },
      yesterday: { calls: 0, converted: 0, revenue: 0 },
      week: { calls: 0, converted: 0, revenue: 0 },
      month: { calls: 0, converted: 0, revenue: 0 },
    };

    if (isCaller) {
      const [uRows]: any = await db.execute(
        `SELECT 
          COALESCE(monthly_salary, 0) as monthly_salary,
          COALESCE(target_multiplier, 5) as target_multiplier,
          COALESCE(monthly_revenue_target, 0) as monthly_revenue_target,
          COALESCE(daily_call_target, 50) as daily_call_target,
          (SELECT COALESCE(SUM(deal_value), 0) FROM leads WHERE assigned_to = ? AND status = 'CONVERTED') as month_revenue
         FROM users WHERE id = ?`,
        [user.id, user.id]
      );
      if (uRows && uRows.length > 0) {
        callerTarget = {
          salary: Number(uRows[0].monthly_salary) || 0,
          multiplier: Number(uRows[0].target_multiplier) || 5,
          monthlyRevenueTarget: Number(uRows[0].monthly_revenue_target) || 0,
          dailyCallTarget: Number(uRows[0].daily_call_target) || 50,
          monthRevenue: Number(uRows[0].month_revenue) || 0,
        };
      }

      // Query caller's period breakdown (Today, Yesterday, Week, Month)
      const [pRows]: any = await db.execute(
        `SELECT 
           SUM(CASE WHEN DATE(cl.created_at) = CURDATE() THEN 1 ELSE 0 END) as calls_today,
           SUM(CASE WHEN DATE(cl.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY) THEN 1 ELSE 0 END) as calls_yesterday,
           SUM(CASE WHEN cl.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as calls_week,
           SUM(CASE WHEN cl.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as calls_month,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND DATE(cl.created_at) = CURDATE() THEN 1 ELSE 0 END) as converted_today,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND DATE(cl.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY) THEN 1 ELSE 0 END) as converted_yesterday,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND cl.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as converted_week,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND cl.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as converted_month,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND DATE(cl.created_at) = CURDATE() THEN COALESCE(l.deal_value, 0) ELSE 0 END) as revenue_today,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND DATE(cl.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY) THEN COALESCE(l.deal_value, 0) ELSE 0 END) as revenue_yesterday,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND cl.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN COALESCE(l.deal_value, 0) ELSE 0 END) as revenue_week,
           SUM(CASE WHEN cl.status = 'CONVERTED' AND cl.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN COALESCE(l.deal_value, 0) ELSE 0 END) as revenue_month
         FROM call_logs cl
         LEFT JOIN leads l ON cl.lead_id = l.id
         WHERE cl.caller_id = ?`,
        [user.id]
      );
      if (pRows && pRows.length > 0) {
        const pr = pRows[0];
        callerPeriods = {
          today: { calls: Number(pr.calls_today) || 0, converted: Number(pr.converted_today) || 0, revenue: Number(pr.revenue_today) || 0 },
          yesterday: { calls: Number(pr.calls_yesterday) || 0, converted: Number(pr.converted_yesterday) || 0, revenue: Number(pr.revenue_yesterday) || 0 },
          week: { calls: Number(pr.calls_week) || 0, converted: Number(pr.converted_week) || 0, revenue: Number(pr.revenue_week) || 0 },
          month: { calls: Number(pr.calls_month) || 0, converted: Number(pr.converted_month) || 0, revenue: Number(pr.revenue_month) || 0 },
        };
      }
    }

    return NextResponse.json({
      success: true,
      stats: {
        totalLeads,
        activeLeads: (Number(stats.assigned) || 0) + (Number(stats.unassigned) || 0),
        archived: Number(stats.count_archived) || 0,
        unassigned: Number(stats.unassigned) || 0,
        assigned: Number(stats.assigned) || 0,
        newLeads: Number(stats.count_new) || 0,
        called: Number(stats.count_called) || 0,
        interested: Number(stats.count_interested) || 0,
        callback: Number(stats.count_callback) || 0,
        converted,
        notInterested: Number(stats.count_not_interested) || 0,
        directClients: Number(stats.count_direct) || 0,
        blacklisted: Number(stats.count_blacklisted) || 0,
        contacted,
        conversionRate,
        callsToday,
        totalCallsAll,
        callerTarget,
        callerPeriods,
      },
      leaderboard,
      workload,
      followups,
    });
  } catch (err: any) {
    console.error('[API /api/crm/stats] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Error fetching stats' },
      { status: 500 }
    );
  }
}
