/**
 * rooms.js — Singleton io instance holder + emitToUser helper.
 *
 * WHY THIS EXISTS:
 *   Services (checkins, habits, scheduler, etc.) need to emit socket events
 *   but must NOT import socket.js directly — that would cause circular imports
 *   because socket.js imports services for the HABIT_CHECKIN handler.
 *
 *   Instead:
 *     - socket.js calls setIo(io) once at startup.
 *     - Any service calls emitToUser(userId, event, payload) without knowing about socket.js.
 *
 * ROOM NAMING CONVENTION:
 *   user:{userId}           — private room, every connected user is auto-joined
 *   habit:{habitId}         — habit-specific room, clients join via SUBSCRIBE_HABIT
 */

let _io = null;

/**
 * Store the Socket.io server instance (called once from socket.js at startup).
 * @param {import('socket.io').Server} io
 */
const setIo = (io) => {
  _io = io;
};

/**
 * Get the stored io instance (throws if called before setIo).
 * @returns {import('socket.io').Server}
 */
const getIo = () => {
  if (!_io) throw new Error('[rooms] Socket.io not yet initialized. Call setIo(io) first.');
  return _io;
};

/**
 * Emit a socket event to a specific user's private room.
 * Safe to call from any service file — silently no-ops if socket is not yet up.
 *
 * @param {string} userId     - UUID of the target user
 * @param {string} eventName  - Use a constant from EVENTS (events.js)
 * @param {object} payload    - Data to send to the client
 */
const emitToUser = (userId, eventName, payload) => {
  try {
    const io = getIo();
    io.to(`user:${userId}`).emit(eventName, payload);
  } catch (err) {
    // Socket not initialised (e.g. during unit tests or early startup) — skip silently
    console.warn(`[rooms] emitToUser skipped (${eventName} → ${userId}): ${err.message}`);
  }
};

/**
 * Emit a socket event to a specific habit's room.
 * Only clients that called SUBSCRIBE_HABIT will be in this room.
 *
 * @param {string} habitId
 * @param {string} eventName
 * @param {object} payload
 */
const emitToHabit = (habitId, eventName, payload) => {
  try {
    const io = getIo();
    io.to(`habit:${habitId}`).emit(eventName, payload);
  } catch (err) {
    console.warn(`[rooms] emitToHabit skipped (${eventName} → habit:${habitId}): ${err.message}`);
  }
};

module.exports = { setIo, getIo, emitToUser, emitToHabit };
