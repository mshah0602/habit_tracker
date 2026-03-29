/**
 * All Socket.io event name constants.
 * Import this in both socket.js and any service that emits events.
 * Using frozen object prevents accidental mutation and typos.
 *
 * Direction key:
 *   S→C = Server emits, Client listens
 *   C→S = Client emits, Server listens
 */
const EVENTS = Object.freeze({
  // ── Server → Client ──────────────────────────────────────────────────────────
  /** A check-in was created/updated/deleted for a habit */
  CHECKIN_UPDATED:   'checkin:updated',

  /** Streak recalculated after a check-in write */
  STREAK_UPDATED:    'streak:updated',

  /** Streak crossed a milestone threshold (7/14/30/60/100) */
  STREAK_MILESTONE:  'streak:milestone',

  /** A new habit was created */
  HABIT_CREATED:     'habit:created',

  /** An existing habit was updated or paused/unpaused */
  HABIT_UPDATED:     'habit:updated',

  /** A habit was soft-deleted (is_active = false) */
  HABIT_DELETED:     'habit:deleted',

  /** Cron scheduler fired a reminder for the user's incomplete habits */
  REMINDER_FIRED:    'reminder:fired',

  /** Generic new notification (welcome email sent, etc.) */
  NOTIFICATION_NEW:  'notification:new',

  // ── Client → Server ──────────────────────────────────────────────────────────
  /** Client requests a check-in directly over the socket (skips HTTP) */
  HABIT_CHECKIN:     'habit:checkin',

  /** Client subscribes to a specific habit room for habit-level events */
  SUBSCRIBE_HABIT:   'subscribe:habit',

  /** Client unsubscribes from a specific habit room */
  UNSUBSCRIBE_HABIT: 'unsubscribe:habit',
});

module.exports = { EVENTS };
