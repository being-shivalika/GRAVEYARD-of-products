import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import PageHeader from '../Components/ui/PageHeader';
import { IconArrowLeft, IconShield, IconLock, IconLogOut, IconCheck } from '../Components/ui/Icons';

export default function SecuritySettings() {
  const { user, changePassword, signOutAllDevices, confirm, pushToast } = useArchive();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    if (newPassword.length < 8) {
      setPwError('Use at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await changePassword({ currentPassword, newPassword, signOutOthers });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err.message || 'Could not update password.');
    } finally {
      setSavingPw(false);
    }
  };

  const handleSignOutOthers = async () => {
    const ok = await confirm({
      title: 'Sign out other devices?',
      message: 'This device stays signed in.',
      confirmLabel: 'Sign out others',
      tone: 'primary',
    });
    if (!ok) return;
    try {
      await signOutAllDevices(false);
    } catch (err) {
      pushToast(err.message || 'Failed to sign out devices.', 'error');
    }
  };

  const handleSignOutAll = async () => {
    const ok = await confirm({
      title: 'Sign out everywhere?',
      message: 'You will need to sign in again on every device.',
      confirmLabel: 'Sign out all',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await signOutAllDevices(true);
      navigate('/login');
    } catch (err) {
      pushToast(err.message || 'Failed to sign out devices.', 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-7 lg:px-8 pt-7 pb-10 space-y-6">
      <div className="flex items-center">
        <Link to="/settings" className="nb-btn-ghost -ml-2 text-[13px]">
          <IconArrowLeft className="w-3.5 h-3.5" />
          <span>Settings</span>
        </Link>
      </div>

      <PageHeader
        icon={IconShield}
        eyebrow="Security"
        title="Sign-in & protection."
        countTone="amber"
        subtitle={user?.email}
      />

      {/* Protection status summary */}
      <section className="ed-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-10 h-10 rounded-[10px] bg-[#ECF0E9] border border-[#C6D1BF] text-[#364430] flex items-center justify-center shrink-0">
            <IconShield className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-[#242424]">Suspicious sign-in verification</h2>
            <p className="text-[13px] text-[#777777] mt-0.5">
              Email code required after 6 consecutive failed attempts.
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-[6px] bg-[#ECF0E9] border border-[#C6D1BF] text-[11px] font-semibold text-[#364430] shrink-0">
          Active
        </span>
      </section>

      {/* Change Password */}
      <section className="ed-card p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-[var(--border-light)]">
          <span className="nb-icon-chip w-9 h-9 rounded-[9px]">
            <IconLock className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold text-[#242424]">Password</h2>
            <p className="text-[12.5px] text-[#777777]">Minimum 8 characters.</p>
          </div>
        </div>

        {pwError && (
          <div className="px-3.5 py-2.5 rounded-[8px] bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[12.5px] text-[var(--danger-ink)]">
            {pwError}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="nb-label" htmlFor="sec-current-pw">Current password</label>
            <input
              id="sec-current-pw"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="nb-input"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="nb-label" htmlFor="sec-new-pw">New password</label>
              <input
                id="sec-new-pw"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="nb-input"
                minLength={8}
                required
              />
            </div>
            <div>
              <label className="nb-label" htmlFor="sec-confirm-pw">Confirm new password</label>
              <input
                id="sec-confirm-pw"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="nb-input"
                minLength={8}
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-[13px] text-[#5D5D59] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={signOutOthers}
              onChange={(e) => setSignOutOthers(e.target.checked)}
              className="rounded border-[#D0CEC7] accent-[#242424]"
            />
            Sign out other devices
          </label>

          <div className="flex justify-end pt-1">
            <button type="submit" disabled={savingPw} className="nb-btn-primary">
              <IconCheck className="w-3.5 h-3.5" />
              <span>{savingPw ? 'Updating...' : 'Update password'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Sign out controls */}
      <section className="ed-card p-6 space-y-4">
        <div>
          <h2 className="text-[15px] font-semibold text-[#242424]">Devices</h2>
          <p className="text-[13px] text-[#777777] mt-0.5">
            Revoke sign-in access without tracking activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={handleSignOutOthers} className="nb-btn-secondary">
            <IconLogOut className="w-3.5 h-3.5" />
            <span>Sign out other devices</span>
          </button>
          <button type="button" onClick={handleSignOutAll} className="nb-btn-danger">
            <IconLogOut className="w-3.5 h-3.5" />
            <span>Sign out everywhere</span>
          </button>
        </div>
      </section>
    </div>
  );
}
