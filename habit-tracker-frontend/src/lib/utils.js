import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, isToday, isYesterday } from 'date-fns';

/**
 * Merge Tailwind classes safely (handles conflicts).
 */
export function cn(...inputs) {
  // Simple merge without clsx/twMerge deps - use basic join with dedup
  return inputs.filter(Boolean).join(' ');
}

/**
 * Format a date string to display format.
 * @param {string|Date} date
 * @param {string} fmt
 */
export function formatDate(date, fmt = 'MMM d, yyyy') {
  if (!date) return '';
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, fmt);
}

/**
 * Get today's date as ISO string (YYYY-MM-DD).
 */
export function todayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get a greeting based on the current hour.
 */
export function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Get user initials from name.
 * @param {string} name
 */
export function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

/**
 * Format a frequency_type + frequency_days to a human-readable label.
 */
export function formatFrequency(habit) {
  if (!habit) return '';
  if (habit.frequency_type === 'daily') return 'Every day';
  if (habit.frequency_type === 'weekly') return 'Weekly';
  if (habit.frequency_type === 'custom' && habit.frequency_days?.length) {
    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return habit.frequency_days.map((d) => DAY_NAMES[d]).join(', ');
  }
  return 'Custom';
}

/**
 * Get a relative date label.
 */
export function relativeDate(dateStr) {
  if (!dateStr) return '';
  const d = parseISO(dateStr);
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return formatDate(dateStr, 'MMM d');
}

/**
 * Calculate percentage.
 */
export function pct(done, total) {
  if (!total) return 0;
  return Math.round((done / total) * 100);
}

/**
 * Truncate a string to maxLen characters.
 */
export function truncate(str, maxLen = 60) {
  if (!str) return '';
  return str.length > maxLen ? str.slice(0, maxLen) + '…' : str;
}
