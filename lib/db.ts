import mysql, { Pool } from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const globalForDb = globalThis as unknown as { mysqlPool?: Pool; isDbInitialized?: boolean };

export function getPool(): Pool {
  if (!globalForDb.mysqlPool) {
    globalForDb.mysqlPool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lead',
      waitForConnections: true,
      connectionLimit: 25,
      maxIdle: 5,
      idleTimeout: 30000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      queueLimit: 0,
    });
  }
  return globalForDb.mysqlPool;
}

export async function initDatabase(): Promise<void> {
  if (globalForDb.isDbInitialized) return;

  const db = getPool();

  // 1. Users Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      plain_password VARCHAR(100) NULL,
      role ENUM('OWNER', 'MANAGER', 'CALLER') NOT NULL DEFAULT 'CALLER',
      status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // Ensure plain_password column exists for existing tables
  try {
    await db.execute(`ALTER TABLE users ADD COLUMN plain_password VARCHAR(100) NULL AFTER password;`);
  } catch (colErr) {
    // Column already exists, safe to ignore
  }

  // Populate plain_password for default users if empty
  try {
    await db.execute(`UPDATE users SET plain_password = 'owner123' WHERE email = 'owner@radar.com' AND (plain_password IS NULL OR plain_password = '')`);
    await db.execute(`UPDATE users SET plain_password = 'manager123' WHERE email = 'manager@radar.com' AND (plain_password IS NULL OR plain_password = '')`);
    await db.execute(`UPDATE users SET plain_password = 'caller123' WHERE email IN ('caller1@radar.com', 'caller2@radar.com') AND (plain_password IS NULL OR plain_password = '')`);
  } catch (upErr) {}

  // Ensure target, salary, multiplier, and avatar columns exist in users table
  try {
    await db.execute(`ALTER TABLE users ADD COLUMN avatar_url MEDIUMTEXT NULL;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE users ADD COLUMN monthly_salary DECIMAL(10,2) DEFAULT 0;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE users ADD COLUMN target_multiplier DECIMAL(5,2) DEFAULT 5.00;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE users MODIFY COLUMN target_multiplier DECIMAL(5,2) DEFAULT 5.00;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE users ADD COLUMN monthly_revenue_target DECIMAL(10,2) DEFAULT 0;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE users ADD COLUMN daily_call_target INT DEFAULT 50;`);
  } catch (e) {}

  // 2. Leads Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS leads (
      id INT AUTO_INCREMENT PRIMARY KEY,
      place_id VARCHAR(120) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(60) DEFAULT 'N/A',
      address TEXT,
      city VARCHAR(100),
      sub_area VARCHAR(100),
      category VARCHAR(100),
      rating DECIMAL(3,1) DEFAULT 0.0,
      review_count INT DEFAULT 0,
      website_url VARCHAR(500) NULL,
      maps_url VARCHAR(500) NULL,
      lead_type VARCHAR(60) DEFAULT 'NO_WEBSITE',
      audit_score INT DEFAULT 0,
      audit_issues TEXT NULL,
      assigned_to INT NULL,
      status ENUM('NEW', 'CALLED', 'INTERESTED', 'CALLBACK', 'CONVERTED', 'NOT_INTERESTED', 'WRONG_NUMBER') DEFAULT 'NEW',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_assigned_to (assigned_to),
      INDEX idx_status (status),
      INDEX idx_city (city)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN owner_name VARCHAR(120) NULL AFTER name;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN lead_score VARCHAR(20) DEFAULT 'WARM' AFTER lead_type;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN source VARCHAR(50) DEFAULT 'SCRAPER' AFTER lead_score;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN created_by INT NULL AFTER assigned_to;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN created_by_name VARCHAR(120) NULL AFTER created_by;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN deal_value DECIMAL(10,2) DEFAULT 0.00 AFTER status;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN is_blacklisted TINYINT(1) DEFAULT 0 AFTER deal_value;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN blacklist_reason VARCHAR(255) NULL AFTER is_blacklisted;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN is_archived TINYINT(1) DEFAULT 0 AFTER blacklist_reason;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN is_trashed TINYINT(1) DEFAULT 0 AFTER is_archived;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE leads ADD COLUMN trashed_at DATETIME NULL AFTER is_trashed;`);
  } catch (e) {}
  try {
    await db.execute(`ALTER TABLE users MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE';`);
  } catch (e) {}

  // Performance Indexes for fast queries with 50,000+ leads
  try {
    await db.execute(`CREATE INDEX idx_leads_assigned_status ON leads (assigned_to, status, is_trashed);`);
  } catch (e) {}
  try {
    await db.execute(`CREATE INDEX idx_leads_phone ON leads (phone);`);
  } catch (e) {}
  try {
    await db.execute(`CREATE INDEX idx_leads_status_created ON leads (status, created_at);`);
  } catch (e) {}
  try {
    await db.execute(`CREATE INDEX idx_call_logs_caller_created ON call_logs (caller_id, created_at);`);
  } catch (e) {}

  // 3. System Settings Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS system_settings (
      setting_key VARCHAR(100) PRIMARY KEY,
      setting_value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // 3. Call Logs Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS call_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      lead_id INT NOT NULL,
      caller_id INT NOT NULL,
      status ENUM('CALLED', 'INTERESTED', 'CALLBACK', 'CONVERTED', 'NOT_INTERESTED', 'WRONG_NUMBER') NOT NULL,
      notes TEXT NULL,
      follow_up_date DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_lead_id (lead_id),
      INDEX idx_caller_id (caller_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // 4. Seed Default Users if table is empty
  const [rows]: any = await db.execute('SELECT COUNT(*) as count FROM users');
  if (rows[0].count === 0) {
    console.log('[DB Init] Seeding default roles into MySQL...');
    const salt = await bcrypt.genSalt(10);
    const ownerPass = await bcrypt.hash('owner123', salt);
    const managerPass = await bcrypt.hash('manager123', salt);
    const caller1Pass = await bcrypt.hash('caller123', salt);
    const caller2Pass = await bcrypt.hash('caller123', salt);

    await db.execute(
      `INSERT IGNORE INTO users (name, email, password, plain_password, role) VALUES 
      (?, ?, ?, ?, 'OWNER'),
      (?, ?, ?, ?, 'MANAGER'),
      (?, ?, ?, ?, 'CALLER'),
      (?, ?, ?, ?, 'CALLER')`,
      [
        'Business Owner', 'owner@radar.com', ownerPass, 'owner123',
        'Team Manager', 'manager@radar.com', managerPass, 'manager123',
        'Caller Priya (Agent 1)', 'caller1@radar.com', caller1Pass, 'caller123',
        'Caller Rahul (Agent 2)', 'caller2@radar.com', caller2Pass, 'caller123',
      ]
    );
    console.log('[DB Init] Default users seeded successfully!');
  }

  globalForDb.isDbInitialized = true;
}
