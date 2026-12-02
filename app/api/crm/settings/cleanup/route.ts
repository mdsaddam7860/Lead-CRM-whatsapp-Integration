import { NextRequest, NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export const dynamic = 'force-dynamic';

// Helper to get a setting from system_settings
async function getSetting(db: any, key: string): Promise<string | null> {
  const [rows]: any = await db.execute('SELECT setting_value FROM system_settings WHERE setting_key = ? LIMIT 1', [key]);
  return rows && rows.length > 0 ? rows[0].setting_value : null;
}

// Helper to save a setting
async function saveSetting(db: any, key: string, value: string): Promise<void> {
  await db.execute(
    `INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = CURRENT_TIMESTAMP`,
    [key, value]
  );
}

// Helper to remove a setting
async function removeSetting(db: any, key: string): Promise<void> {
  await db.execute('DELETE FROM system_settings WHERE setting_key = ?', [key]);
}

// ============================================================================
// TIMING CONFIGURATION (Testing vs Production)
// ============================================================================
// Production: 24 * 60 * 60 * 1000 (24 Hours)
// Testing: 1 * 60 * 1000 (1 Minute) or 90 * 60 * 1000 (90 Minutes)
const FORCE_PURGE_COOLDOWN_MS = 1 * 60 * 1000; // Currently 1 minute for testing (Change to 24 * 60 * 60 * 1000 for 24 Hours)

// GET: Fetch vault and cleanup metadata (and auto-purge if timer expired)
export async function GET() {
  try {
    await initDatabase();
    const currentUser = getSessionUser();
    if (!currentUser || currentUser.role !== 'OWNER') {
      return NextResponse.json({ success: false, error: 'Access denied: Only Business Owner can view vault & cleanup settings.' }, { status: 403 });
    }

    const db = getPool();

    let [
      vaultStatus,
      vaultExpiresAt,
      vaultTrashedAt,
      forcePurgeDeadline,
      forcePurgeRequestedAt,
    ]: any = await Promise.all([
      getSetting(db, 'vault_status'),
      getSetting(db, 'vault_expires_at'),
      getSetting(db, 'vault_trashed_at'),
      getSetting(db, 'force_purge_deadline'),
      getSetting(db, 'force_purge_requested_at'),
    ]);

    // Check if cooling-off deadline or 11-day vault expiration has expired
    const nowMs = Date.now();
    const isForceExpired = forcePurgeDeadline && new Date(forcePurgeDeadline).getTime() <= nowMs;
    const isVaultExpired = vaultStatus === 'ACTIVE' && vaultExpiresAt && new Date(vaultExpiresAt).getTime() <= nowMs;

    if (isForceExpired || isVaultExpired) {
      // Auto-purge expired trashed data permanently
      await db.execute('DELETE FROM leads WHERE is_trashed = 1');
      await db.execute('DELETE FROM call_logs WHERE lead_id NOT IN (SELECT id FROM leads)');
      await saveSetting(db, 'vault_status', 'NONE');
      await removeSetting(db, 'vault_trashed_at');
      await removeSetting(db, 'vault_expires_at');
      await removeSetting(db, 'force_purge_requested_at');
      await removeSetting(db, 'force_purge_deadline');

      vaultStatus = 'NONE';
      vaultExpiresAt = null;
      vaultTrashedAt = null;
      forcePurgeDeadline = null;
      forcePurgeRequestedAt = null;
    }

    const [
      [trashedRows],
      [deadRows],
      [unassignedRows],
      [totalActiveRows],
    ]: any = await Promise.all([
      db.execute('SELECT COUNT(*) as count FROM leads WHERE is_trashed = 1'),
      db.execute('SELECT COUNT(*) as count FROM leads WHERE (status = "WRONG_NUMBER" OR is_blacklisted = 1) AND (is_trashed = 0 OR is_trashed IS NULL)'),
      db.execute('SELECT COUNT(*) as count FROM leads WHERE (assigned_to IS NULL OR assigned_to = 0) AND (is_trashed = 0 OR is_trashed IS NULL) AND (is_archived = 0 OR is_archived IS NULL)'),
      db.execute('SELECT COUNT(*) as count FROM leads WHERE is_trashed = 0 OR is_trashed IS NULL'),
    ]);

    return NextResponse.json({
      success: true,
      vault: {
        status: vaultStatus || 'NONE',
        trashedCount: trashedRows[0]?.count || 0,
        trashedAt: vaultTrashedAt,
        expiresAt: vaultExpiresAt,
        forcePurgeRequestedAt,
        forcePurgeDeadline,
      },
      cleanup: {
        deadLeadsCount: deadRows[0]?.count || 0,
        unassignedCount: unassignedRows[0]?.count || 0,
        totalActiveLeads: totalActiveRows[0]?.count || 0,
      },
    });
  } catch (err: any) {
    console.error('[API /api/crm/settings/cleanup GET Error]:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST: Execute cleanup actions or vault lifecycle operations
export async function POST(req: NextRequest) {
  try {
    await initDatabase();
    const currentUser = getSessionUser();
    if (!currentUser || currentUser.role !== 'OWNER') {
      return NextResponse.json({ success: false, error: 'Access denied: Only Business Owner can perform data cleanup operations.' }, { status: 403 });
    }

    const body = await req.json();
    const { action, password } = body;

    const db = getPool();

    // Verification helper for password-protected dangerous actions
    const verifyPassword = async () => {
      if (!password || !password.trim()) {
        throw new Error('Owner password is required to authorize this high-security action.');
      }
      const [rows]: any = await db.execute('SELECT password FROM users WHERE id = ? LIMIT 1', [currentUser.id]);
      if (!rows || rows.length === 0) {
        throw new Error('Owner account not found.');
      }
      const isMatch = await bcrypt.compare(password.trim(), rows[0].password);
      if (!isMatch) {
        throw new Error('Incorrect Owner Password. Action denied.');
      }
    };

    switch (action) {
      // 1. Clean Dead / Junk Leads (Invalid phone or blacklisted DND)
      case 'CLEAN_DEAD': {
        const [result]: any = await db.execute(
          'DELETE FROM leads WHERE status = "WRONG_NUMBER" OR is_blacklisted = 1'
        );
        return NextResponse.json({
          success: true,
          message: `Successfully cleaned ${result.affectedRows || 0} junk/dead leads.`,
          affectedRows: result.affectedRows,
        });
      }

      // 2. Clear Unassigned Pool (Reset scraped leads without touching caller workloads)
      case 'RESET_UNASSIGNED': {
        const [result]: any = await db.execute(
          'DELETE FROM leads WHERE (assigned_to IS NULL OR assigned_to = 0) AND (is_trashed = 0 OR is_trashed IS NULL)'
        );
        return NextResponse.json({
          success: true,
          message: `Unassigned pool cleared. ${result.affectedRows || 0} unallocated leads removed.`,
          affectedRows: result.affectedRows,
        });
      }

      // 3. Cold Archive Inactive Leads (>60 Days Old)
      case 'ARCHIVE_OLD': {
        const [result]: any = await db.execute(
          `UPDATE leads SET is_archived = 1 
           WHERE created_at < DATE_SUB(NOW(), INTERVAL 60 DAY) 
             AND (is_trashed = 0 OR is_trashed IS NULL)
             AND (is_archived = 0 OR is_archived IS NULL)`
        );
        return NextResponse.json({
          success: true,
          message: `Archived ${result.affectedRows || 0} inactive leads to cold storage.`,
          affectedRows: result.affectedRows,
        });
      }

      // 4. Factory Reset into 11-Day Vault (Requires Password)
      case 'FACTORY_RESET_TO_VAULT': {
        await verifyPassword();

        // Mark all leads as trashed
        const [result]: any = await db.execute('UPDATE leads SET is_trashed = 1, trashed_at = NOW() WHERE is_trashed = 0 OR is_trashed IS NULL');

        const now = new Date();
        const elevenDaysLater = new Date(now.getTime() + 11 * 24 * 60 * 60 * 1000);

        await saveSetting(db, 'vault_status', 'ACTIVE');
        await saveSetting(db, 'vault_trashed_at', now.toISOString());
        await saveSetting(db, 'vault_expires_at', elevenDaysLater.toISOString());
        await removeSetting(db, 'force_purge_requested_at');
        await removeSetting(db, 'force_purge_deadline');

        return NextResponse.json({
          success: true,
          message: `System reset executed safely. ${result.affectedRows || 0} leads moved to 11-Day Recovery Vault.`,
          expiresAt: elevenDaysLater.toISOString(),
        });
      }

      // 5. Restore All Data from Vault
      case 'RESTORE_FROM_VAULT': {
        const [result]: any = await db.execute('UPDATE leads SET is_trashed = 0, trashed_at = NULL WHERE is_trashed = 1');

        await saveSetting(db, 'vault_status', 'NONE');
        await removeSetting(db, 'vault_trashed_at');
        await removeSetting(db, 'vault_expires_at');
        await removeSetting(db, 'force_purge_requested_at');
        await removeSetting(db, 'force_purge_deadline');

        return NextResponse.json({
          success: true,
          message: `All ${result.affectedRows || 0} leads and caller queues have been restored successfully!`,
        });
      }

      // 6. Request Force Delete -> Triggers Emergency Cooling-off Timer
      case 'REQUEST_FORCE_DELETE': {
        await verifyPassword();

        const now = new Date();
        const cooldownDeadline = new Date(now.getTime() + FORCE_PURGE_COOLDOWN_MS);

        await saveSetting(db, 'force_purge_requested_at', now.toISOString());
        await saveSetting(db, 'force_purge_deadline', cooldownDeadline.toISOString());

        return NextResponse.json({
          success: true,
          message: 'Emergency Cooling-Off Timer started. You can cancel deletion at any time before the timer finishes.',
          deadline: cooldownDeadline.toISOString(),
        });
      }

      // 7. Cancel Force Delete (Keep safe in 11-Day Vault)
      case 'CANCEL_FORCE_DELETE': {
        await removeSetting(db, 'force_purge_requested_at');
        await removeSetting(db, 'force_purge_deadline');

        return NextResponse.json({
          success: true,
          message: 'Force deletion cancelled! Data is safe and remains in the 11-Day Recovery Vault.',
        });
      }

      // 8. Execute Final Hard Purge (Manual bypass with password)
      case 'EXECUTE_FINAL_PURGE': {
        await verifyPassword();

        // Permanent destruction
        const [resLeads]: any = await db.execute('DELETE FROM leads WHERE is_trashed = 1');
        await db.execute('DELETE FROM call_logs WHERE lead_id NOT IN (SELECT id FROM leads)');

        await saveSetting(db, 'vault_status', 'NONE');
        await removeSetting(db, 'vault_trashed_at');
        await removeSetting(db, 'vault_expires_at');
        await removeSetting(db, 'force_purge_requested_at');
        await removeSetting(db, 'force_purge_deadline');

        return NextResponse.json({
          success: true,
          message: `Permanent destruction completed. ${resLeads.affectedRows || 0} records deleted forever.`,
        });
      }

      // 9. Automatic Purge when timer finishes (Called automatically when countdown reaches 00:00:00)
      case 'AUTO_PURGE_EXPIRED': {
        const forcePurgeDeadline = await getSetting(db, 'force_purge_deadline');
        const vaultExpiresAt = await getSetting(db, 'vault_expires_at');
        const now = Date.now();
        const isForceExpired = forcePurgeDeadline && new Date(forcePurgeDeadline).getTime() <= now;
        const isVaultExpired = vaultExpiresAt && new Date(vaultExpiresAt).getTime() <= now;

        if (!isForceExpired && !isVaultExpired) {
          return NextResponse.json({ success: false, error: 'Timer has not expired yet.' }, { status: 400 });
        }

        // Permanent destruction automatically
        const [resLeads]: any = await db.execute('DELETE FROM leads WHERE is_trashed = 1');
        await db.execute('DELETE FROM call_logs WHERE lead_id NOT IN (SELECT id FROM leads)');

        await saveSetting(db, 'vault_status', 'NONE');
        await removeSetting(db, 'vault_trashed_at');
        await removeSetting(db, 'vault_expires_at');
        await removeSetting(db, 'force_purge_requested_at');
        await removeSetting(db, 'force_purge_deadline');

        return NextResponse.json({
          success: true,
          message: `Timer expired! System automatically and permanently deleted ${resLeads.affectedRows || 0} vaulted records.`,
        });
      }

      default:
        return NextResponse.json({ success: false, error: 'Unknown action specified.' }, { status: 400 });
    }
  } catch (err: any) {
    console.error('[API /api/crm/settings/cleanup POST Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Operation failed' }, { status: 500 });
  }
}
