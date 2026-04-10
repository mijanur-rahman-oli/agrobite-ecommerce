import { useState, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppContext } from "../../context/AppContext";

// ── Constants ─────────────────────────────────────────────────────────────────
const MAX_ATTEMPTS   = 5;    // lock form after this many failed attempts
const LOCKOUT_MS     = 2 * 60 * 1000; // 2 minutes client-side lockout

const SellerLogin = () => {
  const { isSeller, setIsSeller, isLoadingUser, api } = useAppContext();
  const navigate = useNavigate();

  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Client-side brute-force throttle (complements backend rate limiter)
  const [attempts,     setAttempts]     = useState(0);
  const [lockedUntil,  setLockedUntil]  = useState(null);
  const [lockCountdown, setLockCountdown] = useState(0);

  // ── If already a seller — redirect immediately ────────────────────────────
  // isLoadingUser prevents flash-redirect before auth resolves
  if (!isLoadingUser && isSeller) {
    return <Navigate to="/seller" replace />;
  }

  // ── Lockout countdown ticker ──────────────────────────────────────────────
  useEffect(() => {
    if (!lockedUntil) return;
    const interval = setInterval(() => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockedUntil(null);
        setAttempts(0);
        setLockCountdown(0);
        clearInterval(interval);
      } else {
        setLockCountdown(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockedUntil]);

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Client-side lockout check
    if (lockedUntil && Date.now() < lockedUntil) {
      toast.error(`Too many attempts. Try again in ${lockCountdown}s.`);
      return;
    }
    if (isSubmitting) return;

    // Basic trim guards — Zod validates properly on the backend
    if (!email.trim() || !password) {
      toast.error("Please fill in all fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data } = await api.post("/api/seller/login", {
        email:    email.trim().toLowerCase(),
        password,                              // never trim passwords
      });

      if (data.success) {
        setIsSeller(true);
        setAttempts(0);
        toast.success("Welcome back, Admin.");
        navigate("/seller", { replace: true });
      } else {
        handleFailedAttempt(data.message);
      }
    } catch (err) {
      // 401/403 from backend — wrong credentials
      const msg = err.response?.data?.message ?? "Login failed. Please try again.";
      handleFailedAttempt(msg);
    } finally {
      // Always clear password on submit attempt (never leave it in state)
      setPassword("");
      setIsSubmitting(false);
    }
  };

  const handleFailedAttempt = (msg) => {
    const next = attempts + 1;
    setAttempts(next);

    if (next >= MAX_ATTEMPTS) {
      const until = Date.now() + LOCKOUT_MS;
      setLockedUntil(until);
      toast.error(`Too many failed attempts. Form locked for 2 minutes.`);
    } else {
      toast.error(msg ?? "Invalid credentials.");
      if (next >= 3) {
        toast(`${MAX_ATTEMPTS - next} attempt${MAX_ATTEMPTS - next !== 1 ? "s" : ""} remaining before lockout.`, {
          icon: "⚠️",
        });
      }
    }
  };

  const isLocked = lockedUntil && Date.now() < lockedUntil;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seller-login-title"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        autoComplete="off"
        className="flex flex-col gap-5 w-80 sm:w-[360px] rounded-2xl shadow-2xl border border-gray-100 bg-white p-8"
      >
        {/* Header */}
        <div className="text-center">
          <p id="seller-login-title" className="text-2xl font-semibold text-gray-800">
            <span className="text-indigo-500">Seller</span> Login
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Restricted access — authorised personnel only
          </p>
        </div>

        {/* Lockout banner */}
        {isLocked && (
          <div
            role="alert"
            className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg px-3 py-2"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            Form locked. Try again in{" "}
            <span className="font-bold tabular-nums">{lockCountdown}s</span>
          </div>
        )}

        {/* Email */}
        <div className="flex flex-col gap-1">
          <label htmlFor="seller-email" className="text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            id="seller-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@yourdomain.com"
            autoComplete="username"
            disabled={isLocked || isSubmitting}
            maxLength={254}
            required
            className="border border-gray-200 rounded-lg w-full px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400 transition"
          />
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1">
          <label htmlFor="seller-password" className="text-sm font-medium text-gray-700">
            Password
          </label>
          <div className="relative">
            <input
              id="seller-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              disabled={isLocked || isSubmitting}
              maxLength={128}
              required
              className="border border-gray-200 rounded-lg w-full px-3 py-2 pr-10 text-sm outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400 transition"
            />
            {/* Show/hide toggle */}
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              tabIndex={-1}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9-4-9-7s4-7 9-7c1.06 0 2.08.19 3.015.535M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLocked || isSubmitting}
          className="
            bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700
            disabled:opacity-60 disabled:cursor-not-allowed
            text-white w-full py-2.5 rounded-lg text-sm font-semibold
            flex items-center justify-center gap-2
            transition-colors duration-150
          "
        >
          {isSubmitting ? (
            <>
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Verifying…
            </>
          ) : isLocked ? (
            `Locked (${lockCountdown}s)`
          ) : (
            "Login"
          )}
        </button>

        {/* Back to store */}
        <p className="text-center text-xs text-gray-400">
          Not a seller?{" "}
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-indigo-500 hover:underline"
          >
            Go to store
          </button>
        </p>
      </form>
    </div>
  );
};

export default SellerLogin;