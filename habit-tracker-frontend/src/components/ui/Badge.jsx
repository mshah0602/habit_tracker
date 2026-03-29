const variants = {
  default:   'bg-eggshell text-text-secondary',
  moss:      'bg-moss text-white',
  mustard:   'bg-mustard text-moss-dark',
  completed: 'bg-moss/10 text-moss',
  skipped:   'bg-mustard/20 text-moss-dark',
  failed:    'bg-danger/10 text-danger',
  missed:    'bg-red-50 text-red-400',
  outline:   'border border-eggshell-deep text-text-secondary bg-white',
};

export function Badge({ variant = 'default', className = '', children, ...props }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;
