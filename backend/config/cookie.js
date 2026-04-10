/**
 * Centralised, production-hardened cookie options.
 * httpOnly   → inaccessible to JS (XSS mitigation)
 * secure     → HTTPS only in production
 * sameSite   → CSRF mitigation
 * domain     → restrict to your domain in production
 */
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
  domain: process.env.NODE_ENV === "production" ? process.env.COOKIE_DOMAIN : undefined,
};

export const USER_TOKEN_OPTS = {
  ...cookieOptions,
  maxAge: 15 * 60 * 1000, // 15 minutes (short-lived)
};

export const SELLER_TOKEN_OPTS = {
  ...cookieOptions,
  maxAge: 4 * 60 * 60 * 1000, // 4 hours
};

export const CLEAR_COOKIE_OPTS = {
  ...cookieOptions,
  maxAge: 0,
};