-- ============================================================
-- Smart Habit Tracker — Initial Database Schema
-- Version: 001
-- PostgreSQL 15+
-- ============================================================

-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─── USERS ───────────────────────────────────────────────────────────────────

COMMENT ON SCHEMA public IS 'Smart Habit Tracker schema';

CREATE TABLE IF NOT EXISTS users (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255)  UNIQUE NOT NULL,
  password_hash TEXT          NOT NULL,
  name          VARCHAR(100)  NOT NULL,
  timezone      VARCHAR(50)   NOT NULL DEFAULT 'UTC',
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE users IS 'Registered app users';
COMMENT ON COLUMN users.timezone IS 'IANA timezone string, e.g. America/New_York';

-- ─── CATEGORIES ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS categories (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       VARCHAR(100) NOT NULL,
  color      VARCHAR(7)  NOT NULL DEFAULT '#6366f1',
  icon       VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE categories IS 'User-defined habit categories';
COMMENT ON COLUMN categories.color IS 'Hex color string, e.g. #6366f1';

-- ─── HABITS ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS habits (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id     UUID          REFERENCES categories(id) ON DELETE SET NULL,
  title           VARCHAR(255)  NOT NULL,
  description     TEXT,
  frequency_type  VARCHAR(20)   NOT NULL CHECK (frequency_type IN ('daily', 'weekly', 'custom')),
  frequency_days  INTEGER[],    -- 0=Sun … 6=Sat; NULL means every day for 'daily'
  target_count    INTEGER       NOT NULL DEFAULT 1,
  color           VARCHAR(7)    DEFAULT '#6366f1',
  icon            VARCHAR(50),
  is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
  is_paused       BOOLEAN       NOT NULL DEFAULT FALSE,
  start_date      DATE          NOT NULL DEFAULT CURRENT_DATE,
  end_date        DATE,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_end_after_start CHECK (end_date IS NULL OR end_date >= start_date),
  CONSTRAINT chk_target_positive  CHECK (target_count >= 1)
);

COMMENT ON TABLE  habits                  IS 'Individual habits tracked by a user';
COMMENT ON COLUMN habits.frequency_type   IS 'daily = every day, weekly = once a week, custom = specific days';
COMMENT ON COLUMN habits.frequency_days   IS 'Array of weekday numbers (0=Sun, 6=Sat); used for custom/weekly';
COMMENT ON COLUMN habits.target_count     IS 'How many times per frequency period to complete the habit';

-- ─── HABIT CHECK-INS ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS habit_checkins (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id     UUID        NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  checked_date DATE        NOT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'completed'
                           CHECK (status IN ('completed', 'skipped', 'failed')),
  note         TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_habit_checkin_per_day UNIQUE (habit_id, checked_date)
);

COMMENT ON TABLE  habit_checkins              IS 'Daily check-in records for habits';
COMMENT ON COLUMN habit_checkins.checked_date IS 'The calendar date of this check-in';
COMMENT ON COLUMN habit_checkins.status       IS 'completed | skipped | failed';

-- ─── HABIT STREAKS ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS habit_streaks (
  id                 UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id           UUID    NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id            UUID    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  current_streak     INTEGER NOT NULL DEFAULT 0,
  longest_streak     INTEGER NOT NULL DEFAULT 0,
  last_checkin_date  DATE,
  streak_start_date  DATE,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_streak_per_habit UNIQUE (habit_id)
);

COMMENT ON TABLE  habit_streaks                 IS 'Cached streak counters per habit; rebuilt by recalculateStreak()';
COMMENT ON COLUMN habit_streaks.current_streak  IS 'Consecutive due-day completions ending today';
COMMENT ON COLUMN habit_streaks.longest_streak  IS 'All-time best streak for this habit';

-- ─── REMINDERS ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS reminders (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id     UUID        NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  remind_time  TIME        NOT NULL,
  days_of_week INTEGER[]   NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  message      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  reminders              IS 'Push / notification reminders for habits';
COMMENT ON COLUMN reminders.remind_time  IS 'Local time the reminder fires, e.g. 08:00:00';
COMMENT ON COLUMN reminders.days_of_week IS 'Weekday numbers on which the reminder fires (0=Sun, 6=Sat)';

-- ─── TRIGGERS: auto-update updated_at ────────────────────────────────────────

CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER trg_habits_updated_at
  BEFORE UPDATE ON habits
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER trg_habit_streaks_updated_at
  BEFORE UPDATE ON habit_streaks
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- ─── INDEXES ─────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_habits_user_id          ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_category_id      ON habits(category_id);
CREATE INDEX IF NOT EXISTS idx_checkins_habit_date     ON habit_checkins(habit_id, checked_date);
CREATE INDEX IF NOT EXISTS idx_checkins_user_date      ON habit_checkins(user_id, checked_date);
CREATE INDEX IF NOT EXISTS idx_streaks_habit_id        ON habit_streaks(habit_id);
CREATE INDEX IF NOT EXISTS idx_reminders_habit_id      ON reminders(habit_id);
CREATE INDEX IF NOT EXISTS idx_categories_user_id      ON categories(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_is_active        ON habits(user_id, is_active);
