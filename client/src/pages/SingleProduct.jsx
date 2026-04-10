import { useEffect, useState, useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import { Link, useParams, Navigate } from "react-router-dom";
import { assets } from "../assets/assets";
import ProductCard from "../components/ProductCard";

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

const STATUS_CONFIG = {
  in_stock:     { label: "In Stock",     dot: "bg-green-400", text: "text-green-700", bg: "bg-green-50",  border: "border-green-200" },
  out_of_stock: { label: "Out of Stock", dot: "bg-red-400",   text: "text-red-700",   bg: "bg-red-50",    border: "border-red-200"   },
  upcoming:     { label: "Upcoming",     dot: "bg-amber-400", text: "text-amber-700", bg: "bg-amber-50",  border: "border-amber-200" },
};

const SingleProduct = () => {
  const { products, navigate, addToCart, removeFromCart, cartItems } = useAppContext();
  const { id } = useParams();

  if (!id || !OBJECT_ID_RE.test(id)) return <Navigate to="/products" replace />;

  const product = useMemo(
    () => products.find((p) => p._id === id) ?? null,
    [products, id]
  );

  const [thumbnail, setThumbnail] = useState(null);

  useEffect(() => {
    setThumbnail(product?.image?.[0] ?? null);
  }, [product]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p._id !== product._id && p.category === product.category && p.inStock)
      .slice(0, 5);
  }, [products, product]);

  const qty = cartItems?.[product?._id] ?? 0;

  // ── Not found ─────────────────────────────────────────────────────────────
  if (products.length > 0 && !product) {
    return (
      <div className="mt-16 flex flex-col items-center gap-4 text-center py-24">
        <svg className="w-16 h-16 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h2 className="text-xl font-semibold text-gray-700">Product not found</h2>
        <p className="text-gray-400 text-sm">This product may have been removed or the link is incorrect.</p>
        <Link to="/products" className="mt-2 px-6 py-2.5 bg-indigo-500 text-white rounded-lg text-sm font-medium hover:bg-indigo-600 transition-colors">
          Browse Products
        </Link>
      </div>
    );
  }

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (!product) {
    return (
      <div className="mt-16 animate-pulse">
        <div className="h-4 w-72 bg-gray-200 rounded mb-8" />
        <div className="flex flex-col md:flex-row gap-16">
          <div className="flex gap-3">
            <div className="flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="w-20 h-20 rounded bg-gray-100" />
              ))}
            </div>
            <div className="w-72 h-80 rounded bg-gray-100" />
          </div>
          <div className="flex-1 space-y-4">
            <div className="h-8 w-2/3 bg-gray-200 rounded" />
            <div className="h-4 w-1/3 bg-gray-100 rounded" />
            <div className="h-6 w-1/4 bg-gray-200 rounded" />
            <div className="h-4 w-full bg-gray-100 rounded" />
            <div className="h-4 w-5/6 bg-gray-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  const handleBuyNow = () => {
    addToCart(product._id);
    navigate("/cart");
    window.scrollTo(0, 0);
  };

  const discountPct = product.price > 0
    ? Math.round(((product.price - product.offerPrice) / product.price) * 100)
    : 0;

  const status = STATUS_CONFIG[product.status] ?? STATUS_CONFIG["in_stock"];
  const canBuy = product.status !== "upcoming" && product.inStock;

  return (
    <div className="mt-10 md:mt-16 px-4 md:px-0">

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-gray-500 flex flex-wrap items-center gap-1 mb-6">
        <Link to="/" className="hover:text-indigo-500 transition-colors">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-indigo-500 transition-colors">Products</Link>
        <span>/</span>
        <Link to={`/products/${product.category.toLowerCase()}`} className="hover:text-indigo-500 transition-colors capitalize">
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-indigo-500 truncate max-w-[180px]" aria-current="page">{product.name}</span>
      </nav>

      {/* Main content */}
      <div className="flex flex-col md:flex-row gap-8 md:gap-12">

        {/* Image gallery */}
        <div className="flex gap-3 shrink-0">
          <div className="flex flex-col gap-2">
            {product.image.map((img, index) => (
              <button key={index} onClick={() => setThumbnail(img)} aria-label={`View image ${index + 1}`}
                className={`w-14 h-14 md:w-20 md:h-20 rounded-lg border-2 overflow-hidden transition-all duration-150 ${
                  thumbnail === img ? "border-indigo-500" : "border-gray-200 hover:border-gray-400"
                }`}>
                <img src={img} alt={`${product.name} view ${index + 1}`}
                  className="w-full h-full object-contain bg-gray-50" loading="lazy"
                  onError={(e) => { e.currentTarget.style.display = "none"; }} />
              </button>
            ))}
          </div>

          <div className="border-2 border-gray-100 rounded-xl overflow-hidden w-56 md:w-80 lg:w-96 flex items-center justify-center bg-gray-50">
            {thumbnail ? (
              <img src={thumbnail} alt={product.name}
                className="w-full h-full object-contain p-4 max-h-80 md:max-h-96" />
            ) : (
              <div className="w-full h-64 bg-gray-100 animate-pulse rounded" />
            )}
          </div>
        </div>

        {/* Product info */}
        <div className="flex-1 flex flex-col gap-3 md:gap-4">

          {/* Status + net weight + category */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${status.bg} ${status.text} ${status.border}`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status.dot} ${product.status === "in_stock" ? "animate-pulse" : ""}`} />
              {status.label}
            </span>
            {product.netWeight && (
              <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full font-medium">
                {product.netWeight}
              </span>
            )}
            <span className="text-xs font-medium bg-indigo-50 text-indigo-500 px-2.5 py-1 rounded-full">
              {product.category}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-semibold text-gray-800 leading-snug">
            {product.name}
          </h1>

          {/* Rating */}
          {typeof product.rating === "number" && (
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <img key={i}
                  src={i < Math.round(product.rating) ? assets.star_icon : assets.star_dull_icon}
                  alt="" aria-hidden="true" className="w-4" />
              ))}
              <p className="text-sm text-gray-500 ml-1">({product.ratingCount ?? 0} reviews)</p>
            </div>
          )}

          {/* Price */}
          <div className="mt-1">
            <p className="text-gray-400 line-through text-sm">
              MRP: ৳{product.price.toLocaleString("en-BD")}
            </p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl md:text-3xl font-bold text-indigo-600">
                ৳{product.offerPrice.toLocaleString("en-BD")}
              </p>
              {discountPct > 0 && (
                <span className="text-sm font-semibold text-green-600 bg-green-50 px-1.5 py-0.5 rounded">
                  {discountPct}% OFF
                </span>
              )}
            </div>
          </div>

          {/* Description ── whitespace-pre-wrap preserves newlines typed in textarea ── */}
          {product.description?.length > 0 && (
            <div className="mt-1">
              <p className="text-sm font-semibold text-gray-700 mb-2">About this product</p>
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                {product.description.map((desc, i) => (
                  <p key={i} className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                    {desc}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Cart actions */}
          <div className="flex items-stretch gap-3 mt-4">
            {!canBuy ? (
              <button disabled
                className="flex-1 py-3 font-medium bg-gray-100 text-gray-400 rounded-xl cursor-not-allowed text-sm">
                {product.status === "upcoming" ? "Coming Soon" : "Out of Stock"}
              </button>
            ) : qty > 0 ? (
              <>
                {/* ✅ − calls removeFromCart, + calls addToCart */}
                <div className="flex items-center border-2 border-indigo-200 rounded-xl overflow-hidden"
                  role="group" aria-label="Cart quantity">
                  <button
                    onClick={() => removeFromCart(product._id)}
                    aria-label="Decrease quantity"
                    className="px-4 py-3 text-indigo-600 hover:bg-indigo-50 transition-colors font-bold text-lg"
                  >
                    −
                  </button>
                  <span className="px-4 py-3 text-sm font-semibold tabular-nums min-w-[2.5rem] text-center">
                    {qty}
                  </span>
                  <button
                    onClick={() => addToCart(product._id)}
                    aria-label="Increase quantity"
                    className="px-4 py-3 text-indigo-600 hover:bg-indigo-50 transition-colors font-bold text-lg"
                  >
                    +
                  </button>
                </div>
                <button onClick={handleBuyNow}
                  className="flex-1 py-3 font-medium bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 active:bg-indigo-700 transition-colors text-sm">
                  Buy Now
                </button>
              </>
            ) : (
              <>
                <button onClick={() => addToCart(product._id)}
                  className="flex-1 py-3 font-medium bg-gray-100 text-gray-800 rounded-xl hover:bg-gray-200 active:bg-gray-300 transition-colors text-sm">
                  Add to Cart
                </button>
                <button onClick={handleBuyNow}
                  className="flex-1 py-3 font-medium bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 active:bg-indigo-700 transition-colors text-sm">
                  Buy Now
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="flex flex-col items-center mt-16 md:mt-20">
          <p className="text-2xl font-semibold text-gray-800">Related Products</p>
          <div className="w-16 h-0.5 bg-indigo-500 rounded-full mt-2" />

          <div className="my-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4 w-full"
            role="list" aria-label="Related products">
            {relatedProducts.map((p) => (
              <div key={p._id} role="listitem">
                <ProductCard product={p} />
              </div>
            ))}
          </div>

          <button onClick={() => { navigate("/products"); window.scrollTo(0, 0); }}
            className="px-12 py-3 font-medium bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 active:bg-indigo-700 transition-colors text-sm">
            See All Products
          </button>
        </div>
      )}
    </div>
  );
};

export default SingleProduct;