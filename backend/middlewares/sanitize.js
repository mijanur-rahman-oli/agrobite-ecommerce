/**
 * Custom NoSQL injection sanitizer.
 *
 * express-mongo-sanitize and hpp both internally reassign req.query,
 * which throws "Cannot set property query of #<IncomingMessage> which
 * has only a getter" on Express 5 / Node 22+.
 *
 * This middleware safely sanitizes ONLY req.body by recursively
 * stripping keys that start with $ or contain dots — the two vectors
 * used in MongoDB operator injection attacks.
 *
 * req.query is never touched.
 */

const DANGEROUS_KEY = /(\$|\.)/;

const sanitize = (obj) => {
  if (!obj || typeof obj !== "object") return obj;

  for (const key of Object.keys(obj)) {
    if (DANGEROUS_KEY.test(key)) {
      delete obj[key];
    } else if (typeof obj[key] === "object" && obj[key] !== null) {
      sanitize(obj[key]); // recurse into nested objects / arrays
    }
  }
  return obj;
};

export const sanitizeBody = (req, _res, next) => {
  if (req.body) sanitize(req.body);
  next();
};