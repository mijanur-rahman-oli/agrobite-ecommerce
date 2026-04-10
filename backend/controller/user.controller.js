import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ── Cookie config ─────────────────────────────────────────────────────────────
// sameSite: "none" + secure: true is required for cross-origin cookies.
// Frontend (agrobite.vercel.app) and backend (agrobite-backend.vercel.app)
// are different origins — "strict" or "lax" silently blocks the cookie.
const cookieOptions = {
  httpOnly: true,
  secure:   true,
  sameSite: "none",
  maxAge:   7 * 24 * 60 * 60 * 1000,
};

const clearOptions = {
  httpOnly: true,
  secure:   true,
  sameSite: "none",
};

// ── Register ──────────────────────────────────────────────────────────────────
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hashedPassword });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, cookieOptions);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: { _id: user._id, name: user.name, email: user.email, cartItems: {} },
    });
  } catch (error) {
    console.error("Error in registerUser:", error);
    return res.status(500).json({ success: false, message: "Registration failed." });
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, cookieOptions);

    const cartItems =
      user.cartItems instanceof Map
        ? Object.fromEntries(user.cartItems)
        : user.cartItems || {};

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      user: { _id: user._id, name: user.name, email: user.email, cartItems },
    });
  } catch (error) {
    console.error("Error in loginUser:", error);
    return res.status(500).json({ success: false, message: "Login failed." });
  }
};

// ── Check auth ────────────────────────────────────────────────────────────────
export const checkAuth = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const cartItems =
      user.cartItems instanceof Map
        ? Object.fromEntries(user.cartItems)
        : user.cartItems || {};

    return res.status(200).json({
      success: true,
      user: { _id: user._id, name: user.name, email: user.email, cartItems },
    });
  } catch (error) {
    console.error("Error in checkAuth:", error);
    return res.status(500).json({ success: false, message: "Auth check failed." });
  }
};

// ── Logout ────────────────────────────────────────────────────────────────────
export const logout = (_req, res) => {
  res.clearCookie("token", clearOptions);
  return res.status(200).json({ success: true, message: "Logged out successfully." });
};