import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import Address from "../models/address.model.js";

// ── Enrich orders — handles both old (ObjectId ref) and new (inline snapshot) ─
// Old orders have address as an ObjectId string → populate it.
// New orders have address as an embedded object → use as-is.
const enrichOrders = async (orders) => {
  return Promise.all(
    orders.map(async (order) => {
      const o = order.toObject ? order.toObject() : { ...order };

      // If address is a string/ObjectId (old format) — fetch it
      if (o.address && typeof o.address === "string") {
        try {
          const addr = await Address.findById(o.address).lean();
          o.address = addr ?? { firstName: "Unknown", street: "", city: "", state: "" };
        } catch {
          o.address = { firstName: "Unknown", street: "", city: "", state: "" };
        }
      }

      return o;
    })
  );
};

// ── Validate inline address ───────────────────────────────────────────────────
const validateAddress = (addr) => {
  if (!addr || typeof addr !== "object") return "Address is required.";
  if (!addr.firstName?.trim()) return "First name is required.";
  if (!addr.phone?.trim())     return "Phone number is required.";
  if (!addr.street?.trim())    return "Street is required.";
  if (!addr.city?.trim())      return "City is required.";
  if (!addr.state?.trim())     return "State / district is required.";
  return null;
};

// ── Place COD Order  POST /api/order/cod ─────────────────────────────────────
export const placeOrderCOD = async (req, res) => {
  try {
    const userId  = req.userId ?? null;
    const isGuest = !userId;
    const { items, address } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "No items in order." });
    }

    // ── Resolve address ───────────────────────────────────────────────────────
    let addressSnapshot;
    const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

    if (userId && typeof address === "string" && OBJECT_ID_RE.test(address)) {
      // Logged-in user sent saved address _id → fetch + snapshot
      const doc = await Address.findOne({ _id: address, userId });
      if (!doc) return res.status(404).json({ success: false, message: "Address not found." });
      addressSnapshot = {
        firstName: doc.firstName,
        lastName:  doc.lastName  ?? "",
        phone:     doc.phone     ?? "",
        street:    doc.street,
        city:      doc.city,
        state:     doc.state,
        zipcode:   doc.zipcode   ?? "",
        country:   doc.country   ?? "Bangladesh",
        email:     doc.email     ?? "",
      };
    } else {
      // Guest or inline object
      const err = validateAddress(address);
      if (err) return res.status(400).json({ success: false, message: err });
      addressSnapshot = {
        firstName: address.firstName.trim(),
        lastName:  address.lastName?.trim()  ?? "",
        phone:     address.phone.trim(),
        street:    address.street.trim(),
        city:      address.city.trim(),
        state:     address.state.trim(),
        zipcode:   address.zipcode?.trim()   ?? "",
        country:   address.country?.trim()   ?? "Bangladesh",
        email:     address.email?.trim()     ?? "",
      };
    }

    // ── Calculate amount ──────────────────────────────────────────────────────
    let amount = 0;
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) return res.status(404).json({ success: false, message: `Product not found: ${item.product}` });
      if (!product.inStock) return res.status(400).json({ success: false, message: `"${product.name}" is out of stock.` });
      amount += product.offerPrice * item.quantity;
    }
    amount = Math.round(amount * 100) / 100;

    await Order.create({
      userId, isGuest, items,
      address:     addressSnapshot,
      amount,
      paymentType: "COD",
      isPaid:      false,
    });

    return res.status(201).json({ success: true, message: "Order placed successfully! 🎉" });
  } catch (error) {
    console.error("Error in placeOrderCOD:", error);
    return res.status(500).json({ success: false, message: "Failed to place order." });
  }
};

// ── User's Orders  GET /api/order/user ───────────────────────────────────────
export const getUserOrders = async (req, res) => {
  try {
    const rawOrders = await Order.find({
      userId: req.userId,
      $or: [{ paymentType: "COD" }, { isPaid: true }],
    })
      .populate("items.product")
      .sort({ createdAt: -1 });

    const orders = await enrichOrders(rawOrders);
    return res.status(200).json({ success: true, orders });
  } catch (error) {
    console.error("Error in getUserOrders:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch orders." });
  }
};

// ── All Orders (seller)  GET /api/order/all ───────────────────────────────────
export const getAllOrders = async (req, res) => {
  try {
    const rawOrders = await Order.find({
      $or: [{ paymentType: "COD" }, { isPaid: true }],
    })
      .populate("items.product")
      .sort({ createdAt: -1 });

    const orders = await enrichOrders(rawOrders);
    return res.status(200).json({ success: true, orders });
  } catch (error) {
    console.error("Error in getAllOrders:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch orders." });
  }
};

// ── Update Order Status  PATCH /api/order/:id/status ─────────────────────────
export const updateOrderStatus = async (req, res) => {
  try {
    const { id }     = req.params;
    const { status } = req.body;

    const validStatuses = ["Order Placed", "Processing", "Shipped", "Delivered", "Cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value." });
    }

    const order = await Order.findByIdAndUpdate(id, { status }, { new: true });
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    return res.status(200).json({ success: true, message: "Order status updated.", order });
  } catch (error) {
    console.error("Error in updateOrderStatus:", error);
    return res.status(500).json({ success: false, message: "Failed to update status." });
  }
};