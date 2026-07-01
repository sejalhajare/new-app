import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Mail, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const schema = z.object({ email: z.string().email('Enter a valid email') });
type FormData = z.infer<typeof schema>;

export const ForgotPasswordPage: React.FC = () => {
  const [sent, setSent] = React.useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await sendPasswordResetEmail(auth, data.email);
      setSent(true);
      toast.success('Reset email sent! Check your inbox.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to send reset email');
    }
  };

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4">
      <motion.div className="w-full max-w-sm" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-pink-300 to-lavender-400 rounded-3xl flex items-center justify-center shadow-pink text-3xl">🔐</div>
          <h1 className="font-display font-bold text-2xl gradient-text">Reset Password</h1>
          <p className="text-gray-500 text-sm mt-1">We'll send you a reset link</p>
        </div>

        <div className="glass-card rounded-3xl p-7 shadow-glass">
          {sent ? (
            <div className="text-center py-4">
              <div className="text-5xl mb-4">📬</div>
              <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100 mb-2">Check your inbox!</h3>
              <p className="text-sm text-gray-500 mb-5">We've sent a password reset link to your email.</p>
              <Link to="/login"><Button variant="secondary" className="w-full">Back to Sign in</Button></Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input label="Email" type="email" placeholder="you@university.edu" icon={<Mail size={16} />} error={errors.email?.message} {...register('email')} />
              <Button type="submit" className="w-full" loading={isSubmitting}>Send Reset Link</Button>
              <Link to="/login" className="flex items-center justify-center gap-2 text-sm text-pink-500 hover:text-pink-600 font-medium mt-3 transition-colors">
                <ArrowLeft size={14} /> Back to Sign in
              </Link>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
