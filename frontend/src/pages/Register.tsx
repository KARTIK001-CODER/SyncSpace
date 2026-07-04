import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Terminal, Key, Mail, User, ShieldCheck, Image as ImageIcon } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const registerSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores allowed'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Confirm password must be at least 6 characters'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type RegisterForm = z.infer<typeof registerSchema>;

export const Register: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (data: RegisterForm) => {
    setApiError(null);
    try {
      const formData = new FormData();
      formData.append('username', data.username);
      formData.append('email', data.email);
      formData.append('password', data.password);
      if (avatarFile) formData.append('avatar', avatarFile);
      const res = await axios.post('/api/auth/register', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const { accessToken, refreshToken, user } = res.data;
      login(accessToken, refreshToken, user);
      navigate('/');
    } catch (err: any) {
      setApiError(err.response?.data?.error || 'Registration failed. Please try again.');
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
          <h2 className="text-xl font-bold text-slate-100">Create an account</h2>
          <p className="text-sm text-slate-500 mt-1">Join your team on SyncSpace.</p>
        </div>

        {apiError && (
          <div className="p-3 bg-red-950/50 border border-red-900/50 rounded-lg text-xs text-red-300 text-center">{apiError}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex flex-col items-center gap-1.5">
            <div className="relative h-16 w-16 rounded-full border border-slate-700 bg-slate-900 flex items-center justify-center overflow-hidden group">
              {avatarPreview ? (
                <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="text-slate-500 group-hover:text-brand-cyan transition-colors" size={22} />
              )}
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="absolute inset-0 opacity-0 cursor-pointer" />
            </div>
            <span className="text-[10px] text-slate-500">Avatar (optional)</span>
          </div>

          <div className="relative">
            <User className="absolute left-3 top-[34px] text-slate-500" size={15} />
            <Input label="Username" type="text" placeholder="your_handle"
              className="pl-9" error={errors.username?.message} {...register('username')} />
          </div>
          <div className="relative">
            <Mail className="absolute left-3 top-[34px] text-slate-500" size={15} />
            <Input label="Email" type="email" placeholder="you@example.com"
              className="pl-9" error={errors.email?.message} {...register('email')} />
          </div>
          <div className="relative">
            <Key className="absolute left-3 top-[34px] text-slate-500" size={15} />
            <Input label="Password" type="password" placeholder="••••••••"
              className="pl-9" error={errors.password?.message} {...register('password')} />
          </div>
          <div className="relative">
            <ShieldCheck className="absolute left-3 top-[34px] text-slate-500" size={15} />
            <Input label="Confirm Password" type="password" placeholder="••••••••"
              className="pl-9" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          </div>

          <Button type="submit" variant="primary" className="w-full gradient-brand text-white font-semibold" loading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className="text-xs text-slate-500 text-center">
          Already registered?{' '}
          <Link to="/login" className="text-slate-200 hover:underline font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
};
export default Register;
