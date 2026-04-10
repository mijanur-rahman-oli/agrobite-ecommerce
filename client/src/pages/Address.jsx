import { useState, useCallback, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";

// ── Constants ─────────────────────────────────────────────────────────────────
const EMPTY_FORM = {
  firstName: "", lastName:  "",
  email:     "", street:    "",
  city:      "", state:     "",
  zipCode:   "", country:   "Bangladesh",
  phone:     "",
};

const LIMITS = {
  firstName: 50, lastName: 50, email: 254,
  street: 200,   city: 100,    state: 100,
  zipCode: 10,   country: 100, phone: 15,
};

const validateForm = (f) => {
  if (!f.firstName.trim())                          return "First name is required.";
  if (!f.lastName.trim())                           return "Last name is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return "Enter a valid email address.";
  if (!f.street.trim())                             return "Street address is required.";
  if (!f.city.trim())                               return "City is required.";
  if (!f.state.trim())                              return "State / Division is required.";
  if (!/^\d{4,10}$/.test(f.zipCode.trim()))         return "Enter a valid ZIP code (4–10 digits).";
  if (!f.country.trim())                            return "Country is required.";
  if (!/^\+?[0-9]{10,15}$/.test(f.phone.trim()))   return "Enter a valid phone number (10–15 digits).";
  return null;
};

// ── Reusable field ────────────────────────────────────────────────────────────
const Field = ({ label, name, type = "text", value, onChange, placeholder, required, colSpan2 }) => (
  <div className={colSpan2 ? "col-span-2" : ""}>
    <label htmlFor={`a-${name}`} className="block text-xs font-semibold text-gray-500 mb-1">
      {label}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
    <input
      id={`a-${name}`} type={type} name={name}
      value={value} onChange={onChange}
      maxLength={LIMITS[name]} placeholder={placeholder ?? ""}
      required={required}
      autoComplete={
        name === "firstName" ? "given-name"     :
        name === "lastName"  ? "family-name"    :
        name === "email"     ? "email"          :
        name === "phone"     ? "tel"            :
        name === "street"    ? "street-address" :
        name === "city"      ? "address-level2" :
        name === "state"     ? "address-level1" :
        name === "zipCode"   ? "postal-code"    :
        name === "country"   ? "country-name"   : "off"
      }
      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg outline-none
        focus:ring-2 focus:ring-indigo-400 focus:border-transparent
        placeholder:text-gray-300 transition-all"
    />
  </div>
);

// ── Address Form ──────────────────────────────────────────────────────────────
const AddressForm = ({ onSuccess, compact = false }) => {
  const { api } = useAppContext();
  const [form,         setForm]         = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    const err = validateForm(form);
    if (err) { toast.error(err); return; }

    setIsSubmitting(true);
    try {
      const { data } = await api.post("/api/address/add", { address: form });
      if (data.success) {
        toast.success(data.message ?? "Address saved!");
        // ✅ Pass back both the new address and the full updated list
        // onSuccess receives: { address: newAddr, addresses: allAddrs }
        onSuccess?.({
          address:   data.address,
          addresses: data.addresses ?? [data.address],
        });
        setForm(EMPTY_FORM);
      } else {
        toast.error(data.message ?? "Failed to save address.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Network error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={`grid grid-cols-2 gap-3 ${compact ? "text-sm" : ""}`}>
      <Field label="First Name" name="firstName" value={form.firstName} onChange={handleChange} required />
      <Field label="Last Name"  name="lastName"  value={form.lastName}  onChange={handleChange} required />
      <Field label="Email"    name="email" type="email" value={form.email}   onChange={handleChange} placeholder="you@example.com"  required colSpan2 />
      <Field label="Phone"    name="phone" type="tel"   value={form.phone}   onChange={handleChange} placeholder="+8801XXXXXXXXX"    required colSpan2 />
      <Field label="Street Address" name="street" value={form.street} onChange={handleChange} placeholder="House, Road, Area" required colSpan2 />
      <Field label="City"     name="city"    value={form.city}    onChange={handleChange} required />
      <Field label="Division" name="state"   value={form.state}   onChange={handleChange} required />
      <Field label="ZIP Code" name="zipCode" value={form.zipCode} onChange={handleChange} placeholder="1200" required />
      <Field label="Country"  name="country" value={form.country} onChange={handleChange} required />

      <div className="col-span-2 pt-1">
        <button
          type="submit" disabled={isSubmitting}
          className="w-full py-2.5 rounded-xl font-semibold text-sm
            bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700
            disabled:opacity-60 disabled:cursor-not-allowed
            text-white flex items-center justify-center gap-2 transition-colors"
        >
          {isSubmitting ? (
            <>
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
              Saving…
            </>
          ) : "Save Address"}
        </button>
      </div>
    </form>
  );
};

// ── AddressModal ──────────────────────────────────────────────────────────────
export const AddressModal = ({ isOpen, onClose, onAddressSelected, existingAddresses = [] }) => {
  // ✅ Sync internal addresses state when existingAddresses prop changes
  // (e.g. when Cart fetches addresses after modal is already mounted)
  const [addresses, setAddresses] = useState(existingAddresses);
  const [selected,  setSelected]  = useState(existingAddresses[0] ?? null);

  // ✅ tab derives from addresses length — not frozen at mount time
  const [tab, setTab] = useState(existingAddresses.length > 0 ? "select" : "new");

  // Sync when parent passes updated list (e.g. after fetch completes)
  useEffect(() => {
    if (!isOpen) return;
    setAddresses(existingAddresses);
    if (existingAddresses.length > 0) {
      setTab("select");
      setSelected((prev) => prev ?? existingAddresses[0]);
    } else {
      setTab("new");
    }
  }, [existingAddresses, isOpen]);

  if (!isOpen) return null;

  // ✅ Fixed: receives { address, addresses } from AddressForm
  // Updates the full list and auto-selects the new address, then switches to select tab
  const handleNewAddress = ({ address, addresses: updatedList }) => {
    setAddresses(updatedList);           // full refreshed list from server
    setSelected(address);                // auto-select the newly added one
    setTab("select");                    // switch back to the list
  };

  const handleConfirm = () => {
    if (!selected) { toast.error("Please select or add an address."); return; }
    onAddressSelected(selected);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog" aria-modal="true" aria-labelledby="addr-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
        style={{ animation: "addrSlideUp .22s ease" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
          <div>
            <h3 id="addr-modal-title" className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-500">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
              </span>
              Delivery Address
            </h3>
            <p className="text-xs text-gray-400 mt-0.5 ml-10">Where should we deliver your order?</p>
          </div>
          <button onClick={onClose} aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50/50">
          {[
            { id: "select", label: "Saved Addresses" },
            { id: "new",    label: "Add New Address"  },
          ].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${
                tab === t.id
                  ? "border-indigo-500 text-indigo-600 bg-white"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}>
              {t.label}
              {t.id === "select" && addresses.length > 0 && (
                <span className="ml-1.5 text-[10px] bg-indigo-100 text-indigo-600 rounded-full px-1.5 py-0.5 font-semibold">
                  {addresses.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="px-6 py-5 max-h-[55vh] overflow-y-auto">
          {tab === "select" && (
            <div className="space-y-2.5">
              {addresses.length === 0 ? (
                <div className="py-10 text-center">
                  <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
                    <svg className="w-7 h-7 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round"
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                    </svg>
                  </div>
                  <p className="text-gray-500 font-medium text-sm">No saved addresses</p>
                  <p className="text-gray-400 text-xs mt-1">Add a new address to continue</p>
                  <button onClick={() => setTab("new")}
                    className="mt-4 px-5 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors">
                    Add Address →
                  </button>
                </div>
              ) : (
                // ✅ addresses is always an array here — no more .map() crash
                addresses.map((addr) => (
                  <button key={addr._id} onClick={() => setSelected(addr)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-150 ${
                      selected?._id === addr._id
                        ? "border-indigo-500 bg-indigo-50/50 shadow-sm"
                        : "border-gray-100 hover:border-indigo-200 bg-white hover:shadow-sm"
                    }`}>
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center transition-all ${
                        selected?._id === addr._id ? "border-indigo-500 bg-indigo-500" : "border-gray-300"
                      }`}>
                        {selected?._id === addr._id && (
                          <div className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-800 text-sm">
                          {addr.firstName} {addr.lastName}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                          {addr.street}, {addr.city}, {addr.state} {addr.zipCode}<br />{addr.country}
                        </p>
                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                          <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round"
                              d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                          </svg>
                          {addr.phone}
                        </p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {tab === "new" && (
            <AddressForm onSuccess={handleNewAddress} compact />
          )}
        </div>

        {/* Confirm footer */}
        {tab === "select" && addresses.length > 0 && (
          <div className="px-6 pb-5 pt-3 border-t border-gray-100 bg-gray-50/50">
            <button
              onClick={handleConfirm}
              disabled={!selected}
              className="w-full py-3 rounded-xl font-semibold text-sm
                bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700
                disabled:opacity-50 disabled:cursor-not-allowed
                text-white transition-colors shadow-sm hover:shadow-md"
            >
              Confirm & Proceed to Payment
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes addrSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

// ── Standalone /add-address page ──────────────────────────────────────────────
const Address = () => {
  const { user, navigate, isLoadingUser } = useAppContext();
  if (!isLoadingUser && !user) return <Navigate to="/cart" replace />;

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold">Add Delivery Address</h1>
              <p className="text-indigo-200 text-xs mt-0.5">Saved for future orders</p>
            </div>
          </div>
        </div>
        <div className="p-6">
          <AddressForm onSuccess={() => navigate("/cart")} />
        </div>
      </div>
    </div>
  );
};

export default Address;