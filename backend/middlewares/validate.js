import { z } from "zod";

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = result.error.errors.map((e) => ({
      field:   e.path.join("."),
      message: e.message,
    }));
    return res.status(400).json({ success: false, errors });
  }
  req.body = result.data;
  next();
};

// ── Schemas ───────────────────────────────────────────────────────────────────

export const registerSchema = z.object({
  name:     z.string().min(2).max(60).trim(),
  email:    z.string().email().toLowerCase().trim(),
  // Relaxed: min 6 chars, max 72 (bcrypt limit) — no complexity requirements
  password: z.string().min(6, "Password must be at least 6 characters.").max(72),
});

export const loginSchema = z.object({
  email:    z.string().email().toLowerCase().trim(),
  password: z.string().min(1),
});

export const addAddressSchema = z.object({
  firstName: z.string().min(1).max(50).trim(),
  lastName:  z.string().min(1).max(50).trim(),
  email:     z.string().email().toLowerCase().trim(),
  street:    z.string().min(1).max(200).trim(),
  city:      z.string().min(1).max(100).trim(),
  state:     z.string().min(1).max(100).trim(),
  zipCode:   z.string().regex(/^\d{4,10}$/, "Enter a valid postal code."),
  country:   z.string().min(1).max(100).trim(),
  phone:     z.string().regex(/^\+?[0-9]{10,15}$/, "Enter a valid phone number."),
});

export const placeOrderSchema = z.object({
  items: z
    .array(
      z.object({
        product:  z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID."),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1)
    .max(50),
  address:     z.string().regex(/^[a-f\d]{24}$/i, "Invalid address ID."),
  paymentType: z.enum(["COD", "ONLINE"]),
});

export const updateCartSchema = z.object({
  cartItems: z
    .record(
      z.string().regex(/^[a-f\d]{24}$/i),
      z.number().int().min(0).max(100)
    )
    .refine((obj) => Object.keys(obj).length <= 200, "Cart too large."),
});