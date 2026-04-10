import Product from "../models/product.model.js";
import { v2 as cloudinary } from "cloudinary";

// ── Upload a single file buffer to Cloudinary ─────────────────────────────────
const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder: "products", resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url); // full https://res.cloudinary.com/... URL
      }
    ).end(buffer);
  });

// ── Add Product  POST /api/product/add ───────────────────────────────────────
export const addProduct = async (req, res) => {
  try {
    const { name, price, offerPrice, description, category, netWeight, status } = req.body;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "At least one image is required." });
    }

    if (!name || !price || !offerPrice || !description || !category) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    // Upload all images to Cloudinary — req.files have .buffer from memoryStorage
    const imageUrls = await Promise.all(
      req.files.map((file) => uploadToCloudinary(file.buffer))
    );

    const product = await Product.create({
      name,
      description: [description], // ✅ model expects Array
      category,
      price:      Number(price),
      offerPrice: Number(offerPrice),
      image:      imageUrls,
      netWeight:  netWeight ?? "",
      status:     status ?? "in_stock",
      inStock:    true,
    });

    return res.status(201).json({
      success: true,
      message: "Product added successfully.",
      product,
    });
  } catch (error) {
    console.error("Error in addProduct:", error);
    return res.status(500).json({ success: false, message: "Failed to add product." });
  }
};

// ── List Products  GET /api/product/list ─────────────────────────────────────
export const getProducts = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, products });
  } catch (error) {
    console.error("Error in getProducts:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch products." });
  }
};

// ── Single Product  GET /api/product/:id ─────────────────────────────────────
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }
    return res.status(200).json({ success: true, product });
  } catch (error) {
    console.error("Error in getProductById:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch product." });
  }
};

// ── Toggle Stock  PATCH /api/product/:id/stock ───────────────────────────────
export const changeStock = async (req, res) => {
  try {
    const { id }     = req.params;
    const { inStock } = req.body;

    if (typeof inStock !== "boolean") {
      return res.status(400).json({ success: false, message: "inStock must be a boolean." });
    }

    const product = await Product.findByIdAndUpdate(id, { inStock }, { new: true });
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({ success: true, message: "Stock updated.", product });
  } catch (error) {
    console.error("Error in changeStock:", error);
    return res.status(500).json({ success: false, message: "Failed to update stock." });
  }
};