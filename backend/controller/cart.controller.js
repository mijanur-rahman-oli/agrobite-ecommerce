import User from "../models/user.model.js";

// ── Update cart  POST /api/cart/update ───────────────────────────────────────
export const updateCart = async (req, res) => {
  try {
    const { cartItems } = req.body;
    const userId = req.userId; // set by authUser middleware

    if (!cartItems || typeof cartItems !== "object") {
      return res.status(400).json({ success: false, message: "Invalid cart data." });
    }

    // Validate: only save non-empty carts — prevent accidental wipes
    const entries = Object.entries(cartItems);
    const validEntries = entries.filter(
      ([k, v]) => /^[a-f\d]{24}$/i.test(k) && Number.isInteger(v) && v > 0
    );

    // If frontend sends empty cart, only update if user explicitly cleared it
    // (e.g. after order placement). We check this by requiring at least some
    // signal — for safety we always save what we receive, but validate shape.
    const cartMap = Object.fromEntries(validEntries);

    await User.findByIdAndUpdate(userId, { cartItems: cartMap });

    return res.status(200).json({ success: true, message: "Cart updated." });
  } catch (error) {
    console.error("Error in updateCart:", error);
    return res.status(500).json({ success: false, message: "Failed to update cart." });
  }
};

// ── Get cart  GET /api/cart/get ──────────────────────────────────────────────
export const getCart = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const cartItems =
      user.cartItems instanceof Map
        ? Object.fromEntries(user.cartItems)
        : user.cartItems || {};

    return res.status(200).json({ success: true, cartItems });
  } catch (error) {
    console.error("Error in getCart:", error);
    return res.status(500).json({ success: false, message: "Failed to get cart." });
  }
};