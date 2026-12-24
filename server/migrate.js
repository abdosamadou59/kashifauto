import { getMigrations } from 'better-auth/db/migration';
import { authOptions } from './auth.js';
import { pool } from './db.js';

const appMigrationVersion = 1;
const appStatements = [
  `CREATE TABLE IF NOT EXISTS kashif_schema_migrations (
    version INT NOT NULL PRIMARY KEY,
    applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS kashif_entitlements (
    user_id VARCHAR(191) NOT NULL PRIMARY KEY,
    free_used TINYINT(1) NOT NULL DEFAULT 0,
    report_credits INT NOT NULL DEFAULT 0,
    subscription_until DATETIME(3) NULL,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS kashif_diagnoses (
    diagnosis_id CHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(191) NOT NULL,
    category VARCHAR(32) NOT NULL,
    warning_id VARCHAR(32) NULL,
    description TEXT NOT NULL,
    access_source VARCHAR(32) NOT NULL,
    result_json JSON NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_kashif_diagnoses_user_created (user_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS kashif_payments (
    payment_id CHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(191) NOT NULL,
    plan_id VARCHAR(16) NOT NULL,
    amount_dzd INT NOT NULL,
    transfer_reference VARCHAR(120) NOT NULL,
    receipt_key VARCHAR(512) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'pending',
    notification_status VARCHAR(24) NOT NULL DEFAULT 'not_configured',
    reviewed_by_user_id VARCHAR(191) NULL,
    reviewed_at DATETIME(3) NULL,
    review_note VARCHAR(500) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_kashif_payments_user_status (user_id, status),
    INDEX idx_kashif_payments_status_created (status, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

async function migrateApplicationTables() {
  await pool.query(appStatements[0]);
  const [rows] = await pool.execute('SELECT version FROM kashif_schema_migrations WHERE version = ?', [appMigrationVersion]);
  if (rows.length) return;
  for (const statement of appStatements.slice(1)) await pool.query(statement);
  await pool.execute('INSERT INTO kashif_schema_migrations (version) VALUES (?)', [appMigrationVersion]);
}

try {
  const plan = await getMigrations(authOptions);
  if (plan.unsafeChanges.length) throw new Error('Better Auth reported an unsafe schema change.');
  await plan.runMigrations();
  await migrateApplicationTables();
  console.log('Database schema migration completed.');
} catch (error) {
  console.error(`Database migration failed: ${error?.name || 'Error'}.`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
