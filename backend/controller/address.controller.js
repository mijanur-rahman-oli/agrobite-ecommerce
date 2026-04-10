import Address from "../models/address.model.js";

// ── Add address  POST /api/address/add ───────────────────────────────────────
export const addAddress = async (req, res) => {
  try {
    const userId = req.userId;
    const { address } = req.body;

    if (!address) {
      return res.status(400).json({ success: false, message: "Address data is required." });
    }

    const {
      firstName, lastName, email,
      street, city, state, zipCode, country, phone,
    } = address;

    if (!firstName || !lastName || !email || !street || !city || !state || !zipCode || !country || !phone) {
      return res.status(400).json({ success: false, message: "All address fields are required." });
    }

    const newAddress = await Address.create({
      userId,
      firstName: firstName.trim(),
      lastName:  lastName.trim(),
      email:     email.trim().toLowerCase(),
      street:    street.trim(),
      city:      city.trim(),
      state:     state.trim(),
      zipCode:   zipCode.trim(),
      country:   country.trim(),
      phone:     phone.trim(),
    });

    // ✅ Return the new address AND the full updated list
    // This way the frontend can update both the modal and the cart summary
    const allAddresses = await Address.find({ userId }).sort({ createdAt: -1 });

    return res.status(201).json({
      success:   true,
      message:   "Address saved successfully.",
      address:   newAddress,   // the newly created one (for auto-selection)
      addresses: allAddresses, // full list (to refresh the modal list)
    });
  } catch (error) {
    console.error("Error in addAddress:", error);
    return res.status(500).json({ success: false, message: "Failed to save address." });
  }
};

// ── Get addresses  GET /api/address/get ──────────────────────────────────────
export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ userId: req.userId }).sort({ createdAt: -1 });
    return res.status(200).json({
      success:   true,
      addresses, // ✅ always an array, never undefined
    });
  } catch (error) {
    console.error("Error in getAddresses:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch addresses." });
  }
};