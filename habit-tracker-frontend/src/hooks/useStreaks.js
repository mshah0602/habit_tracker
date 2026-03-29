// INTEGRATION: Fixed queryKey for useHabitStreak from ['streaks', habitId] → ['streak', habitId]
// (singular) to match the spec and so socket invalidations target the correct queries.
import { useQuery } from '@tanstack/react-query';
import { getAllStreaks, getHabitStreak } from '../api/streaks.api';

export function useAllStreaks() {
  return useQuery({
    queryKey: ['streaks'],
    queryFn: getAllStreaks,
    staleTime: 60 * 1000,
  });
}

export function useHabitStreak(habitId) {
  return useQuery({
    queryKey: ['streak', habitId],
    queryFn: () => getHabitStreak(habitId),
    enabled: !!habitId,
    staleTime: 30 * 1000,
  });
}
