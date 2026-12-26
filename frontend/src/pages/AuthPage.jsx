import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { IconGrave } from '../Components/ui/Icons';

export default function AuthPage({ initialMode = 'login' }) {
  const { login, register, storageMode, serverError, retryConnection } = useArchive();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ name, email, password });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafaf8] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-lg border border-[#e5e5e0] bg-white flex items-center justify-center mx-auto text-[#1c1c1a]">
            <IconGrave className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold text-[#1c1c1a] tracking-tight">Graveyard</h1>
          <p className="text-xs text-[#6f6f68]">
            Personal engineering notebook &amp; career radar
          </p>
        </div>

        <div className="bg-white border border-[#e6e6e1] rounded-lg p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-5">
          <div className="grid grid-cols-2 p-0.5 rounded-md bg-[#f4f4f1] border border-[#e8e8e3]">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`h-8 rounded text-xs font-medium transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#1c1c1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]' : 'text-[#6c6c65] hover:text-[#1c1c1a]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`h-8 rounded text-xs font-medium transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#1c1c1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]' : 'text-[#6c6c65] hover:text-[#1c1c1a]'
              }`}
            >
              Create account
            </button>
          </div>

          {storageMode === 'offline' && (
            <div className="px-3 py-2.5 rounded-md border border-[#fde68a] bg-[#fffbeb] text-xs text-[#92400e] flex items-center justify-between gap-2">
              <span>{serverError || 'Backend API is unreachable.'}</span>
              <button
                type="button"
                onClick={retryConnection}
                className="underline font-medium shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {error && (
            <div className="px-3 py-2 rounded-md border border-[#f2cfd4] bg-[#fff5f6] text-xs text-[#9f2d3f]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="nb-label">Full name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="nb-input"
                  required
                  autoFocus
                />
              </div>
            )}

            <div>
              <label className="nb-label">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="nb-input"
                required
                autoFocus={mode === 'login'}
              />
            </div>

            <div>
              <label className="nb-label">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                className="nb-input"
                required
                minLength={mode === 'register' ? 8 : 1}
              />
            </div>

            {mode === 'register' && (
              <p className="text-[11px] text-[#787870] leading-relaxed">
                New accounts start with a completely empty, private workspace. You can optionally load sample template records later from Settings.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="nb-btn-primary w-full h-9 text-xs font-medium mt-1"
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign in to workspace' : 'Create private workspace'}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-[#84847c]">
          {storageMode === 'mongodb'
            ? 'Connected to MongoDB · bcrypt hashed passwords & isolated sessions.'
            : 'Waiting for backend API & MongoDB connection.'}
        </p>
      </div>
    </div>
  );
}
