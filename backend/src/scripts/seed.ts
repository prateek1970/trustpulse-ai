import fs from 'fs';
import path from 'path';
import { pool } from '../config/db';

async function runSeed() {
  console.log('🌱 Starting TrustPulse AI Database Schema & Seed...');

  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  const seedPath = path.resolve(__dirname, '../../../database/seed.sql');

  try {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log('Applying database schema from:', schemaPath);
    await pool.query(schemaSql);
    console.log('✅ Database schema applied successfully.');

    const seedSql = fs.readFileSync(seedPath, 'utf8');
    console.log('Applying seed data from:', seedPath);
    await pool.query(seedSql);
    console.log('✅ Demo seed data inserted successfully.');

    // Quick verification count
    const usersCount = await pool.query('SELECT COUNT(*) FROM users');
    const txnCount = await pool.query('SELECT COUNT(*) FROM transactions');
    const disputeCount = await pool.query('SELECT COUNT(*) FROM disputes');

    console.log('📊 Verification:');
    console.log(`   - Users: ${usersCount.rows[0].count}`);
    console.log(`   - Transactions: ${txnCount.rows[0].count}`);
    console.log(`   - Disputes: ${disputeCount.rows[0].count}`);

    console.log('🎉 Database initialization complete!');
  } catch (error) {
    console.error('❌ Database seed error:', error);
  } finally {
    await pool.end();
  }
}

runSeed();
