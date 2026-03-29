const db = require('../../config/db');
const { NotFoundError } = require('../../middleware/errorHandler');
const { recalculateStreak } = require('../streaks/streaks.service');
const { isDueOn } = require('../habits/habits.service');
const { emitToUser } = require('../../realtime/rooms');
const { EVENTS } = require('../../realtime/events');

/**
 * Verify that a habit belongs to the requesting user.
 * @param {string} habitId
 * @param {string} userId
 * @returns {Promise<object>} The habit row
 */
const verifyHabitOwnership = async (habitId, userId) => {
  const { rows } = await db.query(
    'SELECT * FROM habits WHERE id = $1 AND user_id = $2',
    [habitId, userId],
  );
  if (!rows[0]) throw NotFoundError('Habit not found');
  return rows[0];
};

/**
 * Create (or upsert) a check-in for a habit on a given date.
 * Triggers streak recalculation after successful upsert.
 *
 * @param {string} userId
 * @param {{ habit_id: string, checked_date: string, status?: string, note?: string }} data
 * @returns {Promise<{ checkin: object, streak: object }>}
 */
const createCheckin = async (userId, data) => {
  const { habit_id, checked_date, status = 'completed', note } = data;

  await verifyHabitOwnership(habit_id, userId);

  // Validate date is not in the future

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (new Date(checked_date) > today) {
    throw new Error('checked_date cannot be in the future');
  }

  const { rows } = await db.query(
    `INSERT INTO habit_checkins (habit_id, user_id, checked_date, status, note)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (habit_id, checked_date) DO UPDATE SET
       status = EXCLUDED.status,
       note   = EXCLUDED.note
     RETURNING *`,
    [habit_id, userId, checked_date, status, note || null],
  );

  const checkin = rows[0];
  const streak = await recalculateStreak(habit_id);

  // ── Real-time push ──────────────────────────────────────────────────────────
  emitToUser(userId, EVENTS.CHECKIN_UPDATED, {
    habitId: habit_id,
    date: checkin.checked_date,
    status: checkin.status,
    note: checkin.note,
    checkinId: checkin.id,
  });
  emitToUser(userId, EVENTS.STREAK_UPDATED, {
    habitId: habit_id,
    currentStreak: streak.current_streak,
    longestStreak: streak.longest_streak,
    lastCheckinDate: streak.last_checkin_date,
  });

  return { checkin, streak };
};

/**
 * Update an existing check-in.
 * @param {string} userId
 * @param {string} checkinId
 * @param {{ status?: string, note?: string }} data
 * @returns {Promise<{ checkin: object, streak: object }>}
 */
const updateCheckin = async (userId, checkinId, data) => {
  const fields = [];
  const values = [];
  let idx = 1;

  if (data.status !== undefined) { fields.push(`status = $${idx++}`); values.push(data.status); }
  if (data.note !== undefined) { fields.push(`note = $${idx++}`); values.push(data.note); }

  if (fields.length === 0) throw new Error('No fields to update');

  values.push(checkinId, userId);
  const { rows } = await db.query(
    `UPDATE habit_checkins SET ${fields.join(', ')}
     WHERE id = $${idx} AND user_id = $${idx + 1}
     RETURNING *`,
    values,
  );
  if (!rows[0]) throw NotFoundError('Check-in not found');

  const checkin = rows[0];
  const streak = await recalculateStreak(checkin.habit_id);

  // ── Real-time push ──────────────────────────────────────────────────────────
  emitToUser(userId, EVENTS.CHECKIN_UPDATED, {
    habitId: checkin.habit_id,
    date: checkin.checked_date,
    status: checkin.status,
    note: checkin.note,
    checkinId: checkin.id,
  });
  emitToUser(userId, EVENTS.STREAK_UPDATED, {
    habitId: checkin.habit_id,
    currentStreak: streak.current_streak,
    longestStreak: streak.longest_streak,
    lastCheckinDate: streak.last_checkin_date,
  });

  return { checkin, streak };
};

/**
 * Delete a check-in and recalculate the streak.
 * @param {string} userId
 * @param {string} checkinId
 * @returns {Promise<{ streak: object }>}
 */
