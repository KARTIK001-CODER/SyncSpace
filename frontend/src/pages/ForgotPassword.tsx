import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Terminal, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const forgotSchema = z.object({
  email: z.string().email('Invalid email address'),
});

type ForgotForm = z.infer<typeof forgotSchema>;

export const ForgotPassword: React.FC = () => {
  const [success, setSuccess] = useState(false);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (data: ForgotForm) => {
    setApiError(null);
    try {
      const res = await axios.post('/api/auth/forgot-password', data);
      setSuccess(true);
      if (res.data.resetLink) setResetLink(res.data.resetLink);
    } catch (err: any) {
      setApiError(err.response?.data?.error || 'Failed to request recovery link.');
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
          <h2 className="text-xl font-bold text-slate-100">Reset password</h2>
          <p className="text-sm text-slate-500 mt-1">We'll send you a recovery link.</p>
        </div>

        {apiError && (
          <div className="p-3 bg-red-950/50 border border-red-900/50 rounded-lg text-xs text-red-300 text-center">{apiError}</div>
        )}

        {!success ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-[34px] text-slate-500" size={15} />
              <Input label="Email" type="email" placeholder="you@example.com"
                className="pl-9" error={errors.email?.message} {...register('email')} />
            </div>
            <Button type="submit" variant="primary" className="w-full gradient-brand text-white font-semibold" loading={isSubmitting}>
              Send Reset Link
            </Button>
          </form>
        ) : (
          <div className="flex flex-col items-center text-center py-2">
            <CheckCircle2 className="text-brand-neon mb-3" size={42} />
            <h4 className="text-sm font-semibold text-slate-200 mb-1">Check your inbox</h4>
            <p className="text-xs text-slate-500 mb-4">If that email is registered, you'll receive a reset link shortly.</p>
            {resetLink && (
              <div className="w-full p-3 rounded-lg bg-slate-900/50 border border-slate-800 mb-4 text-left">
                <span className="text-[10px] font-semibold text-slate-500 uppercase block mb-1">Dev quick link</span>
                <a href={resetLink} className="text-xs text-brand-cyan hover:underline break-all">{resetLink}</a>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-center pt-2">
          <Link to="/login" className="inline-flex items-center text-xs text-slate-500 hover:text-slate-200 transition-colors gap-1">
            <ArrowLeft size={13} /> Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
export default ForgotPassword;
