import { assets } from "../assets/assets";
import { useAppContext } from "../context/AppContext";

const STATUS_CONFIG = {
  in_stock:     { label: "In Stock",   dot: "bg-green-400",  text: "text-green-700",  bg: "bg-green-50",  border: "border-green-200" },
  out_of_stock: { label: "Out of Stock", dot: "bg-red-400",  text: "text-red-700",    bg: "bg-red-50",    border: "border-red-200"   },
  upcoming:     { label: "Upcoming",   dot: "bg-amber-400",  text: "text-amber-700",  bg: "bg-amber-50",  border: "border-amber-200" },
};

const ProductCard = ({ product }) => {
  const { addToCart, removeFromCart, cartItems, navigate } = useAppContext();

  if (!product) return null;

  const qty = cartItems instanceof Map
    ? cartItems.get(product._id) ?? 0
    : cartItems?.[product._id] ?? 0;

  const imageSrc  = product.image?.[0] ?? "";
  const status    = STATUS_CONFIG[product.status] ?? STATUS_CONFIG["in_stock"];
  const canBuy    = product.status !== "upcoming" && product.inStock;

  const discountPct = product.price > 0
    ? Math.round(((product.price - product.offerPrice) / product.price) * 100)
    : 0;

  const handleCardClick = () => {
    navigate(`/product/${product.category.toLowerCase()}/${product._id}`);
    window.scrollTo(0, 0);
  };

  return (
    <div
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && handleCardClick()}
      aria-label={`View ${product.name}`}
      className="relative w-full bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-100 transition-all duration-200 cursor-pointer overflow-hidden flex flex-col group"
    >
      {/* ── Image area ──────────────────────────────────────────────────────── */}
      <div className="relative bg-gradient-to-b from-gray-50 to-white flex items-center justify-center h-32 sm:h-36 md:h-40 px-4 pt-4 pb-2 overflow-hidden">

        {/* Discount badge */}
        {discountPct > 0 && (
          <span className="absolute top-2 left-2 z-10 bg-green-500 text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
            {discountPct}% OFF
          </span>
        )}

        {imageSrc ? (
          <img
            className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300"
            src={imageSrc}
            alt={product.name}
            loading="lazy"
            onError={(e) => { e.currentTarget.src = assets.product_placeholder ?? ""; }}
          />
        ) : (
          <div className="h-full w-full bg-gray-100 rounded-xl animate-pulse" />
        )}
      </div>

      {/* ── Info area ────────────────────────────────────────────────────────── */}
      <div className="px-3 pb-3 pt-2 flex flex-col gap-1.5 flex-1">

        {/* Category */}
        <p className="text-[10px] font-semibold text-indigo-400 uppercase tracking-widest truncate">
          {product.category}
        </p>

        {/* Name */}
        <p className="text-gray-800 font-semibold text-xs sm:text-sm leading-tight line-clamp-2" title={product.name}>
          {product.name}
        </p>

        {/* Net weight + status row */}
        <div className="flex items-center justify-between gap-1 flex-wrap">
          {product.netWeight ? (
            <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-md font-medium">
              {product.netWeight} gm
            </span>
          ) : <span />}

          {/* Status pill */}
          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${status.bg} ${status.text} ${status.border}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status.dot} ${product.status === "in_stock" ? "animate-pulse" : ""}`} />
            {status.label}
          </span>
        </div>

        {/* Rating */}
        {typeof product.rating === "number" && (
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <img key={i}
                src={i < Math.round(product.rating) ? assets.star_icon : assets.star_dull_icon}
                alt="" aria-hidden="true" className="w-2.5" />
            ))}
            <span className="text-gray-400 text-[10px] ml-0.5">({product.ratingCount ?? 0})</span>
          </div>
        )}

        {/* Price + Cart */}
        <div className="flex items-end justify-between mt-auto pt-1.5 gap-1">
          <div className="leading-tight min-w-0">
            <p className="text-gray-900 font-bold text-sm sm:text-base truncate">
              ৳{product.offerPrice.toLocaleString("en-BD")}
            </p>
            {product.price !== product.offerPrice && (
              <p className="text-gray-400 text-[10px] line-through">
                ৳{product.price.toLocaleString("en-BD")}
              </p>
            )}
          </div>

          {/* Cart control */}
          <div className="shrink-0" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            {!canBuy ? (
              <span className={`text-[10px] font-semibold px-2 py-1 rounded-lg border ${status.bg} ${status.text} ${status.border}`}>
                {product.status === "upcoming" ? "Notify me" : "Unavailable"}
              </span>
            ) : qty === 0 ? (
              <button
                onClick={() => addToCart(product._id)}
                aria-label={`Add ${product.name} to cart`}
                className="flex items-center justify-center gap-1 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 w-14 h-7 sm:w-16 sm:h-8 rounded-xl text-white text-xs font-semibold transition-all duration-150 active:scale-95 shadow-sm shadow-indigo-200"
              >
                <img src={assets.cart_icon} alt="" aria-hidden="true" className="w-3 brightness-200" />
                Add
              </button>
            ) : (
              <div
                className="flex items-center justify-between w-16 h-7 sm:w-20 sm:h-8 bg-indigo-500 rounded-xl text-white text-xs font-semibold select-none overflow-hidden shadow-sm shadow-indigo-200"
                role="group" aria-label="Cart quantity"
              >
                <button onClick={() => removeFromCart(product._id)} aria-label="Decrease"
                  className="px-2 h-full hover:bg-indigo-600 active:bg-indigo-700 transition-colors">−</button>
                <span className="w-5 text-center tabular-nums">{qty}</span>
                <button onClick={() => addToCart(product._id)} aria-label="Increase"
                  className="px-2 h-full hover:bg-indigo-600 active:bg-indigo-700 transition-colors">+</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;