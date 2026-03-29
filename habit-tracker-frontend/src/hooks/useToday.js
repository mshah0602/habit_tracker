import { useQuery } from '@tanstack/react-query';
import { getTodayHabits } from '../api/habits.api';

export function useToday() {
  return useQuery({
    queryKey: ['today'],
    queryFn: getTodayHabits,
    staleTime: 30 * 1000, // 30 seconds — high freshness for dashboard
    refetchOnWindowFocus: true,
  });
}
