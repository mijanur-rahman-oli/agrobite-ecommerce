import jwt from "jsonwebtoken";

export const authSeller = (req, res, next) => {
  try {
    // ✅ reads sellerToken — set by sellerLogin controller
    const token = req.cookies?.sellerToken;

    if (!token) {
      return res.status(401).json({ success: false, message: "Seller not authenticated." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SELLER_SECRET);

    // Attach seller email to request for downstream use
    req.sellerEmail = decoded.email;

    next();
  } catch (err) {
    // Token expired or invalid
    return res.status(401).json({ success: false, message: "Seller session expired. Please log in again." });
  }
};