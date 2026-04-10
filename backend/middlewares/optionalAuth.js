import jwt from "jsonwebtoken";

// Like authUser but never rejects — sets req.userId if valid token present,
// leaves it null for guests. Used on routes that work for both.
const optionalAuth = (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) { req.userId = null; return next(); }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id ?? null;
  } catch {
    req.userId = null; // expired or invalid — treat as guest
  }
  next();
};

export default optionalAuth;