-- ============================================================
-- Smart Habit Tracker — Notifications Migration
-- Version: 002
-- PostgreSQL 15+
-- ============================================================

-- ─── USER NOTIFICATION PREFERENCES ──────────────────────────────────────────
-- Add optional notification preference columns to users table

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS notif_reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS notif_streak_emails    BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS notif_weekly_summary   BOOLEAN NOT NULL DEFAULT TRUE;

COMMENT ON COLUMN users.notif_reminder_enabled IS 'Send daily habit reminder emails';
COMMENT ON COLUMN users.notif_streak_emails    IS 'Send streak milestone achievement emails';
COMMENT ON COLUMN users.notif_weekly_summary   IS 'Send weekly habit summary emails';

-- ─── NOTIFICATION LOG ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS notification_log (
  id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  habit_id  UUID        REFERENCES habits(id) ON DELETE SET NULL,
  type      VARCHAR(50) NOT NULL
            CHECK (type IN ('reminder', 'streak_milestone', 'weekly_summary', 'welcome')),
  status    VARCHAR(20) NOT NULL DEFAULT 'sent'
            CHECK (status IN ('sent', 'failed')),
  metadata  JSONB,
  sent_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  notification_log          IS 'Record of every outbound notification attempt';
COMMENT ON COLUMN notification_log.type     IS 'reminder | streak_milestone | weekly_summary | welcome';
COMMENT ON COLUMN notification_log.status   IS 'sent | failed';
COMMENT ON COLUMN notification_log.metadata IS 'Snapshot of template data used for this send';

-- ─── INDEXES ─────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_notif_log_user_type_sent
  ON notification_log(user_id, type, sent_at);

CREATE INDEX IF NOT EXISTS idx_notif_log_sent_at
  ON notification_log(sent_at);
