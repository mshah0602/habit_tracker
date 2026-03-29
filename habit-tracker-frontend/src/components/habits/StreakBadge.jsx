export function StreakBadge({ count = 0, size = 'md' }) {
  const sizes = {
    sm: 'text-xs px-2 py-0.5 gap-0.5',
    md: 'text-sm px-3 py-1 gap-1',
    lg: 'text-base px-4 py-1.5 gap-1.5',
  };

  const numberSizes = { sm: 'text-xs', md: 'text-sm', lg: 'text-lg' };

  const style =
    count >= 30
      ? 'bg-moss text-mustard'
      : count >= 7
      ? 'bg-mustard text-moss-dark'
      : 'bg-eggshell-dark text-text-hint';

  return (
    <span
      className={`inline-flex items-center font-mono font-medium rounded-full ${style} ${sizes[size]}`}
      title={`${count} day streak`}
    >
      <span>🔥</span>
      <span className={`font-mono font-semibold ${numberSizes[size]}`}>{count}</span>
    </span>
  );
}

export default StreakBadge;
