import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { SOCKET_URL, EVENTS } from '../lib/constants';
import { useAuthStore } from '../store/authStore';
import { useSocketStore } from '../store/socketStore';

import MilestoneToast from '../components/notifications/MilestoneToast';
import ReminderToast from '../components/notifications/ReminderToast';

const SERVER_EVENTS = [
  EVENTS.CHECKIN_UPDATED, EVENTS.STREAK_UPDATED, EVENTS.STREAK_MILESTONE,
  EVENTS.HABIT_CREATED, EVENTS.HABIT_UPDATED, EVENTS.HABIT_DELETED,
  EVENTS.REMINDER_FIRED, EVENTS.NOTIFICATION_NEW,
];

let socketInstance = null;

export function useSocket() {
  const token = useAuthStore((s) => s.token);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { setConnected, setLastEvent, triggerReminder } = useSocketStore();
  const queryClient = useQueryClient();
  const socketRef = useRef(null);

  const handleEvent = useCallback((eventName, data) => {
    setLastEvent({ name: eventName, data });

    switch (eventName) {
      case EVENTS.CHECKIN_UPDATED:
        queryClient.invalidateQueries({ queryKey: ['today'] });
        if (data.habitId) queryClient.invalidateQueries({ queryKey: ['checkins', data.habitId] });
        break;

      case EVENTS.STREAK_UPDATED:
        if (data.habitId) {
          queryClient.invalidateQueries({ queryKey: ['streaks', data.habitId] });
          queryClient.invalidateQueries({ queryKey: ['today'] });
        }
        break;

      case EVENTS.STREAK_MILESTONE:
        toast.custom((t) => <MilestoneToast t={t} data={data} />, { duration: 6000 });
        break;

      case EVENTS.HABIT_CREATED:
      case EVENTS.HABIT_UPDATED:
      case EVENTS.HABIT_DELETED:
        queryClient.invalidateQueries({ queryKey: ['habits'] });
        queryClient.invalidateQueries({ queryKey: ['today'] });
        break;

      case EVENTS.REMINDER_FIRED:
        triggerReminder();
        toast.custom((t) => <ReminderToast t={t} habits={data.habits} />, { duration: 8000 });
        break;

      default:
        break;
    }
  }, [queryClient, setLastEvent, triggerReminder]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    const socket = io(SOCKET_URL, {
      auth: { token: `Bearer ${token}` },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;
    socketInstance = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    SERVER_EVENTS.forEach((ev) => {
      socket.on(ev, (data) => handleEvent(ev, data));
    });

    return () => {
      socket.disconnect();
      socketInstance = null;
      setConnected(false);
    };
  }, [isAuthenticated, token, handleEvent, setConnected]);

  const subscribeToHabit = useCallback((habitId) => {
    socketRef.current?.emit(EVENTS.SUBSCRIBE_HABIT, { habitId });
  }, []);

  const unsubscribeFromHabit = useCallback((habitId) => {
    socketRef.current?.emit(EVENTS.UNSUBSCRIBE_HABIT, { habitId });
  }, []);

  const socketCheckin = useCallback((payload) => {
    socketRef.current?.emit(EVENTS.HABIT_CHECKIN, payload);
  }, []);

  return { subscribeToHabit, unsubscribeFromHabit, socketCheckin };
}

export { socketInstance };
