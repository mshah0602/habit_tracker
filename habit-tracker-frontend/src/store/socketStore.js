import { create } from 'zustand';

export const useSocketStore = create((set) => ({
  isConnected:   false,
  hasReminder:   false,   // drives notification bell dot
  lastEvent:     null,

  setConnected:   (v)     => set({ isConnected: v }),
  setLastEvent:   (e)     => set({ lastEvent: e }),
  markReminderSeen: ()    => set({ hasReminder: false }),
  triggerReminder: ()     => set({ hasReminder: true }),
}));
