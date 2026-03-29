const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
    try {
        const migrationsDir = path.join(__dirname, 'migrations');
        const files = fs.readdirSync(migrationsDir)
            .filter(f => f.endsWith('.sql'))
            .sort();

        console.log(`[migrate] Found ${files.length} migration files`);

        for (const file of files) {
            console.log(`[migrate] Running ${file}...`);
            const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
            await pool.query(sql);
            console.log(`[migrate] ${file} completed`);
        }

        console.log('[migrate] Success — all migrations executed');
        process.exit(0);
    } catch (err) {
        console.error('[migrate] Error:', err.message);
        process.exit(1);
    }
}

migrate();