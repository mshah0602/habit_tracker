import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getCalendarData } from '../../api/checkins.api';
import { Skeleton } from '../ui/Skeleton';
import { format, parseISO } from 'date-fns';

const STATUS_STYLES = {
  completed: 'bg-moss',
  skipped:   'bg-mustard opacity-60',
  failed:    'bg-danger/30 border border-red-200',
  missed:    'bg-danger/15',
  not_due:   'bg-eggshell-dark',
  future:    'bg-eggshell',
};

const STATUS_LABELS = {
  completed: 'Completed',
  skipped:   'Skipped',
  failed:    'Failed',
  missed:    'Missed',
  not_due:   'Not scheduled',
  future:    'Upcoming',
};

const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function HeatmapCalendar({ habitId }) {
  const now = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-indexed

  const { data: days = [], isLoading } = useQuery({
    queryKey: ['calendar', habitId, year, month],
    queryFn: () => getCalendarData(habitId, year, month),
    enabled: !!habitId,
  });

  const navigate = (dir) => {
    let m = month + dir, y = year;
    if (m < 1)  { m = 12; y -= 1; }
    if (m > 12) { m = 1;  y += 1; }
    setMonth(m); setYear(y);
  };

  // Build grid: fill leading empty cells for the first day's weekday
  const firstDay = days[0] ? parseISO(days[0].date).getDay() : 0;
  const emptyCells = Array.from({ length: firstDay });

  const monthLabel = new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-eggshell transition-colors"
          aria-label="Previous month"
        >
          <ChevronLeft size={18} className="text-text-secondary" />
        </button>
        <h4 className="font-display font-medium text-text-primary">{monthLabel}</h4>
        <button
          onClick={() => navigate(1)}
          className="p-2 rounded-lg hover:bg-eggshell transition-colors"
          aria-label="Next month"
        >
          <ChevronRight size={18} className="text-text-secondary" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {DAY_HEADERS.map(d => (
          <div key={d} className="text-xs text-text-hint text-center font-medium">{d}</div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-1">
        {emptyCells.map((_, i) => <div key={`e-${i}`} />)}

        {isLoading
          ? Array.from({ length: 30 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-7 rounded-sm" />
            ))
          : days.map(({ date, status }) => {
              const d = parseISO(date);
              const dayNum = d.getDate();
              return (
                <div
                  key={date}
                  className={`
                    group relative h-7 w-7 rounded-sm transition-transform duration-150
                    hover:scale-[1.18] hover:shadow-md cursor-default
                    ${STATUS_STYLES[status] || 'bg-eggshell'}
                  `}
                  title={`${format(d, 'MMM d')} — ${STATUS_LABELS[status] || status}`}
                >
                  <span className="absolute inset-0 flex items-center justify-center text-[9px] font-mono text-white/0 group-hover:text-white/80 transition-colors">
                    {dayNum}
                  </span>
                </div>
              );
            })}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-4 flex-wrap">
        {Object.entries(STATUS_LABELS).map(([status, label]) => (
          <div key={status} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded-sm ${STATUS_STYLES[status]}`} />
            <span className="text-xs text-text-hint">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HeatmapCalendar;
