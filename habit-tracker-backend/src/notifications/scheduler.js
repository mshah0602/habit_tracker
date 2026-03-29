/**
 * Cron Scheduler — node-cron based background jobs.
 *
 * ── How to test each job manually (without waiting for the cron schedule) ──
 *
 *   In a Node.js REPL or a scratch script:
 *
 *   const { runDailyReminders, runStreakMilestoneCheck,
 *           runWeeklySummary, runCleanup } = require('./src/notifications/scheduler');
 *
 *   // Then call the one you want to test:
 *   runDailyReminders();
 *   runStreakMilestoneCheck();
 *   runWeeklySummary();
 *   runCleanup();
 *
 *   Each function returns a Promise. Await it or let it run fire-and-forget.
 *   Logs will appear in the console with [scheduler] prefix.
 */

const cron                = require('node-cron');
const db                  = require('../config/db');
const { sendReminderEmail, sendStreakMilestoneEmail, sendWeeklySummaryEmail, MILESTONES } = require('./email.service');
const { logNotification, wasNotificationSentToday, buildWeeklySummary } = require('./notification.service');
const { emitToUser }      = require('../realtime/rooms');
const { EVENTS }          = require('../realtime/events');

// ─── Job 1: Daily Reminder Emails ─────────────────────────────────────────────
// Runs every hour. Finds users whose local time matches their reminder window
// and have incomplete habits, then sends reminder emails (once per day).

/**
 * Core logic for the daily reminder job — exported for manual testing.
 * @returns {Promise<void>}
 */
const runDailyReminders = async () => {
  console.log('[scheduler] Running daily reminder check...');

  // Find all active users who have:
  //   - reminder_enabled = true
  //   - at least one active reminder whose remind_time is within the current hour (UTC)
  //     Note: In production you would convert to user timezone; here we match UTC hour
  const nowUtc  = new Date();
  const utcHour = nowUtc.getUTCHours();
  const utcMin  = nowUtc.getUTCMinutes();
  const today   = nowUtc.toISOString().split('T')[0];

  // Users with a reminder set for this hour (±30-min window) who haven't been reminded today
  const { rows: users } = await db.query(
    `SELECT DISTINCT u.id, u.name, u.email, u.timezone
     FROM users u
     JOIN reminders r ON r.user_id = u.id
     WHERE u.notif_reminder_enabled = TRUE
       AND r.is_active = TRUE
       AND EXTRACT(HOUR FROM r.remind_time) = $1
     ORDER BY u.id`,
    [utcHour],
  );

  console.log(`[scheduler] Found ${users.length} user(s) in reminder window.`);

  for (const user of users) {
    try {
      // Deduplication: only send once per day
      const alreadySent = await wasNotificationSentToday(user.id, 'reminder');
      if (alreadySent) continue;

      // Fetch today's incomplete habits for this user
      const { rows: habits } = await db.query(
        `SELECT h.id, h.title, h.icon, h.frequency_type, h.frequency_days,
                COALESCE(hs.current_streak, 0) AS current_streak
         FROM habits h
         LEFT JOIN habit_checkins hc ON hc.habit_id = h.id AND hc.checked_date = $2
         LEFT JOIN habit_streaks  hs ON hs.habit_id = h.id
         WHERE h.user_id = $1
           AND h.is_active  = TRUE
           AND h.is_paused  = FALSE
           AND h.start_date <= $2
           AND (h.end_date IS NULL OR h.end_date >= $2)
           AND (hc.status IS NULL OR hc.status != 'completed')`,
        [user.id, today],
      );

      if (habits.length === 0) continue;

      const ok = await sendReminderEmail(user, habits);

      // ── Real-time push ────────────────────────────────────────────────────────
      // Also push a real-time in-app notification, even if email is off.
      // The frontend can show a toast/banner using this event.
      emitToUser(user.id, EVENTS.REMINDER_FIRED, {
        habits: habits.map((h) => ({ id: h.id, title: h.title, streak: h.current_streak })),
        message: `You have ${habits.length} habit${habits.length > 1 ? 's' : ''} to check in today!`,
      });

      await logNotification({
        userId:   user.id,
        type:     'reminder',
        status:   ok ? 'sent' : 'failed',
        metadata: { incompleteHabits: habits.map((h) => h.title), date: today },
      });
    } catch (err) {
      console.error(`[scheduler] Reminder job error for user ${user.id}:`, err.message);
    }
  }

  console.log('[scheduler] Daily reminder check complete.');
};

// ─── Job 2: Streak Milestone Checker ─────────────────────────────────────────
// Runs every day at midnight UTC. Checks for streaks hitting milestone numbers.

/**
 * Core logic for the streak milestone job — exported for manual testing.
 * @returns {Promise<void>}
 */
