// INTEGRATION: Fixed ReminderForm to send {habitId} (camelCase) instead of {habit_id}
// to match the backend's exact Joi validation for POST /api/reminders.
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';
import Badge from '../components/ui/Badge';
import { getReminders, createReminder, updateReminder, deleteReminder, toggleReminder } from '../api/reminders.api';
import { getHabits } from '../api/habits.api';
import toast from 'react-hot-toast';
import { Bell } from 'lucide-react';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function ReminderForm({ defaultValues, onSubmit, onCancel, isLoading, habits }) {
  const [habitId,  setHabitId]  = useState(defaultValues?.habit_id || '');
  const [time,     setTime]     = useState(defaultValues?.remind_time?.slice(0,5) || '08:00');
  const [days,     setDays]     = useState(defaultValues?.days_of_week || [1,2,3,4,5]);
  const [message,  setMessage]  = useState(defaultValues?.message || '');

  const toggleDay = (d) => setDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!habitId) return toast.error('Select a habit');
    onSubmit({ habitId, remind_time: time, days_of_week: days, message: message || undefined });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text-primary">Habit *</label>
        <select className="input-base" value={habitId} onChange={e => setHabitId(e.target.value)}>
          <option value="">Select a habit…</option>
          {habits.map(h => <option key={h.id} value={h.id}>{h.title}</option>)}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text-primary">Time</label>
        <input type="time" className="input-base w-36" value={time} onChange={e => setTime(e.target.value)} />
      </div>

      <div>
        <label className="text-sm font-medium text-text-primary block mb-2">Days of Week</label>
        <div className="flex gap-2 flex-wrap">
          {DAYS.map((day, i) => (
            <button key={day} type="button" onClick={() => toggleDay(i)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                ${days.includes(i) ? 'bg-moss text-white' : 'bg-eggshell text-text-secondary hover:bg-eggshell-dark'}`}>
              {day}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text-primary">Message (optional)</label>
        <input className="input-base" placeholder="Time to build that streak!" value={message} onChange={e => setMessage(e.target.value)} />
      </div>

      <div className="flex gap-3 pt-1">
        <Button type="submit" className="flex-1" loading={isLoading}>Save Reminder</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

export function RemindersPage() {
  const [newOpen,   setNewOpen]   = useState(false);
  const [editRem,   setEditRem]   = useState(null);
  const qc = useQueryClient();

  const { data: reminders = [], isLoading } = useQuery({ queryKey: ['reminders'], queryFn: getReminders });
  const { data: habits = [] } = useQuery({ queryKey: ['habits'], queryFn: () => getHabits() });

  const createMut = useMutation({
    mutationFn: createReminder,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminders'] }); setNewOpen(false); toast.success('Reminder created!'); },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateReminder(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminders'] }); setEditRem(null); toast.success('Reminder updated!'); },
  });
  const deleteMut = useMutation({
    mutationFn: deleteReminder,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminders'] }); toast.success('Reminder deleted'); },
  });
  const toggleMut = useMutation({
    mutationFn: toggleReminder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });

  return (
    <div>
      <Header title="Reminders" />

      <div className="px-6 py-6 max-w-2xl">
        <div className="flex justify-end mb-5">
          <Button onClick={() => setNewOpen(true)}><Plus size={16} /> Add Reminder</Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[1,2].map(i => <SkeletonCard key={i} />)}</div>
        ) : reminders.length === 0 ? (
          <EmptyState
            title="No reminders set"
            description="Schedule daily nudges to keep your streaks alive."
            icon={<Bell size={28} />}
            action={<Button onClick={() => setNewOpen(true)}><Plus size={16} /> Add Reminder</Button>}
          />
        ) : (
          <div className="space-y-3">
            {reminders.map(rem => (
              <div key={rem.id} className={`card p-5 flex items-center gap-4 transition-opacity ${rem.is_active ? '' : 'opacity-60'}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary">{rem.habit_title || '—'}</p>
                  <p className="font-mono text-2xl font-semibold text-moss mt-0.5">{rem.remind_time?.slice(0,5)}</p>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {(rem.days_of_week || []).map(d => (
                      <Badge key={d} variant="outline" className="text-[10px]">{DAYS[d]}</Badge>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => toggleMut.mutate(rem.id)} className={`transition-colors ${rem.is_active ? 'text-moss' : 'text-text-hint'}`} aria-label="Toggle reminder">
                    {rem.is_active ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                  </button>
                  <button onClick={() => setEditRem(rem)} className="p-1.5 text-text-hint hover:text-moss hover:bg-eggshell rounded-lg transition-colors">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => { if(window.confirm('Delete this reminder?')) deleteMut.mutate(rem.id); }}
                    className="p-1.5 text-text-hint hover:text-danger hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={newOpen} onClose={() => setNewOpen(false)} title="New Reminder" size="sm">
        <ReminderForm habits={habits} onSubmit={d => createMut.mutate(d)} onCancel={() => setNewOpen(false)} isLoading={createMut.isPending} />
      </Modal>
      <Modal isOpen={!!editRem} onClose={() => setEditRem(null)} title="Edit Reminder" size="sm">
        {editRem && (
          <ReminderForm habits={habits} defaultValues={editRem}
            onSubmit={d => updateMut.mutate({ id: editRem.id, data: d })}
            onCancel={() => setEditRem(null)} isLoading={updateMut.isPending} />
        )}
      </Modal>
    </div>
  );
}

export default RemindersPage;
