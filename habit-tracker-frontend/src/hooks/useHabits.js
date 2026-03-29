// INTEGRATION: Fixed 3 issues:
// 1. useHabit: queryKey changed from ['habits', id] → ['habit', id] (singular, per spec)
// 2. useHabits: queryKey changed from ['habits', filters] → ['habits'] (filters as-is, not in key)
// 3. useCreateHabit, useUpdateHabit, useDeleteHabit: now also invalidate ['today'] after mutations
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHabits, getHabit, createHabit, updateHabit, deleteHabit, togglePause } from '../api/habits.api';
import toast from 'react-hot-toast';

export function useHabits(filters) {
  return useQuery({
    queryKey: ['habits'],
    queryFn: () => getHabits(filters),
    staleTime: 5 * 60 * 1000,
  });
}

export function useHabit(id) {
  return useQuery({
    queryKey: ['habit', id],
    queryFn: () => getHabit(id),
    enabled: !!id,
  });
}

export function useCreateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createHabit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['habits'] });
      qc.invalidateQueries({ queryKey: ['today'] });
      toast.success('Habit created!');
    },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed to create habit'),
  });
}

export function useUpdateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateHabit(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['habits'] });
      qc.invalidateQueries({ queryKey: ['today'] });
      toast.success('Habit updated!');
    },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed to update habit'),
  });
}

export function useDeleteHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteHabit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['habits'] });
      qc.invalidateQueries({ queryKey: ['today'] });
      toast.success('Habit deleted');
    },
  });
}

export function useTogglePause() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: togglePause,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['habits'] });
      qc.invalidateQueries({ queryKey: ['today'] });
      toast.success(data.is_paused ? 'Habit paused' : 'Habit resumed');
    },
  });
}
