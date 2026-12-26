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
    <div className="min-h-[100dvh] bg-[#fafaf8] flex flex-col justify-center items-center px-4 py-8 safe-pt safe-pb">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2.5">
          <img
            src="/icons/logo.png"
            alt="Graveyard of Ideas"
            className="w-14 h-14 rounded-2xl mx-auto"
          />
          <h1 className="text-xl font-semibold text-[#1c1c1a] tracking-tight">
            Graveyard of Ideas
          </h1>
          <p className="text-xs text-[#6f6f68]">
            Personal engineering notebook &amp; career radar
          </p>
        </div>

        <div className="bg-white border border-[#e6e6e1] rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-5">
          <div className="grid grid-cols-2 p-1 rounded-lg bg-[#f4f4f1] border border-[#e8e8e3]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`min-h-[38px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === "login"
                  ? "bg-white text-[#1c1c1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-[#6c6c65] hover:text-[#1c1c1a]"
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
              className={`min-h-[38px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === "register"
                  ? "bg-white text-[#1c1c1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-[#6c6c65] hover:text-[#1c1c1a]"
              }`}
            >
              Create account
            </button>
          </div>

          {storageMode === "offline" && (
            <div className="px-3 py-2.5 rounded-lg border border-[#fde68a] bg-[#fffbeb] text-xs text-[#92400e] flex items-center justify-between gap-2">
              <span>{serverError || "Backend API is unreachable."}</span>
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
            <div className="px-3 py-2.5 rounded-lg border border-[#f2cfd4] bg-[#fff5f6] text-xs text-[#9f2d3f]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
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

            <label className="flex items-center gap-2.5 min-h-[36px] text-xs text-[#52524c] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#1c1c1a] rounded"
              />
              <span>Keep me signed in on this device (14 days)</span>
            </label>

            {mode === "register" && (
              <p className="text-[11px] text-[#787870] leading-relaxed">
                New accounts start with an empty private workspace. Optional
                sample templates are available in Settings.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="nb-btn-primary w-full min-h-[44px] text-sm sm:text-xs font-medium mt-1"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in to workspace"
                  : "Create private workspace"}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-[#84847c]">
          {storageMode === "mongodb"
            ? "Secure HttpOnly session cookie · MongoDB backed."
            : "Waiting for backend API & MongoDB connection."}
        </p>
      </div>
    </div>
  );
}
