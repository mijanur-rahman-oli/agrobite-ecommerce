import { useState, useEffect, useRef } from "react";
import { useAppContext } from "../context/AppContext";
import { toast } from "react-hot-toast";

// ── Constants ─────────────────────────────────────────────────────────────────
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS   = 2 * 60 * 1000;

// Matches relaxed backend Zod schema — min 6 chars only
const validateClient = (state, { name, email, password }) => {
  if (state === "register") {
    if (!name.trim())             return "Name is required.";
    if (name.trim().length < 2)   return "Name must be at least 2 characters.";
  }
  if (!email.trim())              return "Email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email.";
  if (!password)                  return "Password is required.";
  if (state === "register" && password.length < 6)
                                  return "Password must be at least 6 characters.";
  return null;
};

const Auth = () => {
  const { setShowUserLogin, setUser, api, navigate } = useAppContext();

  const [state,        setState]        = useState("login");
  const [name,         setName]         = useState("");
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [attempts,      setAttempts]      = useState(0);
  const [lockedUntil,   setLockedUntil]   = useState(null);
  const [lockCountdown, setLockCountdown] = useState(0);

  const firstFieldRef = useRef(null);
  useEffect(() => { firstFieldRef.current?.focus(); }, [state]);

  // Lockout countdown
  useEffect(() => {
    if (!lockedUntil) return;
    const id = setInterval(() => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockedUntil(null);
        setAttempts(0);
        setLockCountdown(0);
      } else {
        setLockCountdown(remaining);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  // Escape closes modal
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") setShowUserLogin(false); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [setShowUserLogin]);

  const switchState = (next) => {
    setState(next);
    setName(""); setEmail(""); setPassword(""); setShowPassword(false);
  };

  const isLocked = lockedUntil && Date.now() < lockedUntil;

  const handleFailedAttempt = (msg) => {
    const next = attempts + 1;
    setAttempts(next);
    if (next >= MAX_ATTEMPTS) {
      setLockedUntil(Date.now() + LOCKOUT_MS);
      toast.error("Too many failed attempts. Please wait 2 minutes.");
    } else {
      toast.error(msg ?? "Invalid credentials.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isLocked) return;

    const err = validateClient(state, { name, email, password });
    if (err) { toast.error(err); return; }

    setIsSubmitting(true);
    try {
      const payload =
        state === "register"
          ? { name: name.trim(), email: email.trim().toLowerCase(), password }
          : { email: email.trim().toLowerCase(), password };

      const { data } = await api.post(`/api/user/${state}`, payload);

      if (data.success) {
        toast.success(state === "register" ? "Welcome! Account created." : "Welcome back!");
        setUser(data.user);
        setShowUserLogin(false);
        navigate("/");
      } else {
        handleFailedAttempt(data.message);
      }
    } catch (err) {
      const msg = err.response?.data?.message ?? "Something went wrong.";
      if (err.response?.status === 401 || err.response?.status === 400) {
        handleFailedAttempt(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setPassword("");
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={() => setShowUserLogin(false)}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        noValidate
        autoComplete="on"
        className="flex flex-col gap-5 w-80 sm:w-[360px] rounded-2xl shadow-2xl bg-white p-8"
      >
        {/* Header */}
        <div className="text-center">
          <p id="auth-title" className="text-2xl font-bold text-gray-800">
            <span className="text-indigo-500">
              {state === "login" ? "Welcome" : "Join"}
            </span>{" "}
            {state === "login" ? "Back" : "Us"}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {state === "login"
              ? "Sign in to continue shopping"
              : "Create an account — it's free"}
          </p>
        </div>

        {/* Lockout banner */}
        {isLocked && (
          <div role="alert" className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl px-3 py-2">
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            Locked — try again in <span className="font-bold tabular-nums ml-1">{lockCountdown}s</span>
          </div>
        )}

        {/* Name (register only) */}
        {state === "register" && (
          <div className="flex flex-col gap-1">
            <label htmlFor="auth-name" className="text-sm font-medium text-gray-700">Full Name</label>
            <input
              ref={firstFieldRef}
              id="auth-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
              disabled={isLocked || isSubmitting}
              maxLength={60}
              required
              className="border border-gray-200 rounded-xl w-full px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:bg-gray-50 transition"
            />
          </div>
        )}

        {/* Email */}
        <div className="flex flex-col gap-1">
          <label htmlFor="auth-email" className="text-sm font-medium text-gray-700">Email</label>
          <input
            ref={state === "login" ? firstFieldRef : undefined}
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            disabled={isLocked || isSubmitting}
            maxLength={254}
            required
            className="border border-gray-200 rounded-xl w-full px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:bg-gray-50 transition"
          />
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1">
          <label htmlFor="auth-password" className="text-sm font-medium text-gray-700">Password</label>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={state === "register" ? "Min. 6 characters" : "••••••••"}
              autoComplete={state === "register" ? "new-password" : "current-password"}
              disabled={isLocked || isSubmitting}
              maxLength={72}
              required
              className="border border-gray-200 rounded-xl w-full px-3 py-2.5 pr-10 text-sm outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:bg-gray-50 transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              tabIndex={-1}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.477 10.477A3 3 0 0013.5 13.5M6.3 6.3A7.5 7.5 0 004.5 9c1.274 4.057 5.065 7 9.5 7a7.46 7.46 0 003.7-.977M9 3.533A9.9 9.9 0 0112 3c4.477 0 8.268 2.943 9.542 7a9.956 9.956 0 01-1.929 3.544" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
          {/* Simple hint only — no scary strength meter for users */}
          {state === "register" && (
            <p className="text-[11px] text-gray-400 mt-0.5">At least 6 characters</p>
          )}
        </div>

        {/* Switch state */}
        <p className="text-xs text-gray-500 text-center">
          {state === "register" ? (
            <>Already have an account?{" "}
              <button type="button" onClick={() => switchState("login")}
                className="text-indigo-500 font-semibold hover:underline">
                Sign in
              </button>
            </>
          ) : (
            <>Don't have an account?{" "}
              <button type="button" onClick={() => switchState("register")}
                className="text-indigo-500 font-semibold hover:underline">
                Create one
              </button>
            </>
          )}
        </p>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLocked || isSubmitting}
          className="
            bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700
            disabled:opacity-60 disabled:cursor-not-allowed
            text-white w-full py-3 rounded-xl text-sm font-bold
            flex items-center justify-center gap-2
            transition-colors duration-150 shadow-sm
          "
        >
          {isSubmitting ? (
            <>
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              {state === "register" ? "Creating account…" : "Signing in…"}
            </>
          ) : isLocked ? (
            `Locked (${lockCountdown}s)`
          ) : (
            state === "register" ? "Create Account" : "Sign In"
          )}
        </button>
      </form>
    </div>
  );
};

export default Auth;