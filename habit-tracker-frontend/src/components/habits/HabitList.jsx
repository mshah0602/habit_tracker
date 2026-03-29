import { HabitCard } from './HabitCard';
import { SkeletonCard } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { ListChecks } from 'lucide-react';

export function HabitList({ habits, isLoading, mode = 'today', onEdit, emptyTitle, emptyDescription }) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  if (!habits?.length) {
    return (
      <EmptyState
        title={emptyTitle || 'No habits yet'}
        description={emptyDescription || 'Create your first habit to get started.'}
        icon={<ListChecks size={28} />}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {habits.map(habit => (
        <HabitCard
          key={habit.id}
          habit={habit}
          mode={mode}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
}

export default HabitList;
