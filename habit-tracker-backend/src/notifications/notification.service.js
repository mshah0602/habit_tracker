const db = require('../config/db');

/**
 * Write a record to the notification_log table.
 * Never throws — email failures are logged, not propagated.
 *
 * @param {{ userId: string, habitId?: string|null, type: string, status?: string, metadata?: object }} opts
 * @returns {Promise<void>}
 */
const logNotification = async ({ userId, habitId = null, type, status = 'sent', metadata = null }) => {
  try {
    await db.query(
      `INSERT INTO notification_log (user_id, habit_id, type, status, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, habitId, type, status, metadata ? JSON.stringify(metadata) : null],
    );
  } catch (err) {
    console.error('[notif] Failed to write notification_log:', err.message);
  }
};

/**
 * Check whether a notification of a given type was already sent to a user today.
 * Used to prevent duplicate reminder/weekly emails.
 *
 * @param {string}      userId
 * @param {string}      type      - e.g. 'reminder'
 * @param {string|null} [habitId] - optional filter by habit
 * @returns {Promise<boolean>}
 */
const wasNotificationSentToday = async (userId, type, habitId = null) => {
  const today = new Date().toISOString().split('T')[0];

  const conditions = ['user_id = $1', 'type = $2', `sent_at::date = '${today}'`, "status = 'sent'"];
  const values     = [userId, type];

  if (habitId) {
    conditions.push(`habit_id = $3`);
    values.push(habitId);
  }

  const { rows } = await db.query(
    `SELECT id FROM notification_log WHERE ${conditions.join(' AND ')} LIMIT 1`,
    values,
  );
  return rows.length > 0;
};

/**
 * Build a weekly summary data object for a user from the last 7 days of check-ins.
 *
 * Returns:
 *   { completedCount, totalDue, topHabit, longestStreak, weeklyCompletionRate, habitBreakdown[] }
 *
 * @param {string} userId
 * @returns {Promise<object>}
 */
const buildWeeklySummary = async (userId) => {
  const today     = new Date().toISOString().split('T')[0];
  const weekAgo   = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  // Per-habit completed count this week
  const { rows: checkinRows } = await db.query(
    `SELECT
       h.id,
       h.title,
       h.icon,
       COUNT(hc.id) FILTER (WHERE hc.status = 'completed') AS completed_this_week,
       hs.current_streak
     FROM habits h
     LEFT JOIN habit_checkins hc ON hc.habit_id = h.id
         AND hc.checked_date >= $2
         AND hc.checked_date <= $3
     LEFT JOIN habit_streaks hs ON hs.habit_id = h.id
     WHERE h.user_id = $1 AND h.is_active = TRUE
     GROUP BY h.id, h.title, h.icon, hs.current_streak
     ORDER BY completed_this_week DESC`,
    [userId, weekAgo, today],
  );

  if (checkinRows.length === 0) {
    return {
      completedCount:       0,
      totalDue:             0,
      topHabit:             null,
      longestStreak:        0,
      weeklyCompletionRate: 0,
      habitBreakdown:       [],
    };
  }

  const completedCount = checkinRows.reduce((s, r) => s + parseInt(r.completed_this_week, 10), 0);
  const totalDue       = checkinRows.length * 7; // simplified — 7 possible days per habit
  const topHabit       = {
    title:            checkinRows[0].title,
    completedThisWeek: parseInt(checkinRows[0].completed_this_week, 10),
  };
  const longestStreak  = Math.max(...checkinRows.map((r) => parseInt(r.current_streak || 0, 10)));
  const weeklyCompletionRate = totalDue > 0 ? Math.round((completedCount / totalDue) * 100) : 0;

  const habitBreakdown = checkinRows.map((r) => ({
    title:            r.title,
    icon:             r.icon,
    completedThisWeek: parseInt(r.completed_this_week, 10),
    currentStreak:    parseInt(r.current_streak || 0, 10),
    perfect:          parseInt(r.completed_this_week, 10) >= 7,
  }));

  return { completedCount, totalDue, topHabit, longestStreak, weeklyCompletionRate, habitBreakdown };
};

/**
 * Trigger a streak milestone notification: log it and fire the email.
 * Called from streaks.service.js — non-blocking (caller should .catch(() => {})).
 *
 * @param {string} habitId
 * @param {{ user_id: string, title: string, icon: string }} habit
 * @param {number} streakCount
 * @returns {Promise<void>}
 */
const triggerStreakMilestone = async (habitId, habit, streakCount) => {
  // Fetch user (need email + preferences)
  const { rows } = await db.query(
    'SELECT * FROM users WHERE id = $1',
    [habit.user_id],
  );
  const user = rows[0];
  if (!user || !user.notif_streak_emails) return;

  // Prevent duplicate for same habit + streakCount today
  const alreadySent = await wasNotificationSentToday(user.id, 'streak_milestone', habitId);
  if (alreadySent) return;

  const { sendStreakMilestoneEmail } = require('./email.service');
  const ok = await sendStreakMilestoneEmail(user, habit, streakCount);

  await logNotification({
    userId:   user.id,
    habitId,
    type:     'streak_milestone',
    status:   ok ? 'sent' : 'failed',
    metadata: { streakCount, habitTitle: habit.title },
  });
};

module.exports = { logNotification, wasNotificationSentToday, buildWeeklySummary, triggerStreakMilestone };
