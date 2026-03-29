/**
 * useSocket.js — React hook for connecting to the HabitFlow Socket.io server.
 *
 * USAGE:
 *   import useSocket from './useSocket';
 *
 *   function App() {
 *     const { isConnected, lastEvent, socket } = useSocket((event, data) => {
 *       if (event === EVENTS.STREAK_UPDATED) updateLocalStreak(data);
 *       if (event === EVENTS.REMINDER_FIRED) showToast(data.message);
 *     });
 *     return <div>Connected: {String(isConnected)}</div>;
 *   }
 *
 * The hook:
 *   - Connects on mount with JWT from localStorage
 *   - Auto-reconnects on token refresh
 *   - Disconnects cleanly on unmount or logout
 *   - Dispatches all EVENTS to the provided callback
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// ── Event name constants (mirror of src/realtime/events.js) ──────────────────
export const EVENTS = Object.freeze({
  CHECKIN_UPDATED:  'checkin:updated',
  STREAK_UPDATED:   'streak:updated',
  STREAK_MILESTONE: 'streak:milestone',
  HABIT_CREATED:    'habit:created',
  HABIT_UPDATED:    'habit:updated',
  HABIT_DELETED:    'habit:deleted',
  REMINDER_FIRED:   'reminder:fired',
  NOTIFICATION_NEW: 'notification:new',
  HABIT_CHECKIN:    'habit:checkin',
  SUBSCRIBE_HABIT:  'subscribe:habit',
  UNSUBSCRIBE_HABIT:'unsubscribe:habit',
});

const ALL_SERVER_EVENTS = [
  EVENTS.CHECKIN_UPDATED,
  EVENTS.STREAK_UPDATED,
  EVENTS.STREAK_MILESTONE,
  EVENTS.HABIT_CREATED,
  EVENTS.HABIT_UPDATED,
  EVENTS.HABIT_DELETED,
  EVENTS.REMINDER_FIRED,
  EVENTS.NOTIFICATION_NEW,
];

/**
 * @param {function(eventName: string, data: object): void} onEvent
 *   Callback fired for every incoming server→client event.
 * @returns {{ socket: Socket|null, isConnected: boolean, lastEvent: {name,data}|null }}
 */
const useSocket = (onEvent) => {
  const socketRef       = useRef(null);
  const onEventRef      = useRef(onEvent);
  const [isConnected, setIsConnected]   = useState(false);
  const [lastEvent,   setLastEvent]     = useState(null);

  // Keep onEvent ref up-to-date without re-connecting on every render
  useEffect(() => { onEventRef.current = onEvent; }, [onEvent]);

  // ── Build socket ────────────────────────────────────────────────────────────
  const createSocket = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const socket = io(SOCKET_URL, {
      auth: { token: `Bearer ${token}` },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay:    1000,
      reconnectionDelayMax: 10000,
    });

    // ── Lifecycle ─────────────────────────────────────────────────────────────
    socket.on('connect', () => {
      console.log('[socket] Connected:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', (reason) => {
      console.log('[socket] Disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.warn('[socket] Connection error:', err.message);
      setIsConnected(false);
    });

    // ── Server error events ───────────────────────────────────────────────────
    socket.on('error', (err) => {
      console.error('[socket] Server emitted error:', err);
    });

    // ── Subscribe to all server→client events ─────────────────────────────────
    ALL_SERVER_EVENTS.forEach((eventName) => {
      socket.on(eventName, (data) => {
        const entry = { name: eventName, data };
        setLastEvent(entry);
        if (typeof onEventRef.current === 'function') {
          onEventRef.current(eventName, data);
        }
      });
    });

    return socket;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Connect on mount, reconnect when token changes ──────────────────────────
  useEffect(() => {
    let socket = createSocket();
    if (!socket) return;

    socketRef.current = socket;

    // Listen for token refresh events (e.g. dispatched by your auth store)
    const handleTokenRefresh = () => {
      console.log('[socket] Token refreshed — reconnecting...');
      socket.disconnect();
      socket = createSocket();
      if (socket) socketRef.current = socket;
    };
    window.addEventListener('socket:reconnect', handleTokenRefresh);

    return () => {
      window.removeEventListener('socket:reconnect', handleTokenRefresh);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [createSocket]);

  // ── Helper: subscribe to a specific habit room ──────────────────────────────
  const subscribeToHabit = useCallback((habitId) => {
    socketRef.current?.emit(EVENTS.SUBSCRIBE_HABIT, { habitId });
  }, []);

  const unsubscribeFromHabit = useCallback((habitId) => {
    socketRef.current?.emit(EVENTS.UNSUBSCRIBE_HABIT, { habitId });
  }, []);

  // ── Helper: submit a check-in via socket (no HTTP request needed) ───────────
  const socketCheckin = useCallback(({ habitId, date, status = 'completed', note } = {}) => {
    socketRef.current?.emit(EVENTS.HABIT_CHECKIN, { habitId, date, status, note });
  }, []);

  // ── Logout helper ───────────────────────────────────────────────────────────
  const disconnect = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setIsConnected(false);
  }, []);

  return {
    socket:              socketRef.current,
    isConnected,
    lastEvent,
    subscribeToHabit,
    unsubscribeFromHabit,
    socketCheckin,
    disconnect,
  };
};

export default useSocket;