const deleteCheckin = async (userId, checkinId) => {
  const { rows } = await db.query(
    'DELETE FROM habit_checkins WHERE id = $1 AND user_id = $2 RETURNING *',
    [checkinId, userId],
  );
  if (!rows[0]) throw NotFoundError('Check-in not found');

  const habit = rows[0];
  const streak = await recalculateStreak(habit.habit_id);

  // ── Real-time push ──────────────────────────────────────────────────────────
  emitToUser(userId, EVENTS.CHECKIN_UPDATED, {
    habitId: habit.habit_id,
    date: habit.checked_date,
    status: null, // deleted
    note: null,
    checkinId: null,
    deleted: true,
  });
  emitToUser(userId, EVENTS.STREAK_UPDATED, {
    habitId: habit.habit_id,
    currentStreak: streak.current_streak,
    longestStreak: streak.longest_streak,
    lastCheckinDate: streak.last_checkin_date,
  });

  return { streak };
};

/**
 * List all check-ins for a habit (paginated, optional date-range filter).
 * @param {string} userId
 * @param {string} habitId
 * @param {{ page?: number, limit?: number, from?: string, to?: string }} opts
 * @returns {Promise<{ checkins: object[], meta: object }>}
 */
const listCheckins = async (userId, habitId, opts = {}) => {
  await verifyHabitOwnership(habitId, userId);

  const page = parseInt(opts.page, 10) || 1;
  const limit = parseInt(opts.limit, 10) || 30;
  const offset = (page - 1) * limit;

  const conditions = ['habit_id = $1', 'user_id = $2'];
  const values = [habitId, userId];
  let idx = 3;

  if (opts.from) { conditions.push(`checked_date >= $${idx++}`); values.push(opts.from); }
  if (opts.to) { conditions.push(`checked_date <= $${idx++}`); values.push(opts.to); }

  const countRes = await db.query(
    `SELECT COUNT(*) FROM habit_checkins WHERE ${conditions.join(' AND ')}`,
    values,
  );
  const total = parseInt(countRes.rows[0].count, 10);

  const { rows } = await db.query(
    `SELECT * FROM habit_checkins
     WHERE ${conditions.join(' AND ')}
     ORDER BY checked_date DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...values, limit, offset],
  );

  return {
    checkins: rows,
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  };
};

/**
 * Build calendar heatmap data for a habit for a given month.
 * Returns one entry per calendar day with status:
 *   completed | skipped | failed | missed | not_due | future
 *
 * @param {string} userId
 * @param {string} habitId
 * @param {{ year?: string|number, month?: string|number }} opts - month is 1-indexed
 * @returns {Promise<Array<{ date: string, status: string }>>}
 */
const getCalendar = async (userId, habitId, opts = {}) => {
  const habit = await verifyHabitOwnership(habitId, userId);

  const now = new Date();
  const year = parseInt(opts.year, 10) || now.getFullYear();
  const month = parseInt(opts.month, 10) || (now.getMonth() + 1); // 1-indexed

  // First and last day of the requested month
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const today = now.toISOString().split('T')[0];

  // Fetch all check-ins for this habit in the month
  const { rows } = await db.query(
    `SELECT checked_date::text AS checked_date, status
     FROM habit_checkins
     WHERE habit_id = $1
       AND checked_date >= $2
       AND checked_date <= $3`,
    [habitId, firstDay.toISOString().split('T')[0], lastDay.toISOString().split('T')[0]],
  );

  const checkinMap = {};
  for (const r of rows) checkinMap[r.checked_date] = r.status;

  const result = [];
  for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const dow = d.getDay();
    const isDue = isDueOn(habit, dow);

    let status;
    if (dateStr > today) {
      status = 'future';
    } else if (!isDue || dateStr < habit.start_date || (habit.end_date && dateStr > habit.end_date)) {
      status = 'not_due';
    } else if (checkinMap[dateStr]) {
      status = checkinMap[dateStr]; // 'completed' | 'skipped' | 'failed'
    } else {
      status = 'missed';
    }

    result.push({ date: dateStr, status });
  }

  return result;
};

module.exports = { createCheckin, updateCheckin, deleteCheckin, listCheckins, getCalendar };
