import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { getCategories } from '../../api/categories.api';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { HABIT_COLORS } from '../../lib/constants';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const schema = z.object({
  title:          z.string().min(1, 'Title is required').max(255),
  description:    z.string().optional(),
  category_id:    z.string().optional(),
  color:          z.string().default('#576238'),
  frequency_type: z.enum(['daily', 'weekly', 'custom']),
  frequency_days: z.array(z.number()).optional(),
  target_count:   z.coerce.number().min(1).max(10).default(1),
  start_date:     z.string().optional(),
  end_date:       z.string().optional(),
}).refine(data => {
  if (['weekly', 'custom'].includes(data.frequency_type)) {
    return data.frequency_days && data.frequency_days.length > 0;
  }
  return true;
}, { message: 'Select at least one day', path: ['frequency_days'] });

export function HabitForm({ defaultValues, onSubmit, onCancel, isLoading }) {
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: getCategories });

  const {
    register, handleSubmit, control, watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title:          '',
      description:    '',
      color:          '#576238',
      frequency_type: 'daily',
      frequency_days: [],
      target_count:   1,
      start_date:     new Date().toISOString().split('T')[0],
      ...defaultValues,
    },
  });

  const freqType = watch('frequency_type');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      {/* Title */}
      <Input label="Habit Title *" placeholder="e.g. Morning Run" error={errors.title?.message} {...register('title')} />

      {/* Description */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text-primary">Description</label>
        <textarea
          className="input-base resize-none h-20"
          placeholder="Add a note about this habit..."
          {...register('description')}
        />
      </div>

      {/* Category */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text-primary">Category</label>
        <select className="input-base" {...register('category_id')}>
          <option value="">No category</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Color */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-text-primary">Color</label>
        <Controller
          name="color"
          control={control}
          render={({ field }) => (
            <div className="flex gap-2 flex-wrap">
              {HABIT_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => field.onChange(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110
                    ${field.value === c ? 'border-text-primary scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          )}
        />
      </div>

      {/* Frequency type */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-text-primary">Frequency</label>
        <Controller
          name="frequency_type"
          control={control}
          render={({ field }) => (
            <div className="flex rounded-lg border border-eggshell-deep overflow-hidden">
              {['daily', 'weekly', 'custom'].map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => field.onChange(opt)}
                  className={`flex-1 py-2 text-sm font-medium capitalize transition-colors
                    ${field.value === opt ? 'bg-moss text-white' : 'bg-white text-text-secondary hover:bg-eggshell'}`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        />
      </div>

      {/* Day selector */}
      {(freqType === 'weekly' || freqType === 'custom') && (
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-text-primary">Days of Week</label>
          <Controller
            name="frequency_days"
            control={control}
            render={({ field }) => (
              <div className="flex gap-2 flex-wrap">
                {DAY_NAMES.map((day, idx) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      const days = field.value || [];
                      field.onChange(days.includes(idx) ? days.filter(d => d !== idx) : [...days, idx]);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                      ${(field.value || []).includes(idx)
                        ? 'bg-moss text-white'
                        : 'bg-eggshell text-text-secondary hover:bg-eggshell-dark'}`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            )}
          />
          {errors.frequency_days && <p className="text-xs text-danger">{errors.frequency_days.message}</p>}
        </div>
      )}

      {/* Target count */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text-primary">Target Count (per period)</label>
        <div className="flex items-center gap-3">
          <Controller
            name="target_count"
            control={control}
            render={({ field }) => (
              <>
                <button type="button" onClick={() => field.onChange(Math.max(1, field.value - 1))}
                  className="w-8 h-8 rounded-lg border border-eggshell-deep flex items-center justify-center font-mono text-lg hover:bg-eggshell">−</button>
                <span className="font-mono text-lg w-8 text-center">{field.value}</span>
                <button type="button" onClick={() => field.onChange(Math.min(10, field.value + 1))}
                  className="w-8 h-8 rounded-lg border border-eggshell-deep flex items-center justify-center font-mono text-lg hover:bg-eggshell">+</button>
              </>
            )}
          />
          <span className="text-sm text-text-hint">times per period</span>
        </div>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-2 gap-4">
        <Input label="Start Date" type="date" error={errors.start_date?.message} {...register('start_date')} />
        <Input label="End Date (optional)" type="date" error={errors.end_date?.message} {...register('end_date')} />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Button type="submit" className="flex-1" loading={isLoading}>
          Save Habit
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        )}
      </div>
    </form>
  );
}

export default HabitForm;
