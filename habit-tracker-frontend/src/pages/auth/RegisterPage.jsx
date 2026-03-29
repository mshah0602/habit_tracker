import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { COMMON_TIMEZONES } from '../../lib/constants';

const schema = z.object({
  name:     z.string().min(2, 'Name is too short'),
  email:    z.string().email('Invalid email'),
  password: z.string().min(8, 'At least 8 characters'),
  timezone: z.string().default('UTC'),
});

function StrengthBar({ password = '' }) {
  const strength = !password ? 0
    : password.length < 6   ? 1
    : password.length < 10 && !/[A-Z]/.test(password) ? 2
    : /[A-Z]/.test(password) && /[0-9]/.test(password) && password.length >= 10 ? 4
    : 3;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', 'bg-danger', 'bg-yellow-400', 'bg-mustard', 'bg-moss'];

  if (!password) return null;
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex gap-1 flex-1">
        {[1,2,3,4].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= strength ? colors[strength] : 'bg-eggshell-dark'}`} />
        ))}
      </div>
      <span className={`text-xs font-medium ${strength < 3 ? 'text-danger' : 'text-moss'}`}>{labels[strength]}</span>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
  });

  const password = watch('password', '');

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await signUp(data);
      navigate('/dashboard');
      toast.success('Welcome to HabitFlow! 🌱');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-eggshell flex flex-col items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-moss flex items-center justify-center mx-auto mb-3">
            <span className="font-display font-bold text-xl text-mustard">H</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-text-primary">Start your journey</h1>
          <p className="text-text-hint text-sm mt-1">Build better habits, one day at a time.</p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input label="Full Name" placeholder="Ada Lovelace" error={errors.name?.message} {...register('name')} />
            <Input label="Email" type="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />

            <div>
              <Input label="Password" type="password" placeholder="Min. 8 characters" error={errors.password?.message} {...register('password')} />
              <StrengthBar password={password} />
            </div>

            {/* Timezone */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-text-primary">Timezone</label>
              <select className="input-base" {...register('timezone')}>
                {COMMON_TIMEZONES.map(tz => (
                  <option key={tz} value={tz}>{tz.replace('_', ' ')}</option>
                ))}
              </select>
              {errors.timezone && <p className="text-xs text-danger">{errors.timezone.message}</p>}
            </div>

            <Button type="submit" className="w-full mt-2" loading={loading}>
              Create account
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-text-hint mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-moss font-medium hover:underline">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}

export default RegisterPage;
