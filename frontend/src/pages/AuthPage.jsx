import { useState } from "react";
import { useNavigate } from "react-router";
import { useArchive } from "../data/archiveStore";

export default function AuthPage({ initialMode = "login" }) {
  const { login, register, storageMode, serverError, retryConnection } =
    useArchive();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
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
      <div className="w-full max-w-[400px] space-y-6">
        <div className="text-center space-y-3">
          <img
            src="/icons/logo.png"
            alt="Graveyard of Ideas"
            className="w-16 h-16 rounded-[18px] mx-auto shadow-[0_2px_10px_rgba(37,37,37,0.08)]"
          />
          <div className="space-y-1">
            <h1 className="text-[26px] font-bold text-[#252525] tracking-[-0.03em] leading-tight">
              Graveyard of Ideas
            </h1>
            <p className="text-[14px] text-[#777570]">
              Personal engineering notebook &amp; career radar
            </p>
          </div>
        </div>

        <div className="ed-card p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-2 p-1 rounded-[14px] bg-[#f4f2ec]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`min-h-[40px] rounded-[11px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                mode === "login"
                  ? "bg-white text-[#252525] shadow-[0_1px_3px_rgba(37,37,37,0.08)]"
                  : "text-[#777570] hover:text-[#252525]"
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
              className={`min-h-[40px] rounded-[11px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                mode === "register"
                  ? "bg-white text-[#252525] shadow-[0_1px_3px_rgba(37,37,37,0.08)]"
                  : "text-[#777570] hover:text-[#252525]"
              }`}
            >
              Create account
            </button>
          </div>

          {storageMode === "offline" && (
            <div className="px-3.5 py-2.5 rounded-[14px] bg-[#f6efd9] text-[13px] text-[#5f5230] flex items-center justify-between gap-2">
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
            <div className="px-3.5 py-2.5 rounded-[14px] bg-[#f2e4e7] text-[13px] text-[#6b3b45]">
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

            <label className="flex items-center gap-2.5 min-h-[36px] text-[13px] text-[#55534e] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#252525] rounded"
              />
              <span>Keep me signed in on this device (14 days)</span>
            </label>

            {mode === "register" && (
              <p className="text-[12.5px] text-[#777570] leading-relaxed bg-[#eee7f7]/70 rounded-[12px] px-3 py-2">
                New accounts start with an empty private workspace. Optional
                sample templates are available in Settings.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="nb-btn-primary w-full min-h-[46px] text-[14px] font-semibold mt-1"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in to workspace"
                  : "Create private workspace"}
            </button>
          </form>
        </div>

        <p className="text-center text-[12px] text-[#a09d97]">
          {storageMode === "mongodb"
            ? "Secure HttpOnly session cookie · MongoDB backed."
            : "Waiting for backend API & MongoDB connection."}
        </p>
      </div>
    </div>
  );
}
