import { useState } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../../context/AppContext";

const ProductList = () => {
  const { products, fetchProducts, api } = useAppContext();

  // Track which product IDs are currently toggling — prevents double-clicks
  const [togglingIds, setTogglingIds] = useState(new Set());

  const toggleStock = async (id, newInStock) => {
    if (togglingIds.has(id)) return; // already in-flight

    setTogglingIds((prev) => new Set(prev).add(id));
    try {
      // Synced with hardened backend: PATCH /api/product/:id/stock
      const { data } = await api.patch(`/api/product/${id}/stock`, {
        inStock: newInStock,
      });

      if (data.success) {
        await fetchProducts(); // refresh source of truth from server
        toast.success(data.message ?? "Stock updated.");
      } else {
        toast.error(data.message ?? "Failed to update stock.");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ?? err.message ?? "Network error."
      );
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="w-full md:p-10 p-4">
        <h2 className="pb-4 text-lg font-semibold text-gray-800">
          All Products
          <span className="ml-2 text-sm font-normal text-gray-400">
            ({products.length})
          </span>
        </h2>

        <div className="max-w-4xl w-full rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
          {products.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">
              No products found.
            </div>
          ) : (
            <table className="md:table-auto table-fixed w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Offer Price
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    MRP
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    In Stock
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {products.map((product) => {
                  const isToggling = togglingIds.has(product._id);
                  // Cloudinary URL stored directly — no localhost prefix
                  const imageSrc = product.image?.[0] ?? "";

                  return (
                    <tr
                      key={product._id}
                      className="hover:bg-gray-50 transition-colors duration-100"
                    >
                      {/* Product name + image */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="shrink-0 w-14 h-14 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden">
                            {imageSrc ? (
                              <img
                                src={imageSrc}
                                alt={product.name}
                                className="w-full h-full object-contain p-1"
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <span className="text-gray-300 text-xs">
                                No img
                              </span>
                            )}
                          </div>
                          <span
                            className="text-sm text-gray-700 font-medium truncate max-w-[160px] md:max-w-[240px]"
                            title={product.name}
                          >
                            {product.name}
                          </span>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3">
                        <span className="inline-block text-xs font-medium bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                          {product.category}
                        </span>
                      </td>

                      {/* Offer price — BDT ৳ */}
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-sm font-semibold text-indigo-600">
                          ৳{product.offerPrice.toLocaleString("en-BD")}
                        </span>
                      </td>

                      {/* Original MRP */}
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-sm text-gray-400 line-through">
                          ৳{product.price.toLocaleString("en-BD")}
                        </span>
                      </td>

                      {/* Stock toggle */}
                      <td className="px-4 py-3">
                        <button
                          role="switch"
                          aria-checked={product.inStock}
                          aria-label={`Toggle stock for ${product.name}`}
                          disabled={isToggling}
                          onClick={() =>
                            toggleStock(product._id, !product.inStock)
                          }
                          className={`
                            relative inline-flex items-center w-11 h-6 rounded-full
                            transition-colors duration-200 focus:outline-none
                            focus-visible:ring-2 focus-visible:ring-indigo-500
                            ${product.inStock ? "bg-indigo-500" : "bg-gray-300"}
                            ${isToggling ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                          `}
                        >
                          <span
                            className={`
                              inline-block w-4 h-4 bg-white rounded-full shadow
                              transform transition-transform duration-200
                              ${product.inStock ? "translate-x-6" : "translate-x-1"}
                            `}
                          />
                          {/* Loading spinner overlay */}
                          {isToggling && (
                            <span className="absolute inset-0 flex items-center justify-center">
                              <svg
                                className="w-3.5 h-3.5 animate-spin text-white"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8v8H4z"
                                />
                              </svg>
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductList;