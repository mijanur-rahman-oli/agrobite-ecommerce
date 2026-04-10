import { useState, useMemo, useEffect, useCallback } from "react";
import { useAppContext } from "../context/AppContext";
import { AddressModal } from "./Address";
import toast from "react-hot-toast";

const MAX_QTY      = 100;
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

const fmt = (n) =>
  `৳${Number(n).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const EMPTY_GUEST = { firstName: "", phone: "", street: "", city: "", state: "", zipcode: "", email: "" };

// ── Inline guest address form ─────────────────────────────────────────────────
const GuestForm = ({ value, onChange, errors }) => {
  const field = (name, placeholder, required = false, type = "text") => (
    <div className="flex flex-col gap-1">
      <input
        type={type}
        value={value[name]}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder={placeholder + (required ? " *" : "")}
        className={`w-full px-3 py-2 text-sm rounded-xl border outline-none transition-colors
          ${errors[name]
            ? "border-red-300 focus:border-red-400 bg-red-50"
            : "border-gray-200 focus:border-indigo-400"}`}
      />
      {errors[name] && <p className="text-[11px] text-red-500 ml-1">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        {field("firstName", "First name", true)}
        {field("phone",     "Phone number", true, "tel")}
      </div>
      {field("street",  "Street address", true)}
      <div className="grid grid-cols-2 gap-2.5">
        {field("city",  "City", true)}
        {field("state", "District / state", true)}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {field("zipcode", "Postcode")}
        {field("email",   "Email (optional)", false, "email")}
      </div>
    </div>
  );
};

// ── Main Cart component ───────────────────────────────────────────────────────
const Cart = () => {
  const {
    products, navigate,
    cartItems, removeFromCart, updateCartItem,
    totalCartAmount, cartCount, clearCart,
    user, setShowUserLogin, api,
  } = useAppContext();

  const [paymentOption,   setPaymentOption]   = useState("COD");
  const [showAddrModal,   setShowAddrModal]   = useState(false);
  const [addresses,       setAddresses]       = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [isPlacing,       setIsPlacing]       = useState(false);
  const [isLoadingAddr,   setIsLoadingAddr]   = useState(false);

  // Guest form state
  const [guestAddr,   setGuestAddr]   = useState(EMPTY_GUEST);
  const [guestErrors, setGuestErrors] = useState({});

  // ── Cart array ────────────────────────────────────────────────────────────
  const cartArray = useMemo(() => {
    if (!products.length || !cartItems) return [];
    return Object.entries(cartItems)
      .filter(([id, qty]) => OBJECT_ID_RE.test(id) && Number.isInteger(qty) && qty > 0)
      .map(([id, qty]) => {
        const p = products.find((p) => p._id === id);
        return p ? { ...p, quantity: qty } : null;
      })
      .filter(Boolean);
  }, [products, cartItems]);

  // ── Load saved addresses for logged-in users ──────────────────────────────
  const fetchAddresses = useCallback(async () => {
    if (!user) return;
    setIsLoadingAddr(true);
    try {
      const { data } = await api.get("/api/address/get");
      if (data.success) {
        setAddresses(data.addresses ?? []);
        if (data.addresses?.length > 0 && !selectedAddress) {
          setSelectedAddress(data.addresses[0]);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Could not load addresses.");
    } finally {
      setIsLoadingAddr(false);
    }
  }, [user]);

  useEffect(() => { fetchAddresses(); }, [fetchAddresses]);

  // ── Validate guest form ───────────────────────────────────────────────────
  const validateGuest = () => {
    const errs = {};
    if (!guestAddr.firstName.trim()) errs.firstName = "Required";
    if (!guestAddr.phone.trim())     errs.phone     = "Required";
    if (!guestAddr.street.trim())    errs.street    = "Required";
    if (!guestAddr.city.trim())      errs.city      = "Required";
    if (!guestAddr.state.trim())     errs.state     = "Required";
    setGuestErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Place order ───────────────────────────────────────────────────────────
  const placeOrder = async (address) => {
    if (!cartArray.length) { toast.error("Your cart is empty."); return; }

    const invalidItems = cartArray.filter(
      (item) => !OBJECT_ID_RE.test(item._id) || item.quantity < 1 || item.quantity > MAX_QTY
    );
    if (invalidItems.length) { toast.error("Some cart items are invalid. Please refresh."); return; }

    setIsPlacing(true);
    try {
      const { data } = await api.post("/api/order/cod", {
        items:       cartArray.map((i) => ({ product: i._id, quantity: i.quantity })),
        address,
        paymentType: "COD",
      });
      if (data.success) {
        toast.success(data.message ?? "Order placed! 🎉");
        clearCart();
        navigate(user ? "/my-orders" : "/");
      } else {
        toast.error(data.message ?? "Order failed.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to place order.");
    } finally {
      setIsPlacing(false);
    }
  };

  // ── Checkout button handler ───────────────────────────────────────────────
  const handleCheckout = () => {
    if (!cartArray.length) { toast.error("Your cart is empty."); return; }

    if (user) {
      // Logged-in: open address modal
      setShowAddrModal(true);
    } else {
      // Guest: validate inline form then place directly
      if (!validateGuest()) { toast.error("Please fill in your delivery details."); return; }
      placeOrder(guestAddr);
    }
  };

  // Called when logged-in user confirms address in modal
  const handleAddressConfirmed = (addr) => {
    setSelectedAddress(addr);
    setShowAddrModal(false);
    // addr._id means logged-in user selected a saved address → send id string
    placeOrder(addr._id);
  };

  const total = totalCartAmount();

  // ── Empty cart ────────────────────────────────────────────────────────────
  if (!cartArray.length) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-5 py-20 text-center px-4">
        <div className="w-24 h-24 rounded-full bg-indigo-50 flex items-center justify-center">
          <svg className="w-12 h-12 text-indigo-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.4 7h12.8M7 13L5.4 5M10 21a1 1 0 100-2 1 1 0 000 2zm7 0a1 1 0 100-2 1 1 0 000 2z" />
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">Your cart is empty</h2>
          <p className="text-gray-400 text-sm mt-1">Add some fresh items to get started</p>
        </div>
        <button onClick={() => navigate("/products")}
          className="mt-2 px-8 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-medium text-sm transition-colors">
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="py-12 max-w-6xl w-full px-4 md:px-8 mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3 flex-wrap">
            Shopping Cart
            <span className="text-base font-normal text-indigo-500 bg-indigo-50 px-3 py-0.5 rounded-full">
              {cartCount()} {cartCount() === 1 ? "item" : "items"}
            </span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">Review your items before placing the order</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">

          {/* ── Cart items ─────────────────────────────────────────────────── */}
          <div className="flex-1 space-y-3">
            <div className="hidden md:grid grid-cols-[3fr_1fr_1fr_40px] text-xs font-semibold text-gray-400 uppercase tracking-wider pb-2 border-b border-gray-100 px-4">
              <span>Product</span><span className="text-center">Qty</span>
              <span className="text-center">Subtotal</span><span />
            </div>

            {cartArray.map((product) => (
              <div key={product._id}
                className="grid grid-cols-1 md:grid-cols-[3fr_1fr_1fr_40px] items-center gap-4 bg-white border border-gray-100 rounded-2xl px-4 py-4 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all duration-200">
                <div className="flex items-center gap-4">
                  <button onClick={() => { navigate(`/product/${product.category.toLowerCase()}/${product._id}`); window.scrollTo(0, 0); }}
                    className="shrink-0 w-20 h-20 rounded-xl border border-gray-100 bg-gray-50 overflow-hidden flex items-center justify-center hover:border-indigo-200 hover:scale-105 transition-all duration-200">
                    <img src={product.image?.[0]} alt={product.name}
                      className="w-full h-full object-contain p-1" loading="lazy"
                      onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-800 text-sm truncate">{product.name}</p>
                    <p className="text-[11px] text-indigo-400 font-medium mt-0.5">{product.category}</p>
                    <p className="text-xs text-gray-400 mt-1">{fmt(product.offerPrice)} <span className="text-gray-300">each</span></p>
                    <div className="flex items-center gap-2 mt-2.5 md:hidden">
                      <button onClick={() => updateCartItem(product._id, Math.max(1, product.quantity - 1))} disabled={product.quantity <= 1}
                        className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:border-indigo-400 hover:text-indigo-500 disabled:opacity-40 transition-all">−</button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums text-gray-700">{product.quantity}</span>
                      <button onClick={() => updateCartItem(product._id, Math.min(MAX_QTY, product.quantity + 1))} disabled={product.quantity >= MAX_QTY}
                        className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:border-indigo-400 hover:text-indigo-500 disabled:opacity-40 transition-all">+</button>
                      <span className="ml-1 text-sm font-semibold text-gray-700">= {fmt(product.offerPrice * product.quantity)}</span>
                    </div>
                  </div>
                </div>

                <div className="hidden md:flex items-center justify-center gap-2">
                  <button onClick={() => updateCartItem(product._id, Math.max(1, product.quantity - 1))} disabled={product.quantity <= 1}
                    className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:border-indigo-400 hover:text-indigo-500 disabled:opacity-40 transition-all">−</button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums text-gray-700">{product.quantity}</span>
                  <button onClick={() => updateCartItem(product._id, Math.min(MAX_QTY, product.quantity + 1))} disabled={product.quantity >= MAX_QTY}
                    className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:border-indigo-400 hover:text-indigo-500 disabled:opacity-40 transition-all">+</button>
                </div>

                <p className="hidden md:block text-center font-semibold text-gray-700 text-sm">
                  {fmt(product.offerPrice * product.quantity)}
                </p>

                <button onClick={() => removeFromCart(product._id)}
                  className="hidden md:flex w-8 h-8 rounded-full hover:bg-red-50 items-center justify-center text-gray-300 hover:text-red-400 transition-all">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
                <div className="flex justify-end md:hidden -mt-2">
                  <button onClick={() => removeFromCart(product._id)}
                    className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1 transition-colors">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Remove
                  </button>
                </div>
              </div>
            ))}

            <button onClick={() => navigate("/products")}
              className="flex items-center gap-2 text-indigo-500 hover:text-indigo-700 font-medium text-sm mt-3 group transition-colors">
              <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Continue Shopping
            </button>
          </div>

          {/* ── Order summary panel ────────────────────────────────────────── */}
          <div className="w-full lg:w-[380px] shrink-0 bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-5 sticky top-6">
            <h2 className="text-lg font-bold text-gray-800">Order Summary</h2>
            <hr className="border-gray-100" />

            {/* ── LOGGED-IN: saved address picker ──────────────────────────── */}
            {user && (
              <div>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Delivery Address</p>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    {isLoadingAddr ? (
                      <div className="space-y-1.5">
                        <div className="h-3 w-36 bg-gray-100 rounded animate-pulse" />
                        <div className="h-3 w-28 bg-gray-100 rounded animate-pulse" />
                      </div>
                    ) : selectedAddress ? (
                      <>
                        <p className="text-sm font-semibold text-gray-700">{selectedAddress.firstName} {selectedAddress.lastName}</p>
                        <p className="text-xs text-gray-400 mt-0.5 leading-snug">{selectedAddress.street}, {selectedAddress.city}, {selectedAddress.state}</p>
                      </>
                    ) : (
                      <p className="text-xs text-gray-400 italic">No address selected</p>
                    )}
                  </div>
                  <button onClick={() => setShowAddrModal(true)}
                    className="shrink-0 text-xs font-semibold text-indigo-500 hover:text-indigo-700 border border-indigo-200 hover:border-indigo-400 px-2.5 py-1 rounded-lg transition-all">
                    {selectedAddress ? "Change" : "Add"}
                  </button>
                </div>
              </div>
            )}

            {/* ── GUEST: inline address form ────────────────────────────────── */}
            {!user && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Delivery Details</p>
                  <button onClick={() => setShowUserLogin(true)}
                    className="text-[11px] text-indigo-500 hover:text-indigo-700 font-medium transition-colors">
                    Sign in instead →
                  </button>
                </div>
                <GuestForm
                  value={guestAddr}
                  onChange={(name, val) => {
                    setGuestAddr((p) => ({ ...p, [name]: val }));
                    if (guestErrors[name]) setGuestErrors((p) => ({ ...p, [name]: "" }));
                  }}
                  errors={guestErrors}
                />
              </div>
            )}

            {/* Payment method */}
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Payment Method</p>
              <div className="flex gap-2">
                {[{ value: "COD", label: "Cash on Delivery" }, { value: "ONLINE", label: "Online Payment" }].map((opt) => (
                  <button key={opt.value} onClick={() => setPaymentOption(opt.value)}
                    className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-medium transition-all duration-150 ${
                      paymentOption === opt.value
                        ? "border-indigo-500 bg-indigo-50 text-indigo-600 shadow-sm"
                        : "border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50"}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* Price breakdown */}
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal ({cartCount()} items)</span>
                <span className="font-medium text-gray-700">{fmt(total)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Shipping</span>
                <span className="font-semibold text-green-500">Free</span>
              </div>
              <div className="border-t border-dashed border-gray-100 pt-3 flex justify-between text-base font-bold text-gray-800">
                <span>Total</span>
                <span className="text-indigo-600 text-lg">{fmt(total)}</span>
              </div>
            </div>

            <button onClick={handleCheckout} disabled={isPlacing}
              className="w-full py-3.5 rounded-xl font-semibold text-sm bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white flex items-center justify-center gap-2 transition-all duration-150 shadow-sm hover:shadow-md">
              {isPlacing ? (
                <>
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                  Placing Order…
                </>
              ) : paymentOption === "COD" ? "Place Order" : "Proceed to Checkout →"}
            </button>

            <p className="text-center text-[11px] text-gray-300 flex items-center justify-center gap-1">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
              </svg>
              Secure checkout · Free delivery on all orders
            </p>
          </div>
        </div>
      </div>

      <AddressModal
        isOpen={showAddrModal}
        onClose={() => setShowAddrModal(false)}
        onAddressSelected={handleAddressConfirmed}
        existingAddresses={addresses}
      />
    </>
  );
};

export default Cart;