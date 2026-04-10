import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

// ── Constants ─────────────────────────────────────────────────────────────────
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;
const TAX_RATE     = 0.02;
const fmt = (n) =>
  `৳${Number(n).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const EMPTY_FORM = {
  firstName: "", lastName: "", email: "",
  street: "", city: "", state: "",
  zipCode: "", country: "Bangladesh", phone: "",
};

const validateAddress = (f) => {
  if (!f.firstName.trim())                           return "First name is required.";
  if (!f.lastName.trim())                            return "Last name is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email))  return "Enter a valid email.";
  if (!f.street.trim())                              return "Street is required.";
  if (!f.city.trim())                                return "City is required.";
  if (!f.state.trim())                               return "District/State is required.";
  if (!/^\d{4,10}$/.test(f.zipCode))                 return "Enter a valid postal code.";
  if (!f.country.trim())                             return "Country is required.";
  if (!/^\+?[0-9]{10,15}$/.test(f.phone.replace(/\s/g, "")))
                                                     return "Enter a valid phone number.";
  return null;
};

// ── Stepper indicator ─────────────────────────────────────────────────────────
const Step = ({ n, label, active, done }) => (
  <div className="flex flex-col items-center gap-1">
    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
      done  ? "bg-green-500 text-white" :
      active ? "bg-indigo-500 text-white ring-4 ring-indigo-100" :
               "bg-gray-100 text-gray-400"
    }`}>
      {done ? (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : n}
    </div>
    <span className={`text-[10px] font-medium ${active ? "text-indigo-600" : "text-gray-400"}`}>
      {label}
    </span>
  </div>
);

