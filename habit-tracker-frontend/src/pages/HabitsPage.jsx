import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import Header from '../components/layout/Header';
import HabitList from '../components/habits/HabitList';
import { HabitForm } from '../components/habits/HabitForm';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import { useHabits, useCreateHabit, useUpdateHabit } from '../hooks/useHabits';
import { useQuery } from '@tanstack/react-query';
import { getCategories } from '../api/categories.api';

const FREQ_FILTERS = ['all', 'daily', 'weekly', 'custom'];

export function HabitsPage() {
  const [editHabit, setEditHabit] = useState(null);
  const [newOpen, setNewOpen] = useState(false);
  const [freqFilter, setFreqFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('');
  const [search, setSearch] = useState('');

  const filters = {
    ...(freqFilter !== 'all' && { frequency_type: freqFilter }),
    ...(catFilter && { category_id: catFilter }),
  };

  const { data: habits = [], isLoading } = useHabits(filters);
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const createMutation = useCreateHabit();
  const updateMutation = useUpdateHabit();

  const filtered = habits.filter(h =>
    !search || h.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async (data) => {
    const cleaned = {
      ...data,
      description: data.description || undefined,
      category_id: data.category_id || undefined,
      end_date: data.end_date || undefined,
      frequency_days: data.frequency_type === 'daily' ? undefined : data.frequency_days,
    };
    await createMutation.mutateAsync(cleaned);
    setNewOpen(false);
  };

  const handleUpdate = async (data) => {
    const cleaned = {
      ...data,
      description: data.description || undefined,
      category_id: data.category_id || undefined,
      end_date: data.end_date || undefined,
      frequency_days: data.frequency_type === 'daily' ? undefined : data.frequency_days,
    };
    await updateMutation.mutateAsync({ id: editHabit.id, data: cleaned });
    setEditHabit(null);
  };

  return (
    <div>
      <Header title="My Habits" />

      <div className="px-6 py-6 max-w-3xl">
        {/* Top bar */}
        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-hint" />
            <input
              className="input-base pl-9 text-sm"
              placeholder="Search habits..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => setNewOpen(true)} size="md">
            <Plus size={16} /> New Habit
          </Button>
        </div>

        {/* Frequency filter pills */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {FREQ_FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFreqFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all capitalize
                ${freqFilter === f ? 'bg-moss text-white' : 'bg-white border border-eggshell-dark text-text-secondary hover:bg-eggshell'}`}
            >
              {f}
            </button>
          ))}
          {/* Category filter */}
          {categories.length > 0 && (
            <select
              className="text-sm border border-eggshell-dark rounded-full px-3 py-1 bg-white text-text-secondary focus:outline-none"
              value={catFilter}
              onChange={e => setCatFilter(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>

        {/* List */}
        <HabitList
          habits={filtered}
          isLoading={isLoading}
          mode="list"
          onEdit={setEditHabit}
          emptyTitle="No habits yet"
          emptyDescription="Create your first habit and start building a streak."
        />
      </div>

      {/* Create modal */}
      <Modal isOpen={newOpen} onClose={() => setNewOpen(false)} title="New Habit" size="md">
        <HabitForm onSubmit={handleCreate} onCancel={() => setNewOpen(false)} isLoading={createMutation.isPending} />
      </Modal>

      {/* Edit modal */}
      <Modal isOpen={!!editHabit} onClose={() => setEditHabit(null)} title="Edit Habit" size="md">
        {editHabit && (
          <HabitForm
            defaultValues={editHabit}
            onSubmit={handleUpdate}
            onCancel={() => setEditHabit(null)}
            isLoading={updateMutation.isPending}
          />
        )}
      </Modal>
    </div>
  );
}

export default HabitsPage;
