import { motion } from 'framer-motion';
import { ChevronRight, MoreVertical, Pause, Play, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CheckInButton from './CheckInButton';
import StreakBadge from './StreakBadge';
import Badge from '../ui/Badge';
import { formatFrequency } from '../../lib/utils';
import { useTogglePause, useDeleteHabit } from '../../hooks/useHabits';

export function HabitCard({
  habit,
  mode = 'today',   // 'today' shows check-in button; 'list' shows arrow
  onEdit,
}) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const togglePauseMutation = useTogglePause();
  const deleteMutation = useDeleteHabit();

  const isCompleted = habit.is_completed_today || habit.today_checkin?.status === 'completed';
  const streak = habit.current_streak || 0;

  const handleDelete = () => {
    if (window.confirm(`Delete "${habit.title}"? This cannot be undone.`)) {
      deleteMutation.mutate(habit.id);
    }
    setMenuOpen(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`
        card p-4 flex items-center gap-4 transition-colors duration-300
        ${isCompleted ? 'bg-mustard-pale border-mustard/30' : 'bg-white'}
      `}
    >
      {/* Check-in button (today view) */}
      {mode === 'today' && (
        <CheckInButton
          habitId={habit.id}
          habitName={habit.title}
          currentStatus={habit.today_checkin?.status}
          checkinId={habit.today_checkin?.id}
        />
      )}

      {/* Color dot (list view) */}
      {mode === 'list' && (
        <div
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: habit.color || '#576238' }}
        />
      )}

      {/* Main info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-lg" aria-hidden>{habit.icon}</span>
          <h3 className={`font-medium text-sm truncate ${isCompleted ? 'line-through text-text-hint' : 'text-text-primary'}`}>
            {habit.title}
          </h3>
          {habit.is_paused && <Badge variant="outline">Paused</Badge>}
        </div>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {habit.category_name && (
            <Badge style={{ backgroundColor: habit.category_color + '20', color: habit.category_color }}>
              {habit.category_name}
            </Badge>
          )}
          <span className="text-xs text-text-hint">{formatFrequency(habit)}</span>
        </div>
      </div>

      {/* Streak badge */}
      <StreakBadge count={streak} size="sm" />

      {/* Navigation / Menu */}
      {mode === 'list' ? (
        <div className="flex items-center gap-1">
          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
              className="p-1.5 rounded-lg text-text-hint hover:bg-eggshell hover:text-text-primary transition-colors"
              aria-label="Habit options"
            >
              <MoreVertical size={16} />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-8 z-30 bg-white rounded-xl shadow-card-hover border border-eggshell-dark min-w-[140px] overflow-hidden">
                  {onEdit && (
                    <button onClick={() => { onEdit(habit); setMenuOpen(false); }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-text-primary hover:bg-eggshell transition-colors">
                      <Pencil size={14} /> Edit
                    </button>
                  )}
                  <button
                    onClick={() => { togglePauseMutation.mutate(habit.id); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-text-primary hover:bg-eggshell transition-colors"
                  >
                    {habit.is_paused ? <><Play size={14} /> Resume</> : <><Pause size={14} /> Pause</>}
                  </button>
                  <button onClick={handleDelete}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-danger hover:bg-red-50 transition-colors">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => navigate(`/habits/${habit.id}`)}
            className="p-1.5 rounded-lg text-text-hint hover:bg-eggshell hover:text-moss transition-colors"
            aria-label="View habit details"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      ) : null}
    </motion.div>
  );
}

export default HabitCard;
