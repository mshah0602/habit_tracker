export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
export const SOCKET_URL   = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

export const FREQUENCY_LABELS = {
  daily:  'Every day',
  weekly: 'Weekly',
  custom: 'Custom',
};

export const STATUS_COLORS = {
  completed: 'bg-moss',
  skipped:   'bg-mustard',
  failed:    'bg-danger',
  missed:    'bg-danger-pale border border-red-200',
  not_due:   'bg-eggshell-dark',
  future:    'bg-eggshell',
};

export const MILESTONES = [7, 14, 30, 60, 100];

export const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Vancouver',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Pacific/Auckland',
];

export const HABIT_COLORS = [
  '#576238', // moss
  '#3d4528', // moss-dark
  '#6e7a46', // moss-light
  '#FFD95D', // mustard
  '#e6c245', // mustard-dark
  '#c0392b', // danger/coral
  '#2980b9', // sky blue
  '#8e44ad', // purple
];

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
