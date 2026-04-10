import rateLimit from "express-rate-limit";

/**
 * Strict rate limiter for auth endpoints (login, register).
 * 10 attempts per IP per 15 minutes — only counts failed requests.
 * Imported by user.routes.js and seller.routes.js independently
 * to avoid a circular dependency with server.js.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // only count failures toward the limit
  message: {
    success: false,
    message: "Too many attempts. Please try again in 15 minutes.",
  },
});