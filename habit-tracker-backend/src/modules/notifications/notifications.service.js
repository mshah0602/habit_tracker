const db = require('../../config/db');

/**
 * Get notification preferences for a user (the 3 notif_* columns on users).
 * @param {string} userId
 * @returns {Promise<{ reminder_enabled: boolean, streak_emails: boolean, weekly_summary: boolean }>}
 */
const getPreferences = async (userId) => {
  const { rows } = await db.query(
    `SELECT notif_reminder_enabled AS reminder_enabled,
            notif_streak_emails    AS streak_emails,
            notif_weekly_summary   AS weekly_summary
     FROM users WHERE id = $1`,
    [userId],
  );
  return rows[0] || {};
};

/**
 * Update notification preferences for a user.
 * @param {string} userId
 * @param {{ reminder_enabled?: boolean, streak_emails?: boolean, weekly_summary?: boolean }} data
 * @returns {Promise<object>}
 */
const updatePreferences = async (userId, data) => {
  const fields = [];
  const values = [];
  let idx = 1;

  if (data.reminder_enabled !== undefined) { fields.push(`notif_reminder_enabled = $${idx++}`); values.push(data.reminder_enabled); }
  if (data.streak_emails !== undefined) { fields.push(`notif_streak_emails    = $${idx++}`); values.push(data.streak_emails); }
  if (data.weekly_summary !== undefined) { fields.push(`notif_weekly_summary   = $${idx++}`); values.push(data.weekly_summary); }

  if (fields.length === 0) return getPreferences(userId);

  values.push(userId);
  await db.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}`,
    values,
  );
  return getPreferences(userId);
};

/**
 * Get the last 30 notification log records for a user.
 * @param {string} userId
 * @returns {Promise<object[]>}
 */
const getNotificationLog = async (userId) => {
  const { rows } = await db.query(
    `SELECT nl.id, nl.type, nl.status, nl.sent_at, nl.metadata,
            h.title AS habit_title
     FROM notification_log nl
     LEFT JOIN habits h ON h.id = nl.habit_id
     WHERE nl.user_id = $1
     ORDER BY nl.sent_at DESC
     LIMIT 30`,
    [userId],
  );
  return rows;
};

module.exports = { getPreferences, updatePreferences, getNotificationLog };
