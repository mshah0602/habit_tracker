// INTEGRATION: Fixed checkin history data access — getCheckinHistory returns r.data (the
// full {success, data, meta} wrapper), so the array is at checkinData?.data not .checkins.
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Pencil, Trash2, Pause, Play } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import Header from '../components/layout/Header';
import { HeatmapCalendar } from '../components/calendar/HeatmapCalendar';
import StreakBadge from '../components/habits/StreakBadge';
import { HabitForm } from '../components/habits/HabitForm';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { useHabit, useUpdateHabit, useDeleteHabit, useTogglePause } from '../hooks/useHabits';
import { useHabitStreak } from '../hooks/useStreaks';
import { getCheckinHistory } from '../api/checkins.api';
import { formatDate, relativeDate, pct } from '../lib/utils';

const STATUS_BADGE = {
  completed: 'completed',
  skipped:   'skipped',
  failed:    'failed',
  missed:    'failed',
};

function StatCard({ label, value, sub }) {
  return (
    <div className="card p-4 text-center">
      <div className="font-mono text-2xl font-bold text-moss">{value}</div>
      <div className="text-xs text-text-hint mt-1">{label}</div>
      {sub && <div className="text-xs text-text-secondary mt-0.5">{sub}</div>}
    </div>
  );
}

export function HabitDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: habit, isLoading } = useHabit(id);
  const { data: streak } = useHabitStreak(id);
  const { data: checkinData } = useQuery({
    queryKey: ['checkins', id],
    queryFn: () => getCheckinHistory(id, { limit: 10 }),
    enabled: !!id,
  });

  const updateMutation = useUpdateHabit();
  const deleteMutation = useDeleteHabit();
  const pauseMutation  = useTogglePause();

  const recentCheckins = checkinData || [];

  const handleUpdate = async (data) => {
    await updateMutation.mutateAsync({ id, data });
    setEditOpen(false);
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(id);
    navigate('/habits');
  };

  if (isLoading) {
    return (
      <div>
        <Header title="Habit Detail" />
        <div className="px-6 py-6 max-w-2xl space-y-4">
          <Skeleton variant="title" className="w-1/2" />
          <div className="grid grid-cols-4 gap-3">
            {[1,2,3,4].map(i => <Skeleton key={i} variant="stat" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!habit) return null;

  const currentStreak = streak?.current_streak ?? habit.current_streak ?? 0;
  const longestStreak = streak?.longest_streak ?? habit.longest_streak ?? 0;

  return (
    <div>
      <Header title={habit.title} />

      <div className="px-6 py-6 max-w-2xl">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-text-hint text-sm hover:text-moss mb-5 transition-colors"
        >
          <ArrowLeft size={15} /> Back
        </button>

        {/* Hero */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6 mb-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ backgroundColor: habit.color + '20' }}
              >
                {habit.icon || '🌱'}
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold text-text-primary">{habit.title}</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {habit.category_name && (
                    <Badge style={{ backgroundColor: habit.category_color + '20', color: habit.category_color }}>
                      {habit.category_name}
                    </Badge>
                  )}
                  {habit.is_paused && <Badge variant="outline">Paused</Badge>}
                </div>
              </div>
            </div>
            <StreakBadge count={currentStreak} size="lg" />
          </div>

          {habit.description && (
            <p className="text-text-secondary text-sm mt-4">{habit.description}</p>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 mt-5 flex-wrap">
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil size={14} /> Edit
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => pauseMutation.mutate(id)}
              loading={pauseMutation.isPending}
            >
              {habit.is_paused ? <><Play size={14} /> Resume</> : <><Pause size={14} /> Pause</>}
            </Button>
            <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={14} /> Delete
            </Button>
          </div>
        </motion.div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatCard label="Current Streak" value={currentStreak} sub="days" />
          <StatCard label="Longest Streak" value={longestStreak} sub="days" />
          <StatCard label="30-Day Rate" value={`${pct(streak?.completed_30 ?? 0, 30)}%`} />
          <StatCard label="Total Check-ins" value={streak?.total_checkins ?? 0} />
        </div>

        {/* Heatmap */}
        <div className="card p-6 mb-6">
          <h3 className="font-display text-lg font-medium text-text-primary mb-4">Activity Calendar</h3>
          <HeatmapCalendar habitId={id} />
        </div>

        {/* Recent check-ins */}
        <div className="card p-6">
          <h3 className="font-display text-lg font-medium text-text-primary mb-4">Recent Activity</h3>
          {recentCheckins.length === 0 ? (
            <p className="text-text-hint text-sm italic">No check-ins yet.</p>
          ) : (
            <div className="space-y-2">
              {recentCheckins.map(ci => (
                <div key={ci.id} className="flex items-center gap-3 py-2.5 border-b border-eggshell-dark last:border-0">
                  <span className="text-sm text-text-secondary w-24 flex-shrink-0 font-mono">
                    {relativeDate(ci.checked_date)}
                  </span>
                  <Badge variant={STATUS_BADGE[ci.status] || 'default'} className="capitalize">{ci.status}</Badge>
                  {ci.note && <span className="text-xs text-text-hint truncate">{ci.note}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit modal */}
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Habit">
        <HabitForm defaultValues={habit} onSubmit={handleUpdate} onCancel={() => setEditOpen(false)} isLoading={updateMutation.isPending} />
      </Modal>

      {/* Delete confirm modal */}
      <Modal isOpen={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete Habit" size="sm">
        <p className="text-text-secondary mb-6">
          Are you sure you want to delete <strong>"{habit.title}"</strong>? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <Button variant="danger" className="flex-1" onClick={handleDelete} loading={deleteMutation.isPending}>
            Delete
          </Button>
          <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

export default HabitDetailPage;
