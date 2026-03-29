export function Skeleton({ className = '', variant = 'text' }) {
  const variants = {
    text:   'h-4 w-full rounded',
    title:  'h-7 w-2/3 rounded',
    card:   'h-24 w-full rounded-card',
    circle: 'h-12 w-12 rounded-full',
    badge:  'h-5 w-20 rounded-full',
    button: 'h-10 w-28 rounded-lg',
    stat:   'h-16 w-full rounded-xl',
  };

  return (
    <div
      className={`animate-pulse bg-gradient-to-r from-eggshell-dark via-eggshell to-eggshell-dark bg-[length:200%_100%] ${variants[variant]} ${className}`}
      style={{ animation: 'skeleton-shimmer 1.5s ease-in-out infinite' }}
    />
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="card p-5 flex gap-4 items-start">
      <Skeleton variant="circle" className="flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton variant="title" />
        {Array.from({ length: lines - 1 }).map((_, i) => (
          <Skeleton key={i} className="h-3" style={{ width: `${60 + Math.random() * 30}%` }} />
        ))}
      </div>
      <Skeleton variant="badge" className="flex-shrink-0" />
    </div>
  );
}

export default Skeleton;
