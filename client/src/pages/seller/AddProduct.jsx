import { useState, useCallback } from "react";
import { Navigate } from "react-router-dom";
import { assets, categories } from "../../assets/assets";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const MAX_IMAGES    = 4;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_NAME_LEN  = 120;
const MAX_DESC_LEN  = 1000;
const MAX_PRICE     = 1_000_000;

const INITIAL_STATE = {
  name: "", description: "", category: "",
  price: "", offerPrice: "",
  netWeight: "",
  status: "in_stock",
};

const validateImage = (file) => {
  if (!ALLOWED_TYPES.includes(file.type)) return `"${file.name}" must be JPEG, PNG, or WebP.`;
  if (file.size > MAX_FILE_SIZE)          return `"${file.name}" exceeds the 5 MB limit.`;
  return null;
};

const validateForm = ({ name, description, category, price, offerPrice, files }) => {
  if (!name.trim())                             return "Product name is required.";
  if (name.trim().length > MAX_NAME_LEN)        return `Name must be under ${MAX_NAME_LEN} chars.`;
  if (!description.trim())                      return "Description is required.";
  if (description.trim().length > MAX_DESC_LEN) return `Description must be under ${MAX_DESC_LEN} chars.`;
  if (!category)                                return "Please select a category.";
  const p = parseFloat(price), op = parseFloat(offerPrice);
  if (!price || isNaN(p) || p <= 0)            return "Price must be a positive number.";
  if (p > MAX_PRICE)                            return `Price cannot exceed ৳${MAX_PRICE.toLocaleString("en-BD")}.`;
  if (!offerPrice || isNaN(op) || op <= 0)     return "Offer price must be a positive number.";
  if (op > p)                                   return "Offer price cannot be higher than the MRP.";
  if (files.filter(Boolean).length === 0)       return "Please upload at least one product image.";
  return null;
};

