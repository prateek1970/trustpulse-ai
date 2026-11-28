import fs from 'fs';
import path from 'path';
import { pool, query } from '../config/db';

export async function runMigrations(includeSeed = true) {
  console.log('🔄 =========================================');
  console.log('📦 TrustPulse AI: Running PostgreSQL Migrations');
  console.log('🔄 =========================================');

  const migrationsDir = path.resolve(__dirname, 'migrations');

  if (!fs.existsSync(migrationsDir)) {
    console.error('❌ No migrations directory found at:', migrationsDir);
    return;
  }

  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .filter(f => includeSeed ? true : !f.includes('seed'))
    .sort();

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');
    try {
      console.log(`▶️ Applying migration: ${file}...`);
      await query(sql);
      console.log(`✅ Success: ${file}`);
    } catch (err: any) {
      console.warn(`⚠️ [PostgreSQL Migration Notice] ${file}: ${err.message}`);
    }
  }

  console.log('🎉 Migrations execution completed.');
}

if (require.main === module) {
  const includeSeed = process.argv.includes('--seed') || !process.argv.includes('--no-seed');
  runMigrations(includeSeed)
    .then(async () => {
      await pool.end().catch(() => {});
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Migration failed:', err);
      await pool.end().catch(() => {});
      process.exit(1);
    });
}
