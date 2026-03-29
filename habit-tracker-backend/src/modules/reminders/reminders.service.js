const db = require('../../config/db');
const { NotFoundError } = require('../../middleware/errorHandler');

/**
 * List all reminders for the user.
 * @param {string} userId
 * @returns {Promise<object[]>}
 */
const listReminders = async (userId) => {
  const { rows } = await db.query(
    `SELECT r.*, h.title AS habit_title
     FROM reminders r
     JOIN habits h ON h.id = r.habit_id
     WHERE r.user_id = $1
     ORDER BY r.remind_time ASC`,
    [userId],
  );
  return rows;
};

/**
 * Create a reminder for a habit.
 * @param {string} userId
 * @param {{ habit_id: string, remind_time: string, days_of_week?: number[], message?: string }} data
 * @returns {Promise<object>}
 */
const createReminder = async (userId, data) => {
  const { habit_id, remind_time, days_of_week = [0,1,2,3,4,5,6], message } = data;

  // Verify habit ownership
  const { rows: habitRows } = await db.query(
    'SELECT id FROM habits WHERE id = $1 AND user_id = $2',
    [habit_id, userId],
  );
  if (!habitRows[0]) throw NotFoundError('Habit not found');

  const { rows } = await db.query(
    `INSERT INTO reminders (habit_id, user_id, remind_time, days_of_week, message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [habit_id, userId, remind_time, days_of_week, message || null],
  );
  return rows[0];
};

/**
 * Update a reminder's time, days, or message.
 * @param {string} userId
 * @param {string} reminderId
 * @param {{ remind_time?: string, days_of_week?: number[], message?: string, is_active?: boolean }} data
 * @returns {Promise<object>}
 */
const updateReminder = async (userId, reminderId, data) => {
  const fields = [];
  const values = [];
  let idx = 1;

  if (data.remind_time  !== undefined) { fields.push(`remind_time = $${idx++}`);  values.push(data.remind_time); }
  if (data.days_of_week !== undefined) { fields.push(`days_of_week = $${idx++}`); values.push(data.days_of_week); }
  if (data.message      !== undefined) { fields.push(`message = $${idx++}`);      values.push(data.message); }
  if (data.is_active    !== undefined) { fields.push(`is_active = $${idx++}`);    values.push(data.is_active); }

  if (fields.length === 0) throw new Error('No fields to update');

  values.push(reminderId, userId);
  const { rows } = await db.query(
    `UPDATE reminders SET ${fields.join(', ')}
     WHERE id = $${idx} AND user_id = $${idx + 1}
     RETURNING *`,
    values,
  );
  if (!rows[0]) throw NotFoundError('Reminder not found');
  return rows[0];
};

/**
 * Delete a reminder.
 * @param {string} userId
 * @param {string} reminderId
 * @returns {Promise<void>}
 */
const deleteReminder = async (userId, reminderId) => {
  const { rowCount } = await db.query(
    'DELETE FROM reminders WHERE id = $1 AND user_id = $2',
    [reminderId, userId],
  );
  if (rowCount === 0) throw NotFoundError('Reminder not found');
};

/**
 * Toggle is_active on a reminder.
 * @param {string} userId
 * @param {string} reminderId
 * @returns {Promise<object>}
 */
const toggleReminder = async (userId, reminderId) => {
  const { rows } = await db.query(
    `UPDATE reminders SET is_active = NOT is_active
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [reminderId, userId],
  );
  if (!rows[0]) throw NotFoundError('Reminder not found');
  return rows[0];
};

module.exports = { listReminders, createReminder, updateReminder, deleteReminder, toggleReminder };
