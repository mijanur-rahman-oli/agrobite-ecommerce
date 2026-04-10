import jwt from "jsonwebtoken";

const authUser = (req, res, next) => {
  const { token } = req.cookies;
  if (!token) {
    return res.status(401).json({ success: false, message: "Unauthorized." });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure token has expected shape
    if (!decoded?.id) {
      return res.status(401).json({ success: false, message: "Invalid token payload." });
    }

    req.userId = decoded.id; // use req.userId, not req.user, to avoid confusion
    next();
  } catch (err) {
    const message =
      err.name === "TokenExpiredError" ? "Session expired." : "Invalid token.";
    return res.status(401).json({ success: false, message });
  }
};

export default authUser;