import { NextRequest, NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export const dynamic = 'force-dynamic';

// GET: Fetch team list (including passwords for Admin/Owner)
export async function GET() {
  try {
    await initDatabase();
    const user = getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = getPool();
    const [team]: any = await db.execute(
      `SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.plain_password,
        u.role, 
        u.status,
        u.avatar_url,
        COALESCE(u.monthly_salary, 0) as monthly_salary,
        COALESCE(u.target_multiplier, 5) as target_multiplier,
        COALESCE(u.monthly_revenue_target, 0) as monthly_revenue_target,
        COALESCE(u.daily_call_target, 50) as daily_call_target,
        u.created_at,
        (SELECT COUNT(*) FROM leads WHERE assigned_to = u.id) as assigned_leads,
        (SELECT COUNT(*) FROM call_logs WHERE caller_id = u.id) as total_calls,
        (SELECT COUNT(*) FROM call_logs WHERE caller_id = u.id AND DATE(created_at) = CURDATE()) as today_calls,
        (SELECT COUNT(*) FROM call_logs WHERE caller_id = u.id AND status = 'CONVERTED') as converted_leads,
        (SELECT COALESCE(SUM(deal_value), 0) FROM leads WHERE assigned_to = u.id AND status = 'CONVERTED') as month_revenue
       FROM users u
       ORDER BY 
         CASE u.role 
           WHEN 'OWNER' THEN 1 
           WHEN 'MANAGER' THEN 2 
           WHEN 'CALLER' THEN 3 
           ELSE 4 
         END, 
         u.name ASC`
    );

    // Callers suitable for lead assignment
    const callers = team.filter((m: any) => m.role === 'CALLER' || m.role === 'MANAGER');

    return NextResponse.json({ success: true, team, callers });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST: Admin adds a new employee (Caller or Manager)
export async function POST(req: NextRequest) {
  try {
    await initDatabase();
    const currentUser = getSessionUser();
    if (!currentUser || (currentUser.role !== 'OWNER' && currentUser.role !== 'MANAGER')) {
      return NextResponse.json(
        { success: false, error: 'Access denied: Only Owner or Manager can add staff.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      name,
      email,
      password,
      role = 'CALLER',
      avatar_url = null,
      monthly_salary = 0,
      target_multiplier = 5,
      monthly_revenue_target = 0,
      daily_call_target = 50,
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ success: false, error: 'Employee name is required.' }, { status: 400 });
    }
    if (!email || !email.trim()) {
      return NextResponse.json({ success: false, error: 'Login email is required.' }, { status: 400 });
    }
    if (!password || !password.trim()) {
      return NextResponse.json({ success: false, error: 'Password is required.' }, { status: 400 });
    }

    const validRoles = ['CALLER', 'MANAGER'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ success: false, error: 'Invalid role. Choose CALLER or MANAGER.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanName = name.trim();

    const db = getPool();

    // Check if email already exists
    const [existing]: any = await db.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [cleanEmail]);
    if (existing && existing.length > 0) {
      return NextResponse.json(
        { success: false, error: `User with email "${cleanEmail}" already exists.` },
        { status: 409 }
      );
    }

    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(cleanPassword, salt);

    const finalSalary = Number(monthly_salary) || 0;
    const finalMultiplier = Number(target_multiplier) || 5;
    const finalRevenueTarget = Number(monthly_revenue_target) > 0 ? Number(monthly_revenue_target) : finalSalary * finalMultiplier;
    const finalDailyCalls = Number(daily_call_target) || 50;

    // Insert new staff member with avatar and target metrics
    const [insertResult]: any = await db.execute(
      `INSERT INTO users (name, email, password, plain_password, role, status, avatar_url, monthly_salary, target_multiplier, monthly_revenue_target, daily_call_target) VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, ?)`,
      [cleanName, cleanEmail, hashedPassword, cleanPassword, role, avatar_url || null, finalSalary, finalMultiplier, finalRevenueTarget, finalDailyCalls]
    );

    return NextResponse.json({
      success: true,
      message: `Employee "${cleanName}" (${role}) created successfully!`,
      userId: insertResult.insertId,
    });
  } catch (err: any) {
    console.error('[API /api/crm/users POST Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to create user' }, { status: 500 });
  }
}

// DELETE: Admin removes an employee
export async function DELETE(req: NextRequest) {
  try {
    await initDatabase();
    const currentUser = getSessionUser();
    if (!currentUser || currentUser.role !== 'OWNER') {
      return NextResponse.json(
        { success: false, error: 'Access denied: Only Business Owner can remove staff.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required.' }, { status: 400 });
    }

    const db = getPool();

    // Prevent deleting the Owner
    const [userRows]: any = await db.execute('SELECT id, role, name FROM users WHERE id = ?', [userId]);
    if (!userRows || userRows.length === 0) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    if (userRows[0].role === 'OWNER') {
      return NextResponse.json({ success: false, error: 'Business Owner account cannot be removed.' }, { status: 400 });
    }

    const reassignTo = searchParams.get('reassignTo');
    let reassignMsg = 'Leads returned to unassigned pool.';

    if (reassignTo && reassignTo !== 'UNASSIGNED') {
      const targetId = parseInt(reassignTo);
      const [targetUser]: any = await db.execute('SELECT name FROM users WHERE id = ?', [targetId]);
      await db.execute('UPDATE leads SET assigned_to = ? WHERE assigned_to = ?', [targetId, userId]);
      if (targetUser && targetUser.length > 0) {
        reassignMsg = `All leads transferred to ${targetUser[0].name}.`;
      }
    } else {
      // Unassign leads back to general pool
      await db.execute('UPDATE leads SET assigned_to = NULL WHERE assigned_to = ?', [userId]);
    }

    // Delete user
    await db.execute('DELETE FROM users WHERE id = ?', [userId]);

    return NextResponse.json({
      success: true,
      message: `Staff member "${userRows[0].name}" removed successfully. ${reassignMsg}`,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PATCH: Admin toggles employee status (ACTIVE vs DEACTIVATED)
export async function PATCH(req: NextRequest) {
  try {
    await initDatabase();
    const currentUser = getSessionUser();
    if (!currentUser || currentUser.role !== 'OWNER') {
      return NextResponse.json(
        { success: false, error: 'Access denied: Only Business Owner can modify staff status.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Staff ID and status are required.' }, { status: 400 });
    }

    const validStatuses = ['ACTIVE', 'DEACTIVATED'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid status. Choose ACTIVE or DEACTIVATED.' }, { status: 400 });
    }

    const db = getPool();
    const [target]: any = await db.execute('SELECT id, role, name FROM users WHERE id = ?', [id]);
    if (!target || target.length === 0) {
      return NextResponse.json({ success: false, error: 'Staff member not found.' }, { status: 404 });
    }

    if (target[0].role === 'OWNER') {
      return NextResponse.json({ success: false, error: 'Cannot deactivate the Business Owner account.' }, { status: 400 });
    }

    await db.execute('UPDATE users SET status = ? WHERE id = ?', [status, id]);

    return NextResponse.json({
      success: true,
      message: `Staff member "${target[0].name}" is now ${status === 'ACTIVE' ? 'Activated' : 'Suspended / Deactivated'}.`,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PUT: Admin edits an employee's details (Name, Email, Password, Role, Status)
export async function PUT(req: NextRequest) {
  try {
    await initDatabase();
    const currentUser = getSessionUser();
    if (!currentUser || (currentUser.role !== 'OWNER' && currentUser.role !== 'MANAGER')) {
      return NextResponse.json(
        { success: false, error: 'Access denied: Only Business Owner or Manager can edit staff.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      id,
      name,
      email,
      password,
      role,
      status,
      avatar_url,
      monthly_salary,
      target_multiplier,
      monthly_revenue_target,
      daily_call_target,
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Staff ID is required.' }, { status: 400 });
    }

    const db = getPool();
    const [targetRows]: any = await db.execute('SELECT id, role, name, email FROM users WHERE id = ?', [id]);
    if (!targetRows || targetRows.length === 0) {
      return NextResponse.json({ success: false, error: 'Staff member not found.' }, { status: 404 });
    }

    const target = targetRows[0];

    // Protect Owner account from demotion
    if (target.role === 'OWNER' && currentUser.id !== target.id) {
      return NextResponse.json({ success: false, error: 'Cannot modify the Business Owner account.' }, { status: 403 });
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (name && name.trim()) {
      updates.push('name = ?');
      params.push(name.trim());
    }

    if (email && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      // Check if another user has this email
      const [emailCheck]: any = await db.execute('SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1', [cleanEmail, id]);
      if (emailCheck && emailCheck.length > 0) {
        return NextResponse.json({ success: false, error: `Email "${cleanEmail}" is already used by another user.` }, { status: 409 });
      }
      updates.push('email = ?');
      params.push(cleanEmail);
    }

    if (role) {
      const validRoles = target.role === 'OWNER' ? ['OWNER'] : ['CALLER', 'MANAGER'];
      if (!validRoles.includes(role)) {
        return NextResponse.json({ success: false, error: 'Invalid role.' }, { status: 400 });
      }
      updates.push('role = ?');
      params.push(role);
    }

    if (status) {
      const validStatuses = ['ACTIVE', 'DEACTIVATED', 'SUSPENDED'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ success: false, error: 'Invalid status.' }, { status: 400 });
      }
      updates.push('status = ?');
      params.push(status);
    }

    if (password && password.trim()) {
      const cleanPassword = password.trim();
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(cleanPassword, salt);
      updates.push('password = ?', 'plain_password = ?');
      params.push(hashedPassword, cleanPassword);
    }

    if (avatar_url !== undefined) {
      updates.push('avatar_url = ?');
      params.push(avatar_url || null);
    }

    if (monthly_salary !== undefined) {
      updates.push('monthly_salary = ?');
      params.push(Number(monthly_salary) || 0);
    }

    if (target_multiplier !== undefined) {
      updates.push('target_multiplier = ?');
      params.push(Number(target_multiplier) || 5);
    }

    if (monthly_revenue_target !== undefined) {
      updates.push('monthly_revenue_target = ?');
      params.push(Number(monthly_revenue_target) || 0);
    }

    if (daily_call_target !== undefined) {
      updates.push('daily_call_target = ?');
      params.push(Number(daily_call_target) || 50);
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: false, error: 'No fields provided to update.' }, { status: 400 });
    }

    params.push(id);
    await db.execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

    return NextResponse.json({
      success: true,
      message: `Staff member updated successfully!`,
    });
  } catch (err: any) {
    console.error('[API /api/crm/users PUT Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to update employee' }, { status: 500 });
  }
}
