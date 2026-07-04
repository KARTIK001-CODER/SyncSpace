import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Terminal, Key, Mail, Eye, EyeOff } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setApiError(null);
    try {
      const res = await axios.post('/api/auth/login', data);
      const { accessToken, refreshToken, user } = res.data;
      login(accessToken, refreshToken, user);
      navigate('/');
    } catch (err: any) {
      setApiError(err.response?.data?.error || 'Invalid email or password.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-bg py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 glass-card p-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 rounded-xl gradient-brand flex items-center justify-center shadow-lg shadow-brand-cyan/20">
              <Terminal className="text-white" size={22} />
            </div>
          </div>
          <h2 className="text-xl font-bold text-slate-100">Welcome back</h2>
          <p className="text-sm text-slate-500 mt-1">Sign in to your workspace.</p>
        </div>

        {apiError && (
          <div className="p-3 bg-red-950/50 border border-red-900/50 rounded-lg text-xs text-red-300 text-center">{apiError}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-3 top-[34px] text-slate-500" size={15} />
            <Input label="Email" type="email" placeholder="you@example.com"
              className="pl-9" error={errors.email?.message} {...register('email')} />
          </div>
          <div className="relative">
            <Key className="absolute left-3 top-[34px] text-slate-500" size={15} />
            <Input label="Password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
              className="pl-9 pr-9" error={errors.password?.message} {...register('password')} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[34px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-1.5 text-slate-500 cursor-pointer">
              <input type="checkbox" className="rounded border-slate-700 bg-slate-900 text-brand-cyan focus:ring-0" />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-brand-cyan hover:underline">Forgot password?</Link>
          </div>
          <Button type="submit" variant="primary" className="w-full gradient-brand text-white font-semibold" loading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <p className="text-xs text-slate-500 text-center">
          Don't have an account?{' '}
          <Link to="/register" className="text-slate-200 hover:underline font-medium">Create one</Link>
        </p>
      </div>
    </div>
  );
};
export default Login;
