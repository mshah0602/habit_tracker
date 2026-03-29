const db = require('../../config/db');
const { NotFoundError } = require('../../middleware/errorHandler');
const { emitToUser } = require('../../realtime/rooms');
const { EVENTS }     = require('../../realtime/events');

/**
 * Get all habits for a user with optional filters.
 * @param {string} userId
 * @param {{ category_id?: string, is_active?: boolean, frequency_type?: string }} filters
 * @returns {Promise<object[]>}
 */
const listHabits = async (userId, filters = {}) => {
  const conditions = ['h.user_id = $1'];
  const values = [userId];
  let idx = 2;

  if (filters.category_id !== undefined) {
    conditions.push(`h.category_id = $${idx++}`);
    values.push(filters.category_id);
  }
  if (filters.is_active !== undefined) {
    conditions.push(`h.is_active = $${idx++}`);
    values.push(filters.is_active === 'true' || filters.is_active === true);
  }
  if (filters.frequency_type !== undefined) {
    conditions.push(`h.frequency_type = $${idx++}`);
    values.push(filters.frequency_type);
  }

  const { rows } = await db.query(
    `SELECT h.*,
            c.name  AS category_name,
            c.color AS category_color,
            c.icon  AS category_icon
     FROM habits h
     LEFT JOIN categories c ON c.id = h.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY h.created_at DESC`,
    values,
  );
  return rows;
};

/**
 * Create a habit and auto-create its streak row.
 * @param {string} userId
 * @param {object} data
 * @returns {Promise<object>}
 */
