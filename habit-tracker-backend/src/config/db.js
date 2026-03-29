const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

// Pool event listeners
pool.on('connect', () => {
  if (process.env.NODE_ENV !== 'production') {
    console.log('[db] New client connected to PostgreSQL pool');
  }
});

pool.on('error', (err) => {
  console.error('[db] Unexpected error on idle client:', err.message);
  process.exit(-1);
});

/**
 * Execute a parameterised SQL query.
 * Logs queries that take longer than 500ms.
 *
 * @param {string} text  - Parameterised SQL string
 * @param {Array}  params - Bound parameter values
 * @returns {Promise<import('pg').QueryResult>}
 */
const query = async (text, params) => {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;

  if (duration > 500) {
    console.warn('[db] SLOW QUERY detected:', {
      duration: `${duration}ms`,
      query: text,
      rows: result.rowCount,
    });
  }

  return result;
};

/**
 * Acquire a dedicated client from the pool (for transactions).
 * Remember to call client.release() when done.
 *
 * @returns {Promise<import('pg').PoolClient>}
 */
const getClient = async () => pool.connect();

module.exports = { query, getClient, pool };
