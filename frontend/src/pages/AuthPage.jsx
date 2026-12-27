import { useState } from "react";
import { useNavigate } from "react-router";
import { useArchive } from "../data/archiveStore";

export default function AuthPage({ initialMode = "login" }) {
  const { login, register, storageMode, serverError, retryConnection } =
    useArchive();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email, password, rememberMe });
      } else {
        await register({ name, email, password, rememberMe });
      }
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-page)] flex flex-col justify-center items-center px-4 py-8 safe-pt safe-pb">
      <div className="w-full max-w-[392px] space-y-6">
        <div className="text-center space-y-2.5">
          <img
            src="/icons/logo.png"
            alt="Graveyard of Ideas"
            className="w-11 h-11 rounded-[10px] mx-auto shadow-[0_2px_8px_rgba(37,37,37,0.08)]"
          />
          <div className="space-y-1">
            <h1 className="text-[24px] font-semibold text-[var(--ink-primary)] tracking-[-0.025em] leading-tight">
              Graveyard of Ideas
            </h1>
            <p className="text-[13.5px] text-[var(--ink-muted)]">
              Personal engineering workspace &amp; career radar
            </p>
          </div>
        </div>

        <div className="ed-card p-6 space-y-5">
          <div className="grid grid-cols-2 p-0.5 gap-0.5 rounded-[9px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`h-8 rounded-[7px] text-[13px] transition-all duration-200 cursor-pointer ${
                mode === "login"
                  ? "bg-[#DCCCF2] border border-[#C5AEE5] text-[#252525] font-semibold shadow-[0_1px_3px_rgba(134,104,179,0.2)]"
                  : "border border-transparent text-[var(--ink-secondary)] font-medium hover:text-[var(--ink-primary)] hover:bg-[#F0EAF9]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`h-8 rounded-[7px] text-[13px] transition-all duration-200 cursor-pointer ${
                mode === "register"
                  ? "bg-[#D3E5D0] border border-[#B4CFB0] text-[#252525] font-semibold shadow-[0_1px_3px_rgba(101,142,93,0.2)]"
                  : "border border-transparent text-[var(--ink-secondary)] font-medium hover:text-[var(--ink-primary)] hover:bg-[#EDF4EB]"
              }`}
            >
              Create account
            </button>
          </div>

          {storageMode === "offline" && (
            <div className="px-3 py-2.5 rounded-[7px] bg-[var(--accent-orange-tint)] border border-[var(--accent-orange-border)] text-[12.5px] text-[var(--accent-orange-ink)] flex items-center justify-between gap-2">
              <span>{serverError || "Backend API is unreachable."}</span>
              <button
                type="button"
                onClick={retryConnection}
                className="underline font-semibold shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {error && (
            <div className="px-3 py-2.5 rounded-[7px] bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[12.5px] text-[var(--danger-ink)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="nb-label" htmlFor="auth-name">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="nb-input"
                  required
                />
              </div>
            )}

            <div>
              <label className="nb-label" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="nb-input"
                required
              />
            </div>

            <div>
              <label className="nb-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "At least 8 characters" : "••••••••"
                }
                className="nb-input"
                required
                minLength={mode === "register" ? 8 : 1}
              />
            </div>

            <label className="flex items-center gap-2 text-[12.5px] text-[var(--ink-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#8668B3] rounded"
              />
              <span>Keep me signed in on this device (14 days)</span>
            </label>

            {mode === "register" && (
              <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed bg-[var(--bg-surface-alt)] border border-[var(--border-default)] rounded-[7px] px-3 py-2">
                New accounts start with an empty private workspace. Optional sample templates are available in Settings.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`${mode === "login" ? "nb-btn-lavender" : "nb-btn-sage"} w-full min-h-[42px] text-[13.5px] font-semibold`}
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : "Create workspace"}
            </button>
          </form>
        </div>

        <p className="text-center text-[11.5px] text-[var(--ink-faint)]">
          {storageMode === "mongodb"
            ? "Secure HttpOnly session · MongoDB backed"
            : "Waiting for backend API & MongoDB connection"}
        </p>
      </div>
    </div>
  );
}
