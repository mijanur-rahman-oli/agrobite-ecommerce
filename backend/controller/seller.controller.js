import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const cookieOptions = {
  httpOnly: true,
  secure:   true,
  sameSite: "none",
  maxAge:   4 * 60 * 60 * 1000,
};

const clearOptions = {
  httpOnly: true,
  secure:   true,
  sameSite: "none",
};

export const sellerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (email !== process.env.SELLER_EMAIL) {
      return res.status(401).json({ success: false, message: "Invalid credentials." });
    }

    const isMatch = await bcrypt.compare(password, process.env.SELLER_PASSWORD_HASH);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials." });
    }

    const token = jwt.sign({ email }, process.env.JWT_SELLER_SECRET, { expiresIn: "4h" });
    res.cookie("sellerToken", token, cookieOptions);

    return res.status(200).json({ success: true, message: "Seller logged in." });
  } catch (error) {
    console.error("Error in sellerLogin:", error);
    return res.status(500).json({ success: false, message: "Login failed." });
  }
};

export const sellerLogout = (_req, res) => {
  res.clearCookie("sellerToken", clearOptions);
  return res.status(200).json({ success: true, message: "Logged out." });
};

export const checkAuth = (_req, res) => {
  return res.status(200).json({ success: true });
};