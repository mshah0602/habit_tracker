const db = require('../../config/db');
const { NotFoundError } = require('../../middleware/errorHandler');
const { isDueOn } = require('../habits/habits.service');
const notificationService = require('../../notifications/notification.service');
const { MILESTONES } = require('../../notifications/email.service');

/**
 * Recalculate and persist the streak for a given habit.
 * Algorithm:
 *   1. Fetch all 'completed' check-ins ordered by checked_date DESC
 *   2. Walk backwards from today through due days
 *   3. current_streak = consecutive due-day completions from today backwards
 *   4. longest_streak = max of (previous longest, new current)
 *
 * @param {string} habitId - UUID of the habit to recalculate
 * @returns {Promise<{ current_streak: number, longest_streak: number, last_checkin_date: string|null, streak_start_date: string|null }>}
 */
const recalculateStreak = async (habitId) => {
  // Fetch habit to get frequency config + existing longest_streak
  const habitRes = await db.query(
    'SELECT * FROM habits WHERE id = $1',
    [habitId],
  );
  const habit = habitRes.rows[0];
  if (!habit) throw NotFoundError('Habit not found');

  // Fetch existing streak row for longest_streak baseline
  const streakRes = await db.query(
    'SELECT * FROM habit_streaks WHERE habit_id = $1',
    [habitId],
  );
  const existing = streakRes.rows[0];

  // Fetch all completed check-ins, most recent first
  const checkinRes = await db.query(
    `SELECT checked_date::text AS checked_date
     FROM habit_checkins
     WHERE habit_id = $1 AND status = 'completed'
     ORDER BY checked_date DESC`,
    [habitId],
  );

  const completedDates = new Set(checkinRes.rows.map((r) => r.checked_date));

  // Walk backwards from today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let currentStreak = 0;
  let streakRunning  = true;
  let streakStartDate = null;
  let lastCheckinDate = null;

  // Find last check-in date
  if (checkinRes.rows.length > 0) {
    lastCheckinDate = checkinRes.rows[0].checked_date;
  }

  // Walk at most 366 days back (safety bound)
  for (let daysBack = 0; daysBack < 366 && streakRunning; daysBack++) {
    const cursor = new Date(today);
    cursor.setDate(today.getDate() - daysBack);
    const dow       = cursor.getDay();
    const dateStr   = cursor.toISOString().split('T')[0];
    const isDue     = isDueOn(habit, dow);

    if (!isDue) {
      // Not a scheduled day — skip and continue
      continue;
    }

    // It's a due day
    if (completedDates.has(dateStr)) {
      // Completed — extend streak
      currentStreak++;
      streakStartDate = dateStr;
    } else {
      // Missed today's due day — only break if not paused AND it's today or past
      if (!habit.is_paused || daysBack > 0) {
        // If the habit just hasn't been checked today yet (daysBack === 0),
        // don't break — future check-in could still happen.
        if (daysBack === 0) {
          // Today hasn't been checked yet; streak is still alive from yesterday
          continue;
        }
        streakRunning = false;
      }
      // If paused, skip but don't break
    }
  }

  const prevLongest = existing ? existing.longest_streak : 0;
  const longestStreak = Math.max(prevLongest, currentStreak);

  // Upsert streak row
  await db.query(
    `INSERT INTO habit_streaks
       (habit_id, user_id, current_streak, longest_streak, last_checkin_date, streak_start_date)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (habit_id) DO UPDATE SET
       current_streak    = EXCLUDED.current_streak,
       longest_streak    = EXCLUDED.longest_streak,
       last_checkin_date = EXCLUDED.last_checkin_date,
       streak_start_date = EXCLUDED.streak_start_date,
       updated_at        = NOW()`,
    [
      habitId,
      habit.user_id,
      currentStreak,
      longestStreak,
      lastCheckinDate,
      streakStartDate,
    ],
  );


  // Trigger milestone notification if reached (non-blocking)
  if (MILESTONES.includes(currentStreak)) {
    notificationService.triggerStreakMilestone(habitId, habit, currentStreak).catch(() => {});
  }

  return {
    current_streak:   currentStreak,
    longest_streak:   longestStreak,
    last_checkin_date:  lastCheckinDate,
    streak_start_date:  streakStartDate,
  };
};

/**
 * Get streaks for all habits belonging to a user.
 * @param {string} userId
 * @returns {Promise<object[]>}
 */
const getAllStreaks = async (userId) => {
  const { rows } = await db.query(
    `SELECT hs.*, h.title, h.color, h.icon
     FROM habit_streaks hs
     JOIN habits h ON h.id = hs.habit_id
     WHERE hs.user_id = $1
     ORDER BY hs.current_streak DESC`,
    [userId],
  );
  return rows;
};

/**
 * Get the streak for a specific habit (ownership checked).
 * @param {string} userId
 * @param {string} habitId
 * @returns {Promise<object>}
 */
const getHabitStreak = async (userId, habitId) => {
  const { rows } = await db.query(
    `SELECT hs.*, h.title, h.color, h.icon
     FROM habit_streaks hs
     JOIN habits h ON h.id = hs.habit_id
     WHERE hs.habit_id = $1 AND hs.user_id = $2`,
    [habitId, userId],
  );
  if (!rows[0]) throw NotFoundError('Streak not found for this habit');
  return rows[0];
};

module.exports = { recalculateStreak, getAllStreaks, getHabitStreak };
