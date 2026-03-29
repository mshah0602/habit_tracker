/**
 * Seed script — inserts demo data:
 *   1 user, 3 categories, 5 habits (mix of daily/weekly),
 *   30 days of check-in history so streaks are meaningful.
 *
 * Run: node src/db/seed.js
 */
require('dotenv').config();
const bcrypt = require('bcrypt');
const { query, pool } = require('../config/db');

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS, 10) || 12;

/**
 * Return a date string N days ago (YYYY-MM-DD).
 * @param {number} daysAgo
 */
const daysAogo = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

async function seed() {
  console.log('[seed] Starting...');

  // ── 1. User ─────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Password1', BCRYPT_ROUNDS);
  const userRes = await query(
    `INSERT INTO users (email, password_hash, name, timezone)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING *`,
    ['demo@habittracker.com', passwordHash, 'Demo User', 'America/New_York'],
  );
  const user = userRes.rows[0];
  console.log(`[seed] User: ${user.id} (${user.email})`);

  // ── 2. Categories ────────────────────────────────────────────────────────────
  const catRes = await query(
    `INSERT INTO categories (user_id, name, color, icon) VALUES
       ($1, 'Health & Fitness', '#22c55e', 'dumbbell'),
       ($1, 'Mind & Learning',  '#6366f1', 'book'),
       ($1, 'Productivity',     '#f59e0b', 'briefcase')
     ON CONFLICT DO NOTHING
     RETURNING *`,
    [user.id],
  );
  const [catHealth, catMind, catProd] = catRes.rows;
  console.log(`[seed] Categories: ${catRes.rows.map((c) => c.name).join(', ')}`);

  // ── 3. Habits ────────────────────────────────────────────────────────────────
  const habits = [];

  // Habit 1 — Daily meditation (daily)
  const h1 = await query(
    `INSERT INTO habits
       (user_id, category_id, title, description, frequency_type, color, icon, start_date)
     VALUES ($1,$2,'Morning Meditation','10 minutes of mindfulness','daily','#6366f1','🧘',$3)
     RETURNING *`,
    [user.id, catMind?.id || null, daysAogo(30)],
  );
  habits.push(h1.rows[0]);

  // Habit 2 — Daily exercise (daily)
  const h2 = await query(
    `INSERT INTO habits
       (user_id, category_id, title, description, frequency_type, color, icon, start_date)
     VALUES ($1,$2,'30-min Workout','Any physical activity for 30 minutes','daily','#22c55e','💪',$3)
     RETURNING *`,
    [user.id, catHealth?.id || null, daysAogo(30)],
  );
  habits.push(h2.rows[0]);

  // Habit 3 — Read (daily)
  const h3 = await query(
    `INSERT INTO habits
       (user_id, category_id, title, description, frequency_type, color, icon, start_date)
     VALUES ($1,$2,'Read 20 Pages','Build a daily reading habit','daily','#8b5cf6','📚',$3)
     RETURNING *`,
    [user.id, catMind?.id || null, daysAogo(30)],
  );
  habits.push(h3.rows[0]);

  // Habit 4 — Weekly review (weekly, Sunday = 0)
  const h4 = await query(
    `INSERT INTO habits
       (user_id, category_id, title, description, frequency_type, frequency_days, color, icon, start_date)
     VALUES ($1,$2,'Weekly Review','Review goals and plan next week','weekly','{0}','#f59e0b','📋',$3)
     RETURNING *`,
    [user.id, catProd?.id || null, daysAogo(30)],
  );
  habits.push(h4.rows[0]);

  // Habit 5 — Custom: Mon/Wed/Fri workout (custom)
  const h5 = await query(
    `INSERT INTO habits
       (user_id, category_id, title, description, frequency_type, frequency_days, color, icon, start_date)
     VALUES ($1,$2,'Strength Training','Barbell compound lifts','custom','{1,3,5}','#ef4444','🏋️',$3)
     RETURNING *`,
    [user.id, catHealth?.id || null, daysAogo(30)],
  );
  habits.push(h5.rows[0]);

  console.log(`[seed] Habits: ${habits.map((h) => h.title).join(', ')}`);

  // ── 4. Auto-create streak rows ────────────────────────────────────────────────
  for (const h of habits) {
    await query(
      `INSERT INTO habit_streaks (habit_id, user_id)
       VALUES ($1, $2) ON CONFLICT (habit_id) DO NOTHING`,
      [h.id, user.id],
    );
  }

  // ── 5. Check-ins (30-day history) ────────────────────────────────────────────
  // Habit 1 (meditation): completed every day except day 10 and 20 ago (skipped)
  for (let d = 30; d >= 0; d--) {
    if (d === 10 || d === 20) continue; // intentional gaps to test streak calc
    await query(
      `INSERT INTO habit_checkins (habit_id, user_id, checked_date, status)
       VALUES ($1, $2, $3, 'completed') ON CONFLICT DO NOTHING`,
      [habits[0].id, user.id, daysAogo(d)],
    );
  }

  // Habit 2 (workout): completed most days, a few failures
  for (let d = 30; d >= 0; d--) {
    const status = (d === 5 || d === 15 || d === 25) ? 'failed' : 'completed';
    if (d > 7 && Math.random() < 0.1) continue; // occasional missed older days
    await query(
      `INSERT INTO habit_checkins (habit_id, user_id, checked_date, status)
       VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
      [habits[1].id, user.id, daysAogo(d), status],
    );
  }

  // Habit 3 (reading): solid streak last 14 days
  for (let d = 14; d >= 0; d--) {
    await query(
      `INSERT INTO habit_checkins (habit_id, user_id, checked_date, status)
       VALUES ($1, $2, $3, 'completed') ON CONFLICT DO NOTHING`,
      [habits[2].id, user.id, daysAogo(d)],
    );
  }

  // Habit 4 (weekly review): completed last 4 Sundays
  const today = new Date();
  for (let w = 0; w < 4; w++) {
    const sunday = new Date(today);
    // Find nearest past Sunday
    sunday.setDate(today.getDate() - today.getDay() - (w * 7));
    await query(
      `INSERT INTO habit_checkins (habit_id, user_id, checked_date, status)
       VALUES ($1, $2, $3, 'completed') ON CONFLICT DO NOTHING`,
      [habits[3].id, user.id, sunday.toISOString().split('T')[0]],
    );
  }

  // Habit 5 (strength training Mon/Wed/Fri): last 4 weeks
  for (let d = 28; d >= 0; d--) {
    const date = new Date();
    date.setDate(date.getDate() - d);
    const dow = date.getDay();
    if ([1, 3, 5].includes(dow)) {
      await query(
        `INSERT INTO habit_checkins (habit_id, user_id, checked_date, status)
         VALUES ($1, $2, $3, 'completed') ON CONFLICT DO NOTHING`,
        [habits[4].id, user.id, date.toISOString().split('T')[0]],
      );
    }
  }

  console.log('[seed] Check-ins inserted');

  // ── 6. Recalculate streaks ────────────────────────────────────────────────────
  const { recalculateStreak } = require('../modules/streaks/streaks.service');
  for (const h of habits) {
    const streak = await recalculateStreak(h.id);
    console.log(`[seed] Streak for "${h.title}": current=${streak.current_streak}, longest=${streak.longest_streak}`);
  }

  // ── 7. Add a reminder ────────────────────────────────────────────────────────
  await query(
    `INSERT INTO reminders (habit_id, user_id, remind_time, days_of_week, message)
     VALUES ($1, $2, '07:30', '{1,2,3,4,5}', '🧘 Time for your morning meditation!')
     ON CONFLICT DO NOTHING`,
    [habits[0].id, user.id],
  );

  console.log('[seed] Done!');
  console.log('[seed] Login credentials: demo@habittracker.com / Password1');

  await pool.end();
}

seed().catch((err) => {
  console.error('[seed] Error:', err);
  process.exit(1);
});
