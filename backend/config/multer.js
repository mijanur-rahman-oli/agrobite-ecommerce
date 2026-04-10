import multer from "multer";

// ── Use memoryStorage — stores file in RAM as buffer ──────────────────────────
// This is required for Cloudinary uploads via upload_stream.
// Do NOT use diskStorage here — file.buffer won't exist if you do.
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG, and WebP images are allowed."), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize:  5 * 1024 * 1024, // 5 MB per file
    files:     4,               // max 4 images per product
  },
});

export default upload;