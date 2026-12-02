import { NextResponse } from 'next/server';
import { getPool, initDatabase } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

function escapeSqlValue(val: any): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (val instanceof Date) {
    return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
  }
  const str = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\0/g, '\\0');
  return `'${str}'`;
}

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = getSessionUser(req as any);
    if (!session || (session.role !== 'OWNER' && session.role !== 'MANAGER')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Only Owner & Manager can export full database' },
        { status: 403 }
      );
    }

    await initDatabase();
    const db = getPool();

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    let sqlDump = `-- ========================================================\n`;
    sqlDump += `-- LEAD RADAR & TELECALLING CRM DATABASE BACKUP\n`;
    sqlDump += `-- Exported on: ${new Date().toUTCString()}\n`;
    sqlDump += `-- Exported by: ${session.name} (${session.email}) [${session.role}]\n`;
    sqlDump += `-- ========================================================\n\n`;
    sqlDump += `SET FOREIGN_KEY_CHECKS = 0;\n`;
    sqlDump += `SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";\n`;
    sqlDump += `SET NAMES utf8mb4;\n\n`;

    const tables = ['users', 'leads', 'call_logs', 'system_settings'];

    for (const table of tables) {
      try {
        // 1. Get Create Table statement
        const [createResult]: any = await db.execute(`SHOW CREATE TABLE \`${table}\``);
        if (createResult && createResult[0]) {
          const createTableSql = createResult[0]['Create Table'];
          sqlDump += `-- --------------------------------------------------------\n`;
          sqlDump += `-- Table structure for table \`${table}\`\n`;
          sqlDump += `-- --------------------------------------------------------\n`;
          sqlDump += `DROP TABLE IF EXISTS \`${table}\`;\n`;
          sqlDump += `${createTableSql};\n\n`;

          // 2. Dump data rows
          const [rows]: any = await db.execute(`SELECT * FROM \`${table}\``);
          if (Array.isArray(rows) && rows.length > 0) {
            sqlDump += `-- Dumping data for table \`${table}\` (${rows.length} rows)\n`;
            
            const columns = Object.keys(rows[0]).map((col) => `\`${col}\``).join(', ');
            
            // Chunk inserts by 50 rows for clean SQL statements
            const chunkSize = 50;
            for (let i = 0; i < rows.length; i += chunkSize) {
              const chunk = rows.slice(i, i + chunkSize);
              const valuesList = chunk
                .map((row: any) => {
                  const vals = Object.values(row).map((v) => escapeSqlValue(v));
                  return `(${vals.join(', ')})`;
                })
                .join(',\n');

              sqlDump += `INSERT INTO \`${table}\` (${columns}) VALUES\n${valuesList};\n`;
            }
            sqlDump += `\n`;
          }
        }
      } catch (tableErr: any) {
        sqlDump += `-- Error backing up table ${table}: ${tableErr.message}\n\n`;
      }
    }

    sqlDump += `SET FOREIGN_KEY_CHECKS = 1;\n`;
    sqlDump += `-- ========================================================\n`;
    sqlDump += `-- END OF BACKUP\n`;
    sqlDump += `-- ========================================================\n`;

    const filename = `lead_database_backup_${new Date().toISOString().slice(0, 10)}_${Date.now()}.sql`;

    return new Response(sqlDump, {
      headers: {
        'Content-Type': 'application/sql; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error: any) {
    console.error('[Database Backup API Error]:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate database backup' },
      { status: 500 }
    );
  }
}
