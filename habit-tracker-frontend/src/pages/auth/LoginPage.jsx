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

const schema = z.object({
  email:    z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

// Botanical CSS illustration (left panel)
function BotanicalPanel() {
  return (
    <div className="hidden lg:flex flex-col items-center justify-center bg-moss h-full p-12 relative overflow-hidden">
      {/* Organic circle shapes */}
      <div className="absolute inset-0">
        <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-moss-light/30" />
        <div className="absolute top-1/4 -right-10 w-48 h-72 bg-moss-dark/40 rounded-tl-full rounded-br-full rotate-12" />
        <div className="absolute bottom-0 left-10 w-96 h-64 bg-moss-dark/30 rounded-tl-full rotate-6" />
        {/* Mustard accents */}
        <div className="absolute top-1/3 left-1/4 w-24 h-24 rounded-full bg-mustard/20" />
        <div className="absolute bottom-1/4 right-1/3 w-16 h-16 rounded-full bg-mustard/30" />
        <div className="absolute top-16 right-16 w-12 h-20 bg-mustard/20 rounded-full rotate-12" />
      </div>

      {/* Content */}
      <div className="relative z-10 text-center">
        <div className="w-16 h-16 rounded-2xl bg-mustard flex items-center justify-center mx-auto mb-6">
          <span className="font-display font-bold text-2xl text-moss">H</span>
        </div>
        <h1 className="font-display text-4xl font-bold text-white mb-3">HabitFlow</h1>
        <p className="text-moss-light text-lg italic font-display">
          Your wellness, beautifully tracked.
        </p>
        <div className="mt-10 flex flex-col gap-4 text-left">
          {['Build streaks that last', 'Smart daily reminders', 'Real-time progress sync'].map(f => (
            <div key={f} className="flex items-center gap-3 text-white/80 text-sm">
              <div className="w-2 h-2 rounded-full bg-mustard flex-shrink-0" />
              {f}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await signIn(data);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="flex-1">
        <BotanicalPanel />
      </div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="flex-1 flex flex-col items-center justify-center px-8 py-12 bg-eggshell max-w-lg mx-auto lg:mx-0"
      >
        {/* Mobile logo */}
        <div className="lg:hidden mb-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-moss flex items-center justify-center mx-auto mb-3">
            <span className="font-display font-bold text-xl text-mustard">H</span>
          </div>
          <span className="font-display text-2xl font-semibold text-text-primary">HabitFlow</span>
        </div>

        <div className="w-full max-w-sm">
          <h2 className="font-display text-3xl font-semibold text-text-primary mb-1">Welcome back</h2>
          <p className="text-text-hint text-sm mb-8">Sign in to your account</p>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full mt-2" loading={loading}>
              Sign in
            </Button>
          </form>

          <p className="text-center text-sm text-text-hint mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-moss font-medium hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

export default LoginPage;
