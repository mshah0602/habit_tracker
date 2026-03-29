import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import Header from '../components/layout/Header';
import HabitList from '../components/habits/HabitList';
import { HabitForm } from '../components/habits/HabitForm';
import Modal from '../components/ui/Modal';
import { useToday } from '../hooks/useToday';
import { useCreateHabit } from '../hooks/useHabits';
import { useAuthStore } from '../store/authStore';
import { getGreeting, pct } from '../lib/utils';

function CompletionBar({ done, total }) {
  const percent = pct(done, total);
  return (
    <div className="card p-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-text-hint text-xs">Today's progress</p>
          <p className="font-mono text-2xl font-semibold text-moss">{done}<span className="text-text-hint text-base">/{total}</span></p>
        </div>
        <div className="font-mono text-3xl font-bold text-mustard">{percent}%</div>
      </div>
      <div className="h-2.5 bg-eggshell-dark rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
          className="h-full bg-moss rounded-full"
        />
      </div>
      {percent === 100 && (
        <p className="text-center text-sm text-moss font-medium mt-2">🎉 All done! What a day.</p>
      )}
    </div>
  );
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [newHabitOpen, setNewHabitOpen] = useState(false);
  const { data: habits = [], isLoading, error } = useToday();
  const createMutation = useCreateHabit();

  const today = format(new Date(), 'EEEE, MMMM d');
  const doneCount = habits.filter(h => h.is_completed_today).length;

  const handleCreate = async (data) => {
    await createMutation.mutateAsync(data);
    setNewHabitOpen(false);
  };

  return (
    <div>
      <Header title="Dashboard" />

      <div className="px-6 py-6 max-w-2xl">
        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="font-display text-3xl font-semibold text-text-primary">
            {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </h2>
          <p className="text-text-hint text-sm mt-1">{today}</p>
        </motion.div>

        {/* Progress bar */}
        {!isLoading && habits.length > 0 && (
          <CompletionBar done={doneCount} total={habits.length} />
        )}

        {/* Today's habits */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-medium text-text-primary">Today's Habits</h3>
          <button
            onClick={() => setNewHabitOpen(true)}
            className="flex items-center gap-1.5 text-sm text-moss font-medium hover:text-moss-dark transition-colors"
          >
            <Plus size={16} /> New habit
          </button>
        </div>

        <HabitList
          habits={habits}
          isLoading={isLoading}
          mode="today"
          emptyTitle="No habits scheduled today."
          emptyDescription="Rest well, or add a new habit to get started."
        />
      </div>

      {/* New habit modal */}
      <Modal isOpen={newHabitOpen} onClose={() => setNewHabitOpen(false)} title="New Habit">
        <HabitForm
          onSubmit={handleCreate}
          onCancel={() => setNewHabitOpen(false)}
          isLoading={createMutation.isPending}
        />
      </Modal>
    </div>
  );
}

export default DashboardPage;