const AddProduct = () => {
  const { isSeller, isLoadingUser, api, fetchProducts } = useAppContext();

  const [fields,       setFields]       = useState(INITIAL_STATE);
  const [files,        setFiles]        = useState(Array(MAX_IMAGES).fill(null));
  const [previews,     setPreviews]     = useState(Array(MAX_IMAGES).fill(null));
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoadingUser && !isSeller) return <Navigate to="/" replace />;

  const handleField = useCallback((e) => {
    const { name, value } = e.target;
    setFields((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleImageChange = useCallback((e, index) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImage(file);
    if (err) { toast.error(err); e.target.value = ""; return; }
    setFiles((prev)    => { const n = [...prev]; n[index] = file; return n; });
    setPreviews((prev) => {
      if (prev[index]) URL.revokeObjectURL(prev[index]);
      const n = [...prev]; n[index] = URL.createObjectURL(file); return n;
    });
    e.target.value = "";
  }, []);

  const removeImage = useCallback((index) => {
    setFiles((prev)    => { const n = [...prev]; n[index] = null; return n; });
    setPreviews((prev) => {
      if (prev[index]) URL.revokeObjectURL(prev[index]);
      const n = [...prev]; n[index] = null; return n;
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    const err = validateForm({ ...fields, files });
    if (err) { toast.error(err); return; }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name",        fields.name.trim());
      formData.append("description", fields.description.trim());
      formData.append("category",    fields.category);
      formData.append("price",       parseFloat(fields.price));
      formData.append("offerPrice",  parseFloat(fields.offerPrice));
      formData.append("netWeight",   fields.netWeight.trim());
      formData.append("status",      fields.status);
      files.filter(Boolean).forEach((file) => formData.append("image", file));

      const { data } = await api.post("/api/product/add", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (data.success) {
        toast.success(data.message ?? "Product added successfully.");
        setFields(INITIAL_STATE);
        setFiles(Array(MAX_IMAGES).fill(null));
        setPreviews((prev) => {
          prev.forEach((url) => url && URL.revokeObjectURL(url));
          return Array(MAX_IMAGES).fill(null);
        });
        await fetchProducts();
      } else {
        toast.error(data.message ?? "Failed to add product.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message ?? err.message ?? "Network error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const offerExceedsMRP =
    fields.price && fields.offerPrice &&
    parseFloat(fields.offerPrice) > parseFloat(fields.price);

  return (
    <div className="py-10 px-4 md:px-10 bg-white min-h-full">
      <h2 className="text-lg font-semibold text-gray-800 mb-6">Add New Product</h2>

      <form onSubmit={handleSubmit} noValidate className="space-y-6 max-w-lg">

        {/* Images */}
        <fieldset>
          <legend className="text-sm font-medium text-gray-700 mb-2">
            Product Images
            <span className="text-gray-400 font-normal ml-1">(up to {MAX_IMAGES}, max 5 MB · JPEG/PNG/WebP)</span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: MAX_IMAGES }).map((_, index) => (
              <div key={index} className="relative group">
                <label
                  htmlFor={`image-${index}`}
                  className="block w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 hover:border-indigo-400 cursor-pointer overflow-hidden transition-colors"
                >
                  <img
                    className="w-full h-full object-cover"
                    src={previews[index] ?? assets.upload_area}
                    alt={previews[index] ? `Preview ${index + 1}` : "Upload area"}
                  />
                  <input id={`image-${index}`} type="file" accept={ALLOWED_TYPES.join(",")}
                    onChange={(e) => handleImageChange(e, index)} className="sr-only" />
                </label>
                {previews[index] && (
                  <button type="button" onClick={() => removeImage(index)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </fieldset>

        {/* Name */}
        <div className="flex flex-col gap-1">
          <label htmlFor="name" className="text-sm font-medium text-gray-700">
            Product Name <span className="text-red-400">*</span>
          </label>
          <input id="name" name="name" type="text"
            value={fields.name} onChange={handleField}
            maxLength={MAX_NAME_LEN} placeholder="e.g. Fresh Alphonso Mangoes"
            className="outline-none py-2 px-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-sm transition" />
          <span className="text-[11px] text-gray-400 text-right">{fields.name.length}/{MAX_NAME_LEN}</span>
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1">
          <label htmlFor="description" className="text-sm font-medium text-gray-700">
            Description <span className="text-red-400">*</span>
          </label>
          <textarea id="description" name="description" rows={4}
            value={fields.description} onChange={handleField}
            maxLength={MAX_DESC_LEN} placeholder="Describe the product — freshness, origin, weight, etc."
            className="outline-none py-2 px-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none text-sm transition" />
          <span className="text-[11px] text-gray-400 text-right">{fields.description.length}/{MAX_DESC_LEN}</span>
        </div>

        {/* Category */}
        <div className="flex flex-col gap-1">
          <label htmlFor="category" className="text-sm font-medium text-gray-700">
            Category <span className="text-red-400">*</span>
          </label>
          <select id="category" name="category"
            value={fields.category} onChange={handleField}
            className="outline-none py-2 px-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-sm bg-white transition">
            <option value="">Select a category</option>
            {categories.map((cat) => (
              <option value={cat.path} key={cat.path}>{cat.path}</option>
            ))}
          </select>
        </div>

        {/* Net Weight + Status */}
        <div className="flex gap-4 flex-wrap">
          <div className="flex-1 flex flex-col gap-1 min-w-[130px]">
            <label htmlFor="netWeight" className="text-sm font-medium text-gray-700">
              Net Weight
            </label>
            <input id="netWeight" name="netWeight" type="text"
              value={fields.netWeight} onChange={handleField}
              placeholder="e.g. 500g, 1kg, 250ml"
              className="outline-none py-2 px-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-sm transition" />
          </div>
          <div className="flex-1 flex flex-col gap-1 min-w-[130px]">
            <label htmlFor="status" className="text-sm font-medium text-gray-700">
              Status
            </label>
            <select id="status" name="status"
              value={fields.status} onChange={handleField}
              className="outline-none py-2 px-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-sm bg-white transition">
              <option value="in_stock">In Stock</option>
              <option value="out_of_stock">Out of Stock</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
        </div>

        {/* Prices */}
        <div className="flex items-start gap-4 flex-wrap">
          <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
            <label htmlFor="price" className="text-sm font-medium text-gray-700">
              MRP (৳) <span className="text-red-400">*</span>
            </label>
            <input id="price" name="price" type="number"
              value={fields.price} onChange={handleField}
              min={1} max={MAX_PRICE} step="0.01" placeholder="0.00"
              className="outline-none py-2 px-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-sm transition" />
          </div>
          <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
            <label htmlFor="offerPrice" className="text-sm font-medium text-gray-700">
              Offer Price (৳) <span className="text-red-400">*</span>
            </label>
            <input id="offerPrice" name="offerPrice" type="number"
              value={fields.offerPrice} onChange={handleField}
              min={1} max={MAX_PRICE} step="0.01" placeholder="0.00"
              className="outline-none py-2 px-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-sm transition" />
            {offerExceedsMRP && (
              <p className="text-xs text-red-500">Offer price cannot exceed MRP.</p>
            )}
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting || !!offerExceedsMRP}
          className="w-full sm:w-auto px-10 py-2.5 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
              Uploading…
            </>
          ) : "Add Product"}
        </button>
      </form>
    </div>
  );
};

export default AddProduct;