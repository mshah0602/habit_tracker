import toast from 'react-hot-toast';

export function ReminderToast({ t, habits }) {
  return (
    <div
      className={`${
        t.visible ? 'animate-enter' : 'animate-leave'
      } max-w-sm w-full bg-moss shadow-card-hover rounded-xl pointer-events-auto flex ring-1 ring-black ring-opacity-5 overflow-hidden`}
    >
      <div className="flex-1 w-0 p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5">
            <span className="text-xl">⏰</span>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold text-white">Time to check in!</p>
            <p className="mt-1 text-xs text-eggshell opacity-90">
              {habits?.slice(0, 3).map((h) => h.title).join(', ')}
            </p>
          </div>
        </div>
      </div>
      <div className="flex border-l border-white/10">
        <button
          onClick={() => {
            toast.dismiss(t.id);
            window.location.href = '/dashboard';
          }}
          className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-white hover:bg-white/10 focus:outline-none"
        >
          View
        </button>
      </div>
    </div>
  );
}

export default ReminderToast;
