// INTEGRATION: Fixed 3 issues:
// 1. Password form fields renamed to camelCase: currentPassword/newPassword (backend Joi spec)
//    was: current_password/new_password
// 2. useQuery onSuccess callback removed (deprecated in React Query v5) — replaced with useEffect
// 3. Logout via useAuthStore().logout() directly (signOut from useAuth also makes an API call
//    to /auth/logout which may not exist on backend — settings page just needs local logout)
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation } from '@tanstack/react-query';
import Header from '../components/layout/Header';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';
import { useAuthStore } from '../store/authStore';
import { updateMe, changePassword } from '../api/auth.api';
import { getNotifPrefs, updateNotifPrefs } from '../api/notifications.api';
import { COMMON_TIMEZONES } from '../lib/constants';
import toast from 'react-hot-toast';

const profileSchema = z.object({
  name:     z.string().min(2, 'Name too short'),
  timezone: z.string(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword:     z.string().min(8, 'Min 8 characters'),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center justify-between py-3 border-b border-eggshell-dark last:border-0 cursor-pointer">
      <span className="text-sm text-text-primary">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${checked ? 'bg-moss' : 'bg-eggshell-deep'}`}
        role="switch"
        aria-checked={checked}
      >
        <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </label>
  );
}

export function SettingsPage() {
  const { user, updateUser, logout } = useAuthStore();
  const [notifPrefs, setNotifPrefs] = useState(null);

  // Profile form
  const { register: profReg, handleSubmit: profSubmit, formState: { errors: profErr } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name, timezone: user?.timezone || 'UTC' },
  });

  // Password form — field names match backend: currentPassword, newPassword
  const { register: passReg, handleSubmit: passSubmit, reset: passReset, formState: { errors: passErr } } = useForm({
    resolver: zodResolver(passwordSchema),
  });

  // Notification prefs query — use useEffect instead of deprecated onSuccess
  const { data: fetchedPrefs } = useQuery({
    queryKey: ['notif-prefs'],
    queryFn: getNotifPrefs,
  });

  useEffect(() => {
    if (fetchedPrefs) setNotifPrefs(fetchedPrefs);
  }, [fetchedPrefs]);

  const profileMut = useMutation({
    mutationFn: updateMe,
    onSuccess: (data) => { updateUser(data); toast.success('Profile saved!'); },
    onError: () => toast.error('Failed to save profile'),
  });

  const passwordMut = useMutation({
    mutationFn: changePassword,
    onSuccess: () => { toast.success('Password changed!'); passReset(); },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed to change password'),
  });

  const notifMut = useMutation({
    mutationFn: updateNotifPrefs,
    onSuccess: (data) => { setNotifPrefs(data); },
  });

  const handleNotifToggle = (key, val) => {
    const newPrefs = { ...notifPrefs, [key]: val };
    setNotifPrefs(newPrefs);
    notifMut.mutate(newPrefs);
  };

  const handleDeleteAccount = () => {
    const confirmed = window.prompt('Type DELETE to confirm account deletion:');
    if (confirmed === 'DELETE') {
      toast.error('Account deletion requires backend support.');
    }
  };

  return (
    <div>
      <Header title="Settings" />

      <div className="px-6 py-6 max-w-xl space-y-6">
        {/* Profile */}
        <Card>
          <h2 className="font-display text-lg font-semibold text-text-primary mb-4">Profile</h2>
          <form onSubmit={profSubmit(d => profileMut.mutate(d))} className="flex flex-col gap-4">
            <Input label="Full Name" error={profErr.name?.message} {...profReg('name')} />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-text-primary">Timezone</label>
              <select className="input-base" {...profReg('timezone')}>
                {COMMON_TIMEZONES.map(tz => <option key={tz} value={tz}>{tz.replace('_', ' ')}</option>)}
              </select>
            </div>
            <Button type="submit" loading={profileMut.isPending} className="w-fit">Save Changes</Button>
          </form>
        </Card>

        {/* Change Password */}
        <Card>
          <h2 className="font-display text-lg font-semibold text-text-primary mb-4">Change Password</h2>
          <form onSubmit={passSubmit(d => passwordMut.mutate(d))} className="flex flex-col gap-4">
            <Input label="Current Password" type="password" error={passErr.currentPassword?.message} {...passReg('currentPassword')} />
            <Input label="New Password" type="password" error={passErr.newPassword?.message} {...passReg('newPassword')} />
            <Input label="Confirm New Password" type="password" error={passErr.confirmPassword?.message} {...passReg('confirmPassword')} />
            <Button type="submit" loading={passwordMut.isPending} className="w-fit">Update Password</Button>
          </form>
        </Card>

        {/* Notification Preferences */}
        <Card>
          <h2 className="font-display text-lg font-semibold text-text-primary mb-4">Notifications</h2>
          {notifPrefs ? (
            <div>
              <Toggle label="Daily habit reminders" checked={!!notifPrefs.reminder_enabled}
                onChange={v => handleNotifToggle('reminder_enabled', v)} />
              <Toggle label="Streak milestone emails" checked={!!notifPrefs.streak_emails}
                onChange={v => handleNotifToggle('streak_emails', v)} />
              <Toggle label="Weekly summary emails" checked={!!notifPrefs.weekly_summary}
                onChange={v => handleNotifToggle('weekly_summary', v)} />
            </div>
          ) : (
            <p className="text-text-hint text-sm">Loading preferences…</p>
          )}
        </Card>

        {/* Danger Zone */}
        <Card className="border-danger/20">
          <h2 className="font-display text-lg font-semibold text-danger mb-3">Danger Zone</h2>
          <p className="text-text-hint text-sm mb-4">Deleting your account is permanent and cannot be undone.</p>
          <button
            onClick={handleDeleteAccount}
            className="text-danger text-sm font-medium hover:underline"
          >
            Delete my account
          </button>
        </Card>
      </div>
    </div>
  );
}

export default SettingsPage;
