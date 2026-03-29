const { Client } = require('pg');
const client = new Client({
  connectionString: 'postgresql://postgres:habitflow123@127.0.0.1:5432/postgres'
});

async function check() {
  try {
    await client.connect();
    console.log('Connected to PostgreSQL');
    const res = await client.query('SELECT 1');
    console.log('Query successful:', res.rows);
    
    const dbRes = await client.query("SELECT 1 FROM pg_database WHERE datname = 'habit_tracker'");
    if (dbRes.rowCount === 0) {
      console.log('Database habit_tracker does not exist. Creating...');
      await client.query('CREATE DATABASE habit_tracker');
      console.log('Database habit_tracker created.');
    } else {
      console.log('Database habit_tracker already exists.');
    }
    
    await client.end();
  } catch (err) {
    console.error('Error connecting to PostgreSQL:', err.message);
    process.exit(1);
  }
}

check();
