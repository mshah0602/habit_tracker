export function MilestoneToast({ t, data }) {
  const percent = 100; // placeholder for progress bar

  return (
    <div
      className={`${
        t.visible ? 'animate-enter' : 'animate-leave'
      } max-w-md w-full bg-mustard shadow-card-hover rounded-2xl pointer-events-auto overflow-hidden ring-1 ring-black ring-opacity-5`}
    >
      <div className="p-6">
        <div className="flex items-center gap-4">
          <div className="font-mono text-4xl font-bold text-moss pr-4 border-r border-moss/10">
            {data.streakCount}
          </div>
          <div className="flex-1">
            <p className="text-lg font-display font-semibold text-moss">🔥 Day Streak!</p>
            <p className="text-sm text-moss-dark opacity-80">{data.habitTitle}</p>
          </div>
        </div>
        
        {/* Progress bar effect */}
        <div className="mt-4 h-1 w-full bg-moss/10 rounded-full overflow-hidden">
          <div className="h-full bg-moss" style={{ width: '100%', transition: 'width 6s linear' }} />
        </div>
      </div>
    </div>
  );
}

export default MilestoneToast;
