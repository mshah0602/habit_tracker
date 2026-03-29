const { Server }       = require('socket.io');
const jwt              = require('jsonwebtoken');
const db               = require('../config/db');
const { setIo }        = require('./rooms');
const { EVENTS }       = require('./events');
const { recalculateStreak } = require('../modules/streaks/streaks.service');
const { emitToUser }   = require('./rooms');

// ─── Initialise Socket.io ─────────────────────────────────────────────────────

/**
 * Attach a Socket.io server to the Node.js HTTP server and register all handlers.
 * Called ONCE from server.js after the HTTP server is created.
 *
 * @param {import('http').Server} httpServer
 * @returns {import('socket.io').Server}
 */
const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin:      process.env.FRONTEND_URL || 'http://localhost:5173',
      methods:     ['GET', 'POST'],
      credentials: true,
    },
    // Ping/pong settings — keeps connections alive behind proxies
    pingTimeout:  60000,
    pingInterval: 25000,
  });

  // Register the singleton so other modules can call emitToUser()
  setIo(io);

  // ── JWT Auth Middleware ───────────────────────────────────────────────────────
  io.use((socket, next) => {
    try {
      const raw = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
      if (!raw) {
        return next(new Error('MISSING_TOKEN'));
      }

      const token = raw.startsWith('Bearer ') ? raw.slice(7) : raw;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded; // { id, email, name, iat, exp }
      next();
    } catch (err) {
      const message = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
      next(new Error(message));
    }
  });

  // ── Connection Handler ────────────────────────────────────────────────────────
  io.on('connection', (socket) => {
    const userId = socket.user.id;

    console.log(`[socket] User connected: ${userId} (socketId=${socket.id})`);

    // Each user automatically joins their private room on connect
    socket.join(`user:${userId}`);

    // ── SUBSCRIBE_HABIT ─────────────────────────────────────────────────────────
    // Client can subscribe to a specific habit room for habit-level push events.
    socket.on(EVENTS.SUBSCRIBE_HABIT, async ({ habitId } = {}) => {
      if (!habitId) return socket.emit('error', { code: 'MISSING_HABIT_ID', message: 'habitId is required' });

      // Verify ownership before letting the client join the habit room
      try {
        const { rows } = await db.query(
          'SELECT id FROM habits WHERE id = $1 AND user_id = $2 AND is_active = TRUE',
          [habitId, userId],
        );
        if (!rows[0]) {
          return socket.emit('error', { code: 'HABIT_NOT_FOUND', message: 'Habit not found or access denied' });
        }
        socket.join(`habit:${habitId}`);
        console.log(`[socket] User ${userId} subscribed to habit:${habitId}`);
      } catch (err) {
        console.error('[socket] SUBSCRIBE_HABIT error:', err.message);
        socket.emit('error', { code: 'SERVER_ERROR', message: 'Failed to subscribe to habit' });
      }
    });

    // ── UNSUBSCRIBE_HABIT ───────────────────────────────────────────────────────
    socket.on(EVENTS.UNSUBSCRIBE_HABIT, ({ habitId } = {}) => {
      if (!habitId) return;
      socket.leave(`habit:${habitId}`);
      console.log(`[socket] User ${userId} unsubscribed from habit:${habitId}`);
    });

    // ── HABIT_CHECKIN (socket-based check-in — faster than REST round-trip) ──────
    // Payload: { habitId, date, status?, note? }
    socket.on(EVENTS.HABIT_CHECKIN, async (payload) => {
      const { habitId, date, status = 'completed', note } = payload || {};

      if (!habitId || !date) {
        return socket.emit('error', { code: 'VALIDATION_ERROR', message: 'habitId and date are required' });
      }

      // Validate date is not in the future
      const today = new Date().toISOString().split('T')[0];
      if (date > today) {
        return socket.emit('error', { code: 'FUTURE_DATE', message: 'checked_date cannot be in the future' });
      }

      const validStatuses = ['completed', 'skipped', 'failed'];
      if (!validStatuses.includes(status)) {
        return socket.emit('error', { code: 'INVALID_STATUS', message: `status must be one of: ${validStatuses.join(', ')}` });
      }

      try {
        // Verify habit ownership
        const { rows: habitRows } = await db.query(
          'SELECT * FROM habits WHERE id = $1 AND user_id = $2',
          [habitId, userId],
        );
        if (!habitRows[0]) {
          return socket.emit('error', { code: 'HABIT_NOT_FOUND', message: 'Habit not found' });
        }

        // Upsert the check-in
        const { rows } = await db.query(
          `INSERT INTO habit_checkins (habit_id, user_id, checked_date, status, note)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (habit_id, checked_date) DO UPDATE SET
             status = EXCLUDED.status,
             note   = EXCLUDED.note
           RETURNING *`,
          [habitId, userId, date, status, note || null],
        );

        const checkin = rows[0];

        // Recalculate streak (this also fires the milestone hook if needed)
        const streak = await recalculateStreak(habitId);

        // Emit CHECKIN_UPDATED to the user's private room
        emitToUser(userId, EVENTS.CHECKIN_UPDATED, {
          habitId,
          date:     checkin.checked_date,
          status:   checkin.status,
          note:     checkin.note,
          checkinId: checkin.id,
        });

        // Emit STREAK_UPDATED to the user's private room
        emitToUser(userId, EVENTS.STREAK_UPDATED, {
          habitId,
          currentStreak:   streak.current_streak,
          longestStreak:   streak.longest_streak,
          lastCheckinDate: streak.last_checkin_date,
        });

        // STREAK_MILESTONE is handled inside recalculateStreak → notification.service

        console.log(`[socket] HABIT_CHECKIN handled for user ${userId}, habit ${habitId}, date ${date}`);
      } catch (err) {
        console.error('[socket] HABIT_CHECKIN error:', err.message);
        socket.emit('error', { code: 'SERVER_ERROR', message: 'Failed to save check-in' });
      }
    });

    // ── Disconnect ──────────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(`[socket] User disconnected: ${userId} (reason=${reason})`);
      // No explicit cleanup needed — Socket.io auto-removes from all rooms
    });

    // ── Auth error forwarding (for client-side handling) ─────────────────────────
    socket.on('error', (err) => {
      console.error(`[socket] Socket error for user ${userId}:`, err.message);
    });
  });

  console.log('[socket] Socket.io server initialised ✓');
  return io;
};

module.exports = { initSocket };