const createHabit = async (userId, data) => {
  const client = await require('../../config/db').getClient();
  try {
    await client.query('BEGIN');

    const {
      category_id, title, description, frequency_type,
      frequency_days, target_count = 1, color = '#6366f1',
      icon, start_date, end_date,
    } = data;

    const { rows } = await client.query(
      `INSERT INTO habits
         (user_id, category_id, title, description, frequency_type,
          frequency_days, target_count, color, icon, start_date, end_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [userId, category_id || null, title, description || null,
       frequency_type, frequency_days || null, target_count,
       color, icon || null, start_date || new Date().toISOString().split('T')[0], end_date || null],
    );
    const habit = rows[0];

    // Auto-create streak row
    await client.query(
      'INSERT INTO habit_streaks (habit_id, user_id) VALUES ($1, $2)',
      [habit.id, userId],
    );

    await client.query('COMMIT');

    // ── Real-time push ────────────────────────────────────────────────────────
    emitToUser(userId, EVENTS.HABIT_CREATED, habit);

    return habit;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Get a single habit with today's check-in status.
 * @param {string} userId
 * @param {string} habitId
 * @returns {Promise<object>}
 */
const getHabit = async (userId, habitId) => {
  const today = new Date().toISOString().split('T')[0];
  const { rows } = await db.query(
    `SELECT h.*,
            c.name  AS category_name,
            c.color AS category_color,
            c.icon  AS category_icon,
            hc.id     AS checkin_id,
            hc.status AS checkin_status,
            hc.note   AS checkin_note,
            hs.current_streak,
            hs.longest_streak
     FROM habits h
     LEFT JOIN categories c    ON c.id  = h.category_id
     LEFT JOIN habit_checkins hc ON hc.habit_id = h.id AND hc.checked_date = $3
     LEFT JOIN habit_streaks  hs ON hs.habit_id = h.id
     WHERE h.id = $1 AND h.user_id = $2`,
    [habitId, userId, today],
  );
  if (!rows[0]) throw NotFoundError('Habit not found');
  const row = rows[0];
  return {
    ...row,
    is_completed_today: row.checkin_status === 'completed',
    today_checkin: row.checkin_id
      ? { id: row.checkin_id, status: row.checkin_status, note: row.checkin_note }
      : null,
  };
};

/**
 * Update a habit.
 * @param {string} userId
 * @param {string} habitId
 * @param {object} data
 * @returns {Promise<object>}
 */
const updateHabit = async (userId, habitId, data) => {
  const allowed = [
    'title', 'description', 'category_id', 'frequency_type', 'frequency_days',
    'target_count', 'color', 'icon', 'start_date', 'end_date',
  ];
  const fields = [];
  const values = [];
  let idx = 1;

  for (const key of allowed) {
    if (data[key] !== undefined) {
      fields.push(`${key} = $${idx++}`);
      values.push(data[key]);
    }
  }

  if (fields.length === 0) return getHabit(userId, habitId);

  values.push(habitId, userId);
  const { rows } = await db.query(
    `UPDATE habits SET ${fields.join(', ')}
     WHERE id = $${idx} AND user_id = $${idx + 1}
     RETURNING *`,
    values,
  );
  if (!rows[0]) throw NotFoundError('Habit not found');

  // ── Real-time push ────────────────────────────────────────────────────────
  emitToUser(userId, EVENTS.HABIT_UPDATED, rows[0]);

  return rows[0];
};

/**
 * Soft-delete a habit (sets is_active = false).
 * @param {string} userId
 * @param {string} habitId
 * @returns {Promise<void>}
 */
const deleteHabit = async (userId, habitId) => {
  const { rowCount } = await db.query(
    'UPDATE habits SET is_active = FALSE WHERE id = $1 AND user_id = $2',
    [habitId, userId],
  );
  if (rowCount === 0) throw NotFoundError('Habit not found');

  // ── Real-time push ────────────────────────────────────────────────────────
  emitToUser(userId, EVENTS.HABIT_DELETED, { habitId });
};

/**
 * Toggle the is_paused state of a habit.
 * @param {string} userId
 * @param {string} habitId
 * @returns {Promise<object>}
 */
const togglePause = async (userId, habitId) => {
  const { rows } = await db.query(
    `UPDATE habits SET is_paused = NOT is_paused
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [habitId, userId],
  );
  if (!rows[0]) throw NotFoundError('Habit not found');

  // ── Real-time push (pause/unpause is a habit update) ──────────────────────
  emitToUser(userId, EVENTS.HABIT_UPDATED, rows[0]);

  return rows[0];
};

/**
 * Determine if a habit is due on a given weekday number.
 * @param {{ frequency_type: string, frequency_days: number[]|null }} habit
 * @param {number} dayOfWeek - 0 (Sun) – 6 (Sat)
 * @returns {boolean}
 */
const isDueOn = (habit, dayOfWeek) => {
  if (habit.frequency_type === 'daily') return true;
  if (!habit.frequency_days) return false;
  return habit.frequency_days.includes(dayOfWeek);
};

/**
 * GET /api/habits/today — most-used endpoint.
 * Returns all active, non-paused habits due today with check-in status.
 * Executes as a SINGLE optimised SQL query using LEFT JOINs.
 *
 * @param {string} userId
 * @returns {Promise<object[]>}
 */
const getTodayHabits = async (userId) => {
  const today = new Date().toISOString().split('T')[0];
  const todayDow = new Date().getDay(); // 0=Sun … 6=Sat

  const { rows } = await db.query(
    `SELECT
       h.id,
       h.title,
       h.description,
       h.color,
       h.icon,
       h.frequency_type,
       h.frequency_days,
       h.target_count,
       h.is_paused,
       h.start_date,
       h.end_date,
       c.id    AS category_id,
       c.name  AS category_name,
       c.color AS category_color,
       c.icon  AS category_icon,
       hs.current_streak,
       hs.longest_streak,
       hc.id     AS checkin_id,
       hc.status AS checkin_status,
       hc.note   AS checkin_note
     FROM habits h
     LEFT JOIN categories    c  ON c.id  = h.category_id
     LEFT JOIN habit_streaks hs ON hs.habit_id = h.id
     LEFT JOIN habit_checkins hc
            ON hc.habit_id = h.id AND hc.checked_date = $2
     WHERE h.user_id = $1
       AND h.is_active = TRUE
       AND h.is_paused = FALSE
       AND h.start_date <= $2
       AND (h.end_date IS NULL OR h.end_date >= $2)
     ORDER BY
       (hc.status = 'completed') ASC,   -- incomplete habits first
       COALESCE(hs.current_streak, 0) DESC`,
    [userId, today],
  );

  // Filter by due-day in JS (avoids complex PG array containment for all freq types)
  return rows
    .filter((h) => isDueOn({ frequency_type: h.frequency_type, frequency_days: h.frequency_days }, todayDow))
    .map((h) => ({
      id:           h.id,
      title:        h.title,
      description:  h.description,
      color:        h.color,
      icon:         h.icon,
      frequency_type: h.frequency_type,
      frequency_days: h.frequency_days,
      target_count: h.target_count,
      category: h.category_id ? {
        id:    h.category_id,
        name:  h.category_name,
        color: h.category_color,
        icon:  h.category_icon,
      } : null,
      current_streak:     h.current_streak || 0,
      longest_streak:     h.longest_streak || 0,
      is_completed_today: h.checkin_status === 'completed',
      today_checkin: h.checkin_id
        ? { id: h.checkin_id, status: h.checkin_status, note: h.checkin_note }
        : null,
    }));
};

module.exports = {
  listHabits, createHabit, getHabit, updateHabit,
  deleteHabit, togglePause, getTodayHabits, isDueOn,
};
