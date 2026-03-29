import { forwardRef } from 'react';

const variants = {
  primary:  'bg-moss text-white hover:bg-moss-dark focus:ring-moss',
  accent:   'bg-mustard text-moss-dark hover:bg-mustard-dark focus:ring-mustard',
  outline:  'border border-eggshell-deep bg-white text-text-primary hover:bg-eggshell focus:ring-moss',
  ghost:    'bg-transparent text-text-secondary hover:bg-eggshell focus:ring-moss',
  danger:   'bg-danger text-white hover:bg-red-700 focus:ring-red-400',
};

const sizes = {
  sm:   'px-3 py-1.5 text-sm',
  md:   'px-5 py-2.5 text-sm',
  lg:   'px-6 py-3 text-base',
  icon: 'p-2',
};

export const Button = forwardRef(({
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  loading,
  children,
  ...props
}, ref) => {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2 font-medium rounded-lg
        transition-all duration-200 active:scale-95
        focus:outline-none focus:ring-2 focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      {...props}
    >
      {loading && (
        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      )}
      {children}
    </button>
  );
});

Button.displayName = 'Button';
export default Button;
