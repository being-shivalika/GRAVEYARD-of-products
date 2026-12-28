import { useState } from "react";
import { useNavigate } from "react-router";
import { useArchive } from "../data/archiveStore";
import CharacterSprite from "../Components/world/CharacterSprite";
import { ParallaxStage, ParallaxLayer } from "../Components/world/DepthPrimitives";

export default function AuthPage({ initialMode = "login" }) {
  const {
    login,
    register,
    verifyLogin,
    resendVerification,
    secureAccount,
    storageMode,
    serverError,
    retryConnection,
  } = useArchive();
  const navigate = useNavigate();

  // mode: 'login' | 'register' | 'verify' | 'secure'
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);

  const [verifyCode, setVerifyCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email, password, rememberMe });
        navigate("/", { replace: true });
      } else if (mode === "register") {
        await register({ name, email, password, rememberMe });
        navigate("/", { replace: true });
      } else if (mode === "verify") {
        await verifyLogin({ email, code: verifyCode, rememberMe });
        navigate("/", { replace: true });
      } else if (mode === "secure") {
        const out = await secureAccount({ email, code: verifyCode, newPassword });
        setMode("login");
        setPassword("");
        setVerifyCode("");
        setNewPassword("");
        setNotice(out.message || "Your account has been secured. You can sign in again.");
      }
    } catch (err) {
      if (err.code === "VERIFICATION_REQUIRED") {
        setMode("verify");
        setVerifyCode("");
        setNotice(
          err.message ||
            "Unusual login activity was detected. A verification code has been sent to your registered email address."
        );
      } else {
        setError(err.message || "Authentication failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setNotice("");
    try {
      const out = await resendVerification({ email });
      setNotice(out.message || "If verification is pending, a new code has been sent.");
    } catch (err) {
      setError(err.message || "Could not resend verification code.");
    }
  };

  const isSecurityFlow = mode === "verify" || mode === "secure";

  return (
    <ParallaxStage className="min-h-[100dvh] bg-[#F8F8F6] flex flex-col justify-center items-center px-5 py-10 safe-pt safe-pb overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 24%, rgba(252,211,77,0.14), transparent 45%)",
        }}
      />

      <div aria-hidden="true" className="hidden lg:block absolute inset-0 pointer-events-none">
        <ParallaxLayer depth={10} className="absolute bottom-[5%] left-[7%]">
          <CharacterSprite name="hauntedHouse" className="w-40 h-44 opacity-80" priority />
        </ParallaxLayer>
        <ParallaxLayer depth={14} className="absolute bottom-[6%] right-[8%]">
          <CharacterSprite name="lantern" className="w-14 h-24" animation="glow" priority />
        </ParallaxLayer>
      </div>

      <div className="relative z-10 w-full max-w-[426px] space-y-6">
        <div className="text-center space-y-2.5">
          <div className="flex items-end justify-center gap-1">
            <CharacterSprite
              name={isSecurityFlow ? "lantern" : mode === "login" ? "friendly" : "pumpkin"}
              className={isSecurityFlow ? "w-14 h-22" : "w-20 h-20"}
              animation={isSecurityFlow ? "glow" : "enter"}
              priority
            />
            {!isSecurityFlow && (
              <CharacterSprite
                name="gravestoneRip"
                className="w-20 h-24 -ml-2"
                priority
              />
            )}
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-[30px] font-semibold text-[#242424] tracking-[-0.028em] leading-[1.1]">
              {mode === "verify"
                ? "Verify it's you."
                : mode === "secure"
                  ? "Secure your account."
                  : "Everything you're working towards, in one place."}
            </h1>
            <p className="text-[14px] text-[#777777] leading-relaxed">
              {mode === "verify"
                ? "Unusual login activity detected. Enter the 6-digit code sent to your email."
                : mode === "secure"
                  ? "Enter your code to sign out all devices and optionally change your password."
                  : "Organise your goals, build your skills, manage your projects and preserve a record of every step forward."}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E8E7E3] rounded-[14px] p-7 space-y-5 shadow-[var(--shadow-depth-sm)]">
          {!isSecurityFlow && (
            <div className="grid grid-cols-2 p-1 gap-1 rounded-[9px] bg-[#F0F0ED] border border-[#E8E7E3]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`h-9 rounded-[7px] text-[13px] transition-all duration-200 cursor-pointer ${
                  mode === "login"
                    ? "bg-[#242424] text-white font-semibold shadow-sm"
                    : "text-[#5D5D59] font-medium hover:text-[#242424]"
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
                className={`h-9 rounded-[7px] text-[13px] transition-all duration-200 cursor-pointer ${
                  mode === "register"
                    ? "bg-[#242424] text-white font-semibold shadow-sm"
                    : "text-[#5D5D59] font-medium hover:text-[#242424]"
                }`}
              >
                Create account
              </button>
            </div>
          )}

          {storageMode === "offline" && (
            <div className="px-3.5 py-3 rounded-[8px] bg-[#FEF3C7] border border-[#F0D58C] text-[12.5px] text-[#5A3E0A] flex items-center justify-between gap-2">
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

          {notice && (
            <div className="px-3.5 py-3 rounded-[8px] bg-[#FEF3C7] border border-[#F0D58C] text-[12.5px] text-[#5A3E0A] leading-relaxed">
              {notice}
            </div>
          )}

          {error && (
            <div className="px-3.5 py-3 rounded-[8px] bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[12.5px] text-[var(--danger-ink)]">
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
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="nb-input"
                required
              />
            </div>

            {(mode === "login" || mode === "register") && (
              <div>
                <label className="nb-label" htmlFor="auth-password">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="nb-input"
                  required
                  minLength={6}
                />
              </div>
            )}

            {isSecurityFlow && (
              <div>
                <label className="nb-label" htmlFor="auth-code">
                  6-digit verification code
                </label>
                <input
                  id="auth-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="nb-input font-mono tracking-[0.25em] text-center text-[18px]"
                  required
                  autoFocus
                />
              </div>
            )}

            {mode === "secure" && (
              <div>
                <label className="nb-label" htmlFor="auth-new-password">
                  New password (optional, min. 8 chars)
                </label>
                <input
                  id="auth-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave blank to just sign out all sessions"
                  className="nb-input"
                  minLength={8}
                />
              </div>
            )}

            {mode === "login" && (
              <label className="flex items-center gap-2.5 text-[12.5px] text-[#5D5D59] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#D0CEC7] accent-[#242424]"
                />
                Keep me signed in on this device
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="nb-btn-primary w-full min-h-[44px]"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : mode === "register"
                    ? "Create account"
                    : mode === "verify"
                      ? "Verify & sign in"
                      : "Secure account"}
            </button>

            {mode === "verify" && (
              <div className="space-y-2.5 pt-2 border-t border-[#E8E7E3] text-center">
                <div className="flex items-center justify-center gap-4 text-[12.5px]">
                  <button
                    type="button"
                    onClick={handleResend}
                    className="font-medium text-[#5D5D59] hover:text-[#242424] underline underline-offset-2 cursor-pointer"
                  >
                    Resend code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError("");
                      setNotice("");
                    }}
                    className="font-medium text-[#5D5D59] hover:text-[#242424] cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMode("secure");
                    setError("");
                    setNotice("");
                  }}
                  className="w-full rounded-[8px] border border-[#E3C4C4] bg-[#F8EFEF] px-3 py-2 text-[12.5px] font-medium text-[#7B2F2F] hover:bg-[#F2DFDF] transition-colors cursor-pointer"
                >
                  I don&apos;t recognize these attempts — Secure my account
                </button>
              </div>
            )}

            {mode === "secure" && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("verify");
                    setError("");
                  }}
                  className="text-[12.5px] font-medium text-[#5D5D59] hover:text-[#242424] cursor-pointer"
                >
                  ← Back to verification
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </ParallaxStage>
  );
}
