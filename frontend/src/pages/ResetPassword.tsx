import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Terminal, Key, ArrowLeft, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const resetSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Password must be at least 6 characters'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ResetForm = z.infer<typeof resetSchema>;

export const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (data: ResetForm) => {
    if (!token) { setApiError('Reset token is missing from the URL.'); return; }
    setApiError(null);
    try {
      await axios.post('/api/auth/reset-password', { token, password: data.password });
      setSuccess(true);
    } catch (err: any) {
      setApiError(err.response?.data?.error || 'Failed to reset password. The link might be expired.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-bg py-12 px-4">
      <div className="max-w-md w-full space-y-6 glass-card p-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 rounded-xl gradient-brand flex items-center justify-center shadow-lg shadow-brand-cyan/20">
              <Terminal className="text-white" size={22} />
            </div>
          </div>
          <h2 className="text-xl font-bold text-slate-100">Set new password</h2>
          <p className="text-sm text-slate-500 mt-1">Choose a strong password for your account.</p>
        </div>

        {apiError && (
          <div className="p-3 bg-red-950/50 border border-red-900/50 rounded-lg text-xs text-red-300 text-center">{apiError}</div>
        )}

        {!token ? (
          <div className="text-center py-4">
            <p className="text-sm text-red-400 mb-4">Invalid or missing reset token.</p>
            <Link to="/login" className="text-xs text-brand-cyan hover:underline">Return to sign in</Link>
          </div>
        ) : !success ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="relative">
              <Key className="absolute left-3 top-[34px] text-slate-500" size={15} />
              <Input label="New Password" type="password" placeholder="••••••••"
                className="pl-9" error={errors.password?.message} {...register('password')} />
            </div>
            <div className="relative">
              <Key className="absolute left-3 top-[34px] text-slate-500" size={15} />
              <Input label="Confirm Password" type="password" placeholder="••••••••"
                className="pl-9" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
            </div>
            <Button type="submit" variant="primary" className="w-full gradient-brand text-white font-semibold" loading={isSubmitting}>
              Update Password
            </Button>
          </form>
        ) : (
          <div className="flex flex-col items-center text-center py-2">
            <CheckCircle className="text-brand-neon mb-3" size={42} />
            <h4 className="text-sm font-semibold text-slate-200 mb-1">Password updated</h4>
            <p className="text-xs text-slate-500 mb-4">Your password has been changed successfully.</p>
            <Button variant="primary" className="w-full gradient-brand text-white font-semibold" onClick={() => navigate('/login')}>
              Go to Sign In
            </Button>
          </div>
        )}

        {token && !success && (
          <div className="flex justify-center pt-2">
            <Link to="/login" className="inline-flex items-center text-xs text-slate-500 hover:text-slate-200 transition-colors gap-1">
              <ArrowLeft size={13} /> Back to sign in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
export default ResetPassword;