const runStreakMilestoneCheck = async () => {
  console.log('[scheduler] Running streak milestone check...');

  // Find streaks that JUST hit a milestone (current_streak IN (7,14,30,60,100))
  const { rows } = await db.query(
    `SELECT hs.habit_id, hs.current_streak, hs.user_id,
            h.title AS habit_title, h.icon AS habit_icon,
            u.name  AS user_name, u.email AS user_email,
            u.notif_streak_emails
     FROM habit_streaks hs
     JOIN habits h ON h.id  = hs.habit_id
     JOIN users  u ON u.id  = hs.user_id
     WHERE hs.current_streak = ANY($1::int[])
       AND h.is_active = TRUE
       AND u.notif_streak_emails = TRUE`,
    [MILESTONES],
  );

  console.log(`[scheduler] Found ${rows.length} milestone streak(s) to notify.`);

  for (const row of rows) {
    try {
      const alreadySent = await wasNotificationSentToday(row.user_id, 'streak_milestone', row.habit_id);
      if (alreadySent) continue;

      const user  = { id: row.user_id, name: row.user_name,  email: row.user_email };
      const habit = { title: row.habit_title, icon: row.habit_icon };

      const ok = await sendStreakMilestoneEmail(user, habit, row.current_streak);

      await logNotification({
        userId:   row.user_id,
        habitId:  row.habit_id,
        type:     'streak_milestone',
        status:   ok ? 'sent' : 'failed',
        metadata: { streakCount: row.current_streak, habitTitle: row.habit_title },
      });
    } catch (err) {
      console.error(`[scheduler] Milestone job error for habit ${row.habit_id}:`, err.message);
    }
  }

  console.log('[scheduler] Streak milestone check complete.');
};

// ─── Job 3: Weekly Summary ────────────────────────────────────────────────────
// Runs every Sunday at 20:00 UTC. Sends recap email to opted-in users.

/**
 * Core logic for the weekly summary job — exported for manual testing.
 * @returns {Promise<void>}
 */
const runWeeklySummary = async () => {
  console.log('[scheduler] Running weekly summary job...');

  const { rows: users } = await db.query(
    'SELECT id, name, email FROM users WHERE notif_weekly_summary = TRUE',
  );

  console.log(`[scheduler] Sending weekly summary to ${users.length} user(s).`);

  for (const user of users) {
    try {
      const alreadySent = await wasNotificationSentToday(user.id, 'weekly_summary');
      if (alreadySent) continue;

      const summaryData = await buildWeeklySummary(user.id);

      // Skip if user had 0 habits due (nothing to summarise)
      if (summaryData.totalDue === 0) continue;

      const ok = await sendWeeklySummaryEmail(user, summaryData);

      await logNotification({
        userId:   user.id,
        type:     'weekly_summary',
        status:   ok ? 'sent' : 'failed',
        metadata: {
          completionRate: summaryData.weeklyCompletionRate,
          completedCount: summaryData.completedCount,
        },
      });
    } catch (err) {
      console.error(`[scheduler] Weekly summary error for user ${user.id}:`, err.message);
    }
  }

  console.log('[scheduler] Weekly summary job complete.');
};

// ─── Job 4: Cleanup ───────────────────────────────────────────────────────────
// Runs every day at 3AM UTC. Deletes notification_log entries older than 90 days.

/**
 * Core logic for the cleanup job — exported for manual testing.
 * @returns {Promise<void>}
 */
const runCleanup = async () => {
  console.log('[scheduler] Running notification log cleanup...');
  try {
    const { rowCount } = await db.query(
      `DELETE FROM notification_log WHERE sent_at < NOW() - INTERVAL '90 days'`,
    );
    console.log(`[scheduler] Cleanup: deleted ${rowCount} old notification_log row(s).`);
  } catch (err) {
    console.error('[scheduler] Cleanup job error:', err.message);
  }
};

// ─── Register Cron Jobs ───────────────────────────────────────────────────────

/**
 * Initialize all scheduled jobs. Call this once from app.js at startup.
 * Each job is wrapped in its own try/catch so one failure cannot affect others.
 */
const initScheduler = () => {
  // Job 1: Daily reminders — every hour
  cron.schedule('0 * * * *', async () => {
    try { await runDailyReminders(); }
    catch (err) { console.error('[scheduler] Daily reminder job threw unexpectedly:', err.message); }
  });

  // Job 2: Streak milestones — daily at midnight UTC
  cron.schedule('0 0 * * *', async () => {
    try { await runStreakMilestoneCheck(); }
    catch (err) { console.error('[scheduler] Streak milestone job threw unexpectedly:', err.message); }
  });

  // Job 3: Weekly summary — every Sunday at 20:00 UTC
  cron.schedule('0 20 * * 0', async () => {
    try { await runWeeklySummary(); }
    catch (err) { console.error('[scheduler] Weekly summary job threw unexpectedly:', err.message); }
  });

  // Job 4: Cleanup — daily at 3AM UTC
  cron.schedule('0 3 * * *', async () => {
    try { await runCleanup(); }
    catch (err) { console.error('[scheduler] Cleanup job threw unexpectedly:', err.message); }
  });

  console.log('[scheduler] All 4 cron jobs registered ✓');
};

module.exports = { initScheduler, runDailyReminders, runStreakMilestoneCheck, runWeeklySummary, runCleanup };
