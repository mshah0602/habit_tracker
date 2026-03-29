// INTEGRATION: Fixed 3 issues:
// 1. Checkin POST body: was sending {habit_id, checked_date} → now sends {habitId, date} (exact backend spec)
// 2. On success: now also invalidates ['checkins', habitId] and ['streak', habitId] per spec
// 3. Undo logic: clicking a completed habit now calls DELETE /checkins/:checkinId to undo, and
//    streak/checkin invalidations fire. Previously just returned early with no API call.
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, SkipForward } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { checkIn, deleteCheckin } from '../../api/checkins.api';
import { todayString } from '../../lib/utils';
import toast from 'react-hot-toast';

export function CheckInButton({ habitId, habitName, currentStatus, checkinId, onSuccess }) {
  const [localStatus, setLocalStatus] = useState(currentStatus);
  const [showMenu, setShowMenu] = useState(false);
  const longPressTimer = useRef(null);
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['today'] });
    queryClient.invalidateQueries({ queryKey: ['checkins', habitId] });
    queryClient.invalidateQueries({ queryKey: ['streak', habitId] });
  };

  // Check-in mutation (POST new or perform status check-in)
  const checkInMutation = useMutation({
    mutationFn: ({ status, note }) => {
      const data = { habitId, date: todayString(), status, note };
      return checkIn(data);
    },
    onMutate: ({ status }) => {
      setLocalStatus(status); // optimistic
    },
    onSuccess: () => {
      invalidateAll();
      onSuccess?.();
    },
    onError: () => {
      setLocalStatus(currentStatus); // revert optimistic
      toast.error('Check-in failed');
    },
  });

  // Undo mutation (DELETE existing check-in)
  const undoMutation = useMutation({
    mutationFn: () => deleteCheckin(checkinId),
    onMutate: () => {
      setLocalStatus(null); // optimistic — clear status
    },
    onSuccess: () => {
      invalidateAll();
      onSuccess?.();
    },
    onError: () => {
      setLocalStatus(currentStatus); // revert optimistic
      toast.error('Could not undo check-in');
    },
  });

  const isLoading = checkInMutation.isPending || undoMutation.isPending;

  const handleClick = () => {
    if (isLoading) return;
    if (localStatus === 'completed' && checkinId) {
      // Undo: delete the existing check-in
      undoMutation.mutate();
    } else if (!localStatus) {
      checkInMutation.mutate({ status: 'completed' });
    }
  };

  const handleLongPress = (e) => {
    longPressTimer.current = setTimeout(() => setShowMenu(true), 500);
  };

  const handleLongPressEnd = () => clearTimeout(longPressTimer.current);

  const handleMenuSelect = (status, note) => {
    setShowMenu(false);
    checkInMutation.mutate({ status, note });
  };

  const isCompleted = localStatus === 'completed';
  const isSkipped   = localStatus === 'skipped';

  return (
    <div className="relative">
      <motion.button
        aria-label={`Mark ${habitName} as complete`}
        onClick={handleClick}
        onMouseDown={handleLongPress}
        onMouseUp={handleLongPressEnd}
        onMouseLeave={handleLongPressEnd}
        onTouchStart={handleLongPress}
        onTouchEnd={handleLongPressEnd}
        disabled={isLoading}
        whileTap={{ scale: 0.92 }}
        className={`
          w-12 h-12 rounded-full flex items-center justify-center
          border-2 transition-all duration-200 flex-shrink-0
          ${isCompleted
            ? 'bg-moss border-moss text-white'
            : isSkipped
            ? 'border-dashed border-eggshell-deep bg-eggshell text-text-hint'
            : 'border-eggshell-deep bg-white text-text-hint hover:border-moss hover:text-moss hover:bg-moss/5'
          }
        `}
      >
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div key="loading" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            </motion.div>
          ) : isCompleted ? (
            <motion.div
              key="check"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.3, 1] }}
              transition={{ type: 'spring', stiffness: 400, damping: 12 }}
            >
              <Check size={20} strokeWidth={2.5} />
            </motion.div>
          ) : isSkipped ? (
            <motion.div key="skip" initial={{ scale: 0 }} animate={{ scale: 1 }}>
              <SkipForward size={16} />
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
              <div className="w-2 h-2 rounded-full bg-current opacity-30" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Long-press menu */}
      <AnimatePresence>
        {showMenu && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute left-14 top-0 z-40 bg-white rounded-xl shadow-card-hover border border-eggshell-dark overflow-hidden min-w-[140px]"
            >
              {[
                { label: '✅ Complete', status: 'completed' },
                { label: '⏭ Skip',     status: 'skipped' },
                { label: '❌ Failed',   status: 'failed' },
                { label: '📝 Add Note', status: 'note' },
              ].map(opt => (
                <button
                  key={opt.status}
                  onClick={() => {
                    if (opt.status === 'note') {
                      const note = window.prompt(`Add a note for ${habitName}:`);
                      if (note !== null) handleMenuSelect('completed', note);
                    } else {
                      handleMenuSelect(opt.status);
                    }
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-text-primary hover:bg-eggshell transition-colors text-left"
                >
                  {opt.label}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default CheckInButton;
