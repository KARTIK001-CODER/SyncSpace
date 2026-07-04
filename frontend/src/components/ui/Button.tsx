import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'neon' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/40 disabled:opacity-40 disabled:pointer-events-none select-none cursor-pointer';

  const variants: Record<string, string> = {
    primary:
      'bg-gradient-to-r from-brand-cyan to-brand-purple text-white shadow-lg shadow-brand-purple/20 hover:shadow-brand-purple/30 hover:scale-[1.02] active:scale-[0.98]',
    secondary:
      'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/50 active:bg-slate-700',
    neon:
      'bg-transparent border border-brand-cyan/40 text-brand-cyan hover:bg-brand-cyan/10 hover:border-brand-cyan/60 active:bg-brand-cyan/15',
    outline:
      'border border-slate-700/60 text-slate-300 hover:bg-white/[0.04] hover:border-slate-600 active:bg-white/[0.06]',
    danger:
      'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/20 hover:shadow-red-600/30 hover:scale-[1.02] active:scale-[0.98]',
    ghost:
      'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] active:bg-white/[0.06]',
  };

  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-6 py-2.5 text-base gap-2',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-[2px] border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
};
export default Button;
