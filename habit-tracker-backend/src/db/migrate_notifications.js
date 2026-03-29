const fs = require('fs');
const path = require('path');
const db = require('../config/db');

async function migrate() {
  const migrationPath = path.join(__dirname, 'migrations', '002_notifications.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  console.log('Running migration: 002_notifications.sql...');
  
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('Migration completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await db.pool.end();
  }
}

migrate();
