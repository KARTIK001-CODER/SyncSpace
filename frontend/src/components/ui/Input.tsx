import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="w-full mb-4">
        {label ? (
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            {label}
          </label>
        ) : null}
        <input
          ref={ref}
          className={`w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500/60 focus:outline-none focus:border-brand-cyan/50 focus:ring-1 focus:ring-brand-cyan/20 transition-all duration-150 ${
            error ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/20' : ''
          } ${className}`}
          {...props}
        />
        {error ? (
          <p className="mt-1.5 text-xs text-red-400">{error}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