// ── Main modal ────────────────────────────────────────────────────────────────
const OrderConfirmModal = ({ isOpen, onClose, cartArray, paymentOption, onOrderPlaced }) => {
  const { api, totalCartAmount, cartCount } = useAppContext();

  const [step,            setStep]            = useState(1); // 1=address, 2=confirm
  const [addresses,       setAddresses]       = useState([]);
  const [selectedAddr,    setSelectedAddr]    = useState(null);
  const [isLoadingAddr,   setIsLoadingAddr]   = useState(false);
  const [showAddForm,     setShowAddForm]     = useState(false);
  const [form,            setForm]            = useState(EMPTY_FORM);
  const [isSavingAddr,    setIsSavingAddr]    = useState(false);
  const [isPlacing,       setIsPlacing]       = useState(false);

  const subtotal = totalCartAmount();
  const tax      = Math.round(subtotal * TAX_RATE * 100) / 100;
  const total    = Math.round((subtotal + tax) * 100) / 100;

  // ── Fetch existing addresses ──────────────────────────────────────────────
  const fetchAddresses = useCallback(async () => {
    setIsLoadingAddr(true);
    try {
      const { data } = await api.get("/api/address/get");
      if (data.success) {
        setAddresses(data.addresses);
        if (data.addresses.length > 0) setSelectedAddr(data.addresses[0]);
        else setShowAddForm(true); // no addresses yet — show form immediately
      }
    } catch {
      toast.error("Could not load addresses.");
    } finally {
      setIsLoadingAddr(false);
    }
  }, [api]);

  useEffect(() => {
    if (isOpen) { setStep(1); setShowAddForm(false); setForm(EMPTY_FORM); fetchAddresses(); }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [isOpen, onClose]);

  // ── Save new address ──────────────────────────────────────────────────────
  const handleSaveAddress = async (e) => {
    e.preventDefault();
    const err = validateAddress(form);
    if (err) { toast.error(err); return; }
    if (isSavingAddr) return;
    setIsSavingAddr(true);
    try {
      const { data } = await api.post("/api/address/add", { address: form });
      if (data.success) {
        toast.success("Address saved.");
        await fetchAddresses();
        // Select the newly added address (last in list)
        setShowAddForm(false);
        setForm(EMPTY_FORM);
      } else {
        toast.error(data.message ?? "Failed to save address.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Network error.");
    } finally {
      setIsSavingAddr(false);
    }
  };

  // ── Place order ───────────────────────────────────────────────────────────
  const handlePlaceOrder = async () => {
    if (!selectedAddr || !OBJECT_ID_RE.test(selectedAddr._id)) {
      toast.error("Please select a valid delivery address.");
      return;
    }
    if (isPlacing) return;
    setIsPlacing(true);
    try {
      const { data } = await api.post("/api/order/cod", {
        items:       cartArray.map((i) => ({ product: i._id, quantity: i.quantity })),
        address:     selectedAddr._id,
        paymentType: "COD",
      });
      if (data.success) {
        onOrderPlaced();
      } else {
        toast.error(data.message ?? "Order failed.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to place order.");
    } finally {
      setIsPlacing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="px-6 pt-6 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 id="modal-title" className="text-xl font-bold text-gray-800">
              {step === 1 ? "Delivery Address" : "Confirm Order"}
            </h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Step indicator */}
          <div className="flex items-center justify-center gap-4">
            <Step n={1} label="Address" active={step === 1} done={step > 1} />
            <div className={`flex-1 h-px max-w-[60px] transition-colors duration-500 ${step > 1 ? "bg-green-400" : "bg-gray-200"}`} />
            <Step n={2} label="Confirm" active={step === 2} done={false} />
          </div>
        </div>

        {/* ── Scrollable body ─────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* ── STEP 1: Address ──────────────────────────────────────────── */}
          {step === 1 && (
            <>
              {/* Loading */}
              {isLoadingAddr && (
                <div className="space-y-3">
                  {[1,2].map((i) => (
                    <div key={i} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
                  ))}
                </div>
              )}

              {/* Saved addresses */}
              {!isLoadingAddr && addresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Saved Addresses</p>
                  {addresses.map((addr) => (
                    <button
                      key={addr._id}
                      onClick={() => { setSelectedAddr(addr); setShowAddForm(false); }}
                      className={`w-full text-left rounded-xl border-2 px-4 py-3 transition-all duration-150 ${
                        selectedAddr?._id === addr._id
                          ? "border-indigo-500 bg-indigo-50"
                          : "border-gray-100 hover:border-gray-300 bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className={`text-sm font-semibold ${selectedAddr?._id === addr._id ? "text-indigo-700" : "text-gray-700"}`}>
                            {addr.firstName} {addr.lastName}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                            {addr.street}, {addr.city}, {addr.state} {addr.zipCode}
                            <br />{addr.country} · {addr.phone}
                          </p>
                        </div>
                        {selectedAddr?._id === addr._id && (
                          <span className="shrink-0 w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center mt-0.5">
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Toggle new address form */}
              {!isLoadingAddr && (
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="flex items-center gap-2 text-indigo-500 hover:text-indigo-700 text-sm font-semibold transition-colors"
                >
                  <span className={`w-5 h-5 rounded-full border-2 border-indigo-400 flex items-center justify-center text-indigo-500 transition-transform duration-200 ${showAddForm ? "rotate-45" : ""}`}>
                    +
                  </span>
                  {showAddForm ? "Cancel" : "Add new address"}
                </button>
              )}

              {/* Inline address form */}
              {showAddForm && (
                <form
                  onSubmit={handleSaveAddress}
                  noValidate
                  className="bg-gray-50 rounded-2xl p-4 space-y-3 border border-gray-100"
                >
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">New Address</p>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { name: "firstName", label: "First Name", col: 1 },
                      { name: "lastName",  label: "Last Name",  col: 1 },
                    ].map(({ name, label }) => (
                      <div key={name}>
                        <label className="text-xs font-medium text-gray-500 mb-1 block">{label}</label>
                        <input
                          type="text"
                          name={name}
                          value={form[name]}
                          onChange={(e) => setForm((p) => ({ ...p, [name]: e.target.value }))}
                          maxLength={50}
                          required
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-white transition"
                        />
                      </div>
                    ))}
                  </div>

                  {[
                    { name: "email",  label: "Email",  type: "email",  span: 2 },
                    { name: "street", label: "Street", type: "text",   span: 2 },
                    { name: "city",   label: "City",   type: "text",   span: 1 },
                    { name: "state",  label: "District / Division", type: "text", span: 1 },
                    { name: "zipCode",  label: "Postal Code", type: "text", span: 1 },
                    { name: "country",  label: "Country",     type: "text", span: 1 },
                    { name: "phone",    label: "Phone (+88...)", type: "tel", span: 2 },
                  ].map(({ name, label, type, span }) => (
                    <div key={name} className={span === 2 ? "" : "grid-cols-1"}>
                      <label className="text-xs font-medium text-gray-500 mb-1 block">{label}</label>
                      <input
                        type={type}
                        name={name}
                        value={form[name]}
                        onChange={(e) => setForm((p) => ({ ...p, [name]: e.target.value }))}
                        maxLength={name === "phone" ? 15 : 100}
                        required
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-white transition"
                      />
                    </div>
                  ))}

                  <button
                    type="submit"
                    disabled={isSavingAddr}
                    className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-60 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    {isSavingAddr ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                        </svg>
                        Saving…
                      </>
                    ) : "Save Address"}
                  </button>
                </form>
              )}
            </>
          )}

          {/* ── STEP 2: Confirm ──────────────────────────────────────────── */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Selected address summary */}
              <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4">
                <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-2">
                  Delivering To
                </p>
                <p className="text-sm font-bold text-indigo-800">
                  {selectedAddr?.firstName} {selectedAddr?.lastName}
                </p>
                <p className="text-xs text-indigo-600 mt-0.5 leading-relaxed">
                  {selectedAddr?.street}, {selectedAddr?.city}, {selectedAddr?.state} {selectedAddr?.zipCode}
                  <br />{selectedAddr?.country} · {selectedAddr?.phone}
                </p>
              </div>

              {/* Order items */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Order Items ({cartCount()})
                </p>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {cartArray.map((item) => (
                    <div key={item._id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2">
                      <div className="w-10 h-10 rounded-lg bg-white border border-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                        <img src={item.image?.[0]} alt={item.name} className="w-full h-full object-contain p-0.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-700 truncate">{item.name}</p>
                        <p className="text-[11px] text-gray-400">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-xs font-bold text-indigo-600 shrink-0">
                        {fmt(item.offerPrice * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price breakdown */}
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-medium text-gray-700">{fmt(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Shipping</span>
                  <span className="font-semibold text-green-500">Free</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Tax (2%)</span>
                  <span className="font-medium text-gray-700">{fmt(tax)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Payment</span>
                  <span className="font-medium text-gray-700">
                    {paymentOption === "COD" ? "Cash on Delivery" : "Online Payment"}
                  </span>
                </div>
                <div className="border-t border-dashed border-gray-200 pt-2 flex justify-between font-bold text-gray-800">
                  <span>Total</span>
                  <span className="text-indigo-600 text-base">{fmt(total)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer actions ───────────────────────────────────────────────── */}
        <div className="px-6 pb-6 pt-4 border-t border-gray-100 flex gap-3">
          {step === 1 ? (
            <>
              <button
                onClick={onClose}
                className="flex-1 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!selectedAddr) { toast.error("Please select or add a delivery address."); return; }
                  setStep(2);
                }}
                className="flex-1 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm hover:shadow-md"
              >
                Continue →
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setStep(1)}
                className="flex-1 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back
              </button>
              <button
                onClick={handlePlaceOrder}
                disabled={isPlacing}
                className="flex-1 py-3 bg-green-500 hover:bg-green-600 active:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition-colors shadow-sm hover:shadow-md flex items-center justify-center gap-2"
              >
                {isPlacing ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                    </svg>
                    Placing…
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    Confirm Order
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmModal;