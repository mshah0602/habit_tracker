import { Bell } from 'lucide-react';
import { useSocketStore } from '../../store/socketStore';

export function Header({ title }) {
  const { isConnected, hasReminder, markReminderSeen } = useSocketStore();

  return (
    <header className="sticky top-0 z-10 bg-eggshell/80 backdrop-blur-sm border-b border-eggshell-dark px-6 py-4 flex items-center justify-between">
      <h1 className="font-display text-[22px] font-semibold text-text-primary">{title}</h1>

      <div className="flex items-center gap-3">
        {/* Socket connection indicator */}
        <div className="flex items-center gap-1.5" title={isConnected ? 'Live' : 'Connecting...'}>
          <div className={`w-2 h-2 rounded-full transition-colors ${isConnected ? 'bg-moss' : 'bg-yellow-400'}`} />
          <span className="text-xs text-text-hint hidden sm:block">{isConnected ? 'Live' : 'Connecting'}</span>
        </div>

        {/* Notification bell */}
        <button
          onClick={markReminderSeen}
          className="relative p-2 rounded-xl text-text-secondary hover:bg-white hover:text-moss transition-colors"
          aria-label="Notifications"
        >
          <Bell size={20} />
          {hasReminder && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-mustard border border-white" />
          )}
        </button>
      </div>
    </header>
  );
}

export default Header;
