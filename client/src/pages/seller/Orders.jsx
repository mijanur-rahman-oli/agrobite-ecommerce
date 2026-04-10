import { useEffect, useState, useCallback } from "react";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const STATUS_COLORS = {
  "Order Placed": "bg-amber-100 text-amber-700 border-amber-200",
  "Processing":   "bg-blue-100  text-blue-700  border-blue-200",
  "Shipped":      "bg-purple-100 text-purple-700 border-purple-200",
  "Delivered":    "bg-green-100 text-green-700  border-green-200",
  "Cancelled":    "bg-red-100   text-red-700    border-red-200",
};

const STATUSES = ["Order Placed", "Processing", "Shipped", "Delivered", "Cancelled"];

const fmt = (n) =>
  `৳${Number(n).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Handles both old (populated Address doc) and new (inline snapshot)
// Old Address model used zipCode, new snapshot uses zipcode
const getAddr = (addr) => {
  if (!addr) return null;
  return {
    firstName: addr.firstName ?? "",
    lastName:  addr.lastName  ?? "",
    phone:     addr.phone     ?? "",
    street:    addr.street    ?? "",
    city:      addr.city      ?? "",
    state:     addr.state     ?? "",
    zipcode:   addr.zipcode   ?? addr.zipCode ?? "",
    country:   addr.country   ?? "",
    email:     addr.email     ?? "",
  };
};

const Orders = () => {
  const { api } = useAppContext();

  const [orders,   setOrders]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [updating, setUpdating] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/order/all");
      if (data.success) {
        setOrders(data.orders);
      } else {
        toast.error(data.message ?? "Failed to load orders.");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message ?? "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdating(orderId);
    try {
      const { data } = await api.patch(`/api/order/${orderId}/status`, { status: newStatus });
      if (data.success) {
        setOrders((prev) =>
          prev.map((o) => o._id === orderId ? { ...o, status: newStatus } : o)
        );
        toast.success(`Status updated to "${newStatus}"`);
      } else {
        toast.error(data.message ?? "Failed to update status.");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message ?? "Failed to update status.");
    } finally {
      setUpdating(null);
    }
  };

  if (loading) {
    return (
      <div className="md:p-10 p-4 space-y-4">
        <h2 className="text-lg font-bold text-gray-900">Orders List</h2>
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse flex gap-5 p-5 max-w-4xl rounded-xl border border-gray-100 bg-white">
            <div className="w-12 h-12 bg-gray-100 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2.5">
              <div className="h-3.5 bg-gray-100 rounded w-1/3" />
              <div className="h-3 bg-gray-100 rounded w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="md:p-10 p-4">
        <h2 className="text-lg font-bold text-gray-900 mb-8">Orders List</h2>
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
          <span className="text-6xl mb-4">📋</span>
          <p className="text-lg font-semibold text-gray-800">No orders yet</p>
          <p className="text-sm text-gray-400 mt-1">Customer orders will appear here.</p>
          <button onClick={fetchOrders}
            className="mt-6 px-5 py-2 text-sm font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors">
            ↻ Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="md:p-10 p-4 space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-bold text-gray-900">
          Orders
          <span className="ml-2 text-sm font-semibold text-gray-400">({orders.length})</span>
        </h2>
        <button onClick={fetchOrders}
          className="text-xs font-semibold text-gray-500 border border-gray-200 px-3 py-1.5 rounded-full hover:border-indigo-300 hover:text-indigo-600 transition-colors">
          ↻ Refresh
        </button>
      </div>

      {orders.map((order) => {
        const firstImage = order.items[0]?.product?.image?.[0] ?? "";
        const addr = getAddr(order.address);

        return (
          <div key={order._id}
            className="flex flex-col md:grid md:grid-cols-[2fr_1.5fr_1fr_1.4fr] md:items-center gap-5 p-5 max-w-4xl rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow"
          >
            {/* Col 1 — Products */}
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-center shrink-0 overflow-hidden">
                {firstImage ? (
                  <img className="w-full h-full object-contain p-1" src={firstImage}
                    alt={order.items[0]?.product?.name ?? "Product"}
                    onError={(e) => { e.currentTarget.style.display = "none"; }} />
                ) : (
                  <svg className="w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                  </svg>
                )}
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                {order.items.map((item) => (
                  <p key={item.product?._id ?? item._id} className="text-sm font-semibold text-gray-900 truncate">
                    {item.product?.name ?? "Unknown product"}
                    {item.quantity > 1 && (
                      <span className="ml-1.5 text-indigo-500 font-bold text-xs">×{item.quantity}</span>
                    )}
                  </p>
                ))}
                <p className="text-[11px] text-gray-400 mt-0.5">
                  {new Date(order.createdAt).toLocaleDateString("en-GB", {
                    day: "2-digit", month: "short", year: "numeric",
                  })}
                </p>
                {order.isGuest && (
                  <span className="text-[10px] font-semibold bg-orange-50 text-orange-500 border border-orange-100 px-1.5 py-0.5 rounded-full w-fit mt-0.5">
                    Guest Order
                  </span>
                )}
              </div>
            </div>

            {/* Col 2 — Address */}
            <div className="text-sm">
              {addr ? (
                <>
                  <p className="font-semibold text-gray-900 mb-0.5">
                    {addr.firstName} {addr.lastName}
                  </p>
                  <p className="text-gray-500 text-xs leading-relaxed">
                    {[addr.street, addr.city, addr.state, addr.zipcode, addr.country].filter(Boolean).join(", ")}
                  </p>
                  {addr.phone && <p className="text-gray-400 text-xs mt-1">📞 {addr.phone}</p>}
                  {addr.email && <p className="text-gray-400 text-xs mt-0.5">✉ {addr.email}</p>}
                </>
              ) : (
                <p className="text-gray-400 text-xs italic">No address</p>
              )}
            </div>

            {/* Col 3 — Amount */}
            <div className="flex flex-col gap-2">
              <p className="font-bold text-gray-900 text-base">{fmt(order.amount)}</p>
              <div className="flex items-center gap-1.5">
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  order.paymentType === "COD" ? "bg-amber-50 text-amber-600" : "bg-indigo-50 text-indigo-600"
                }`}>
                  {order.paymentType === "COD" ? "💵 COD" : "💳 Online"}
                </span>
                <span className={`text-[11px] font-bold ${order.isPaid ? "text-green-600" : "text-amber-500"}`}>
                  {order.isPaid ? "✓ Paid" : "Pending"}
                </span>
              </div>
            </div>

            {/* Col 4 — Status */}
            <div className="flex flex-col gap-2">
              <span className={`inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full border w-fit ${STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-600 border-gray-200"}`}>
                {order.status}
              </span>
              <select value={order.status} disabled={updating === order._id}
                onChange={(e) => handleStatusChange(order._id, e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-indigo-300 bg-white text-gray-600 disabled:opacity-50 cursor-pointer">
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {updating === order._id && (
                <p className="text-[10px] text-indigo-400 animate-pulse">Updating…</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Orders;