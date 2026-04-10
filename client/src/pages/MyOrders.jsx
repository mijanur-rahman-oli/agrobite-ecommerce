import { useEffect, useState } from "react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const fmt = (n) =>
  `৳${Number(n).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STATUS_COLORS = {
  "Order Placed": "bg-blue-50 text-blue-600 border-blue-200",
  "Processing":   "bg-yellow-50 text-yellow-600 border-yellow-200",
  "Shipped":      "bg-purple-50 text-purple-600 border-purple-200",
  "Delivered":    "bg-green-50 text-green-600 border-green-200",
  "Cancelled":    "bg-red-50 text-red-600 border-red-200",
};

// Handles both old (populated Address doc) and new (inline snapshot)
// Old Address model used zipCode, new snapshot uses zipcode
const getAddr = (addr) => {
  if (!addr) return null;
  return {
    firstName: addr.firstName ?? "",
    lastName:  addr.lastName  ?? "",
    street:    addr.street    ?? "",
    city:      addr.city      ?? "",
    state:     addr.state     ?? "",
    zipcode:   addr.zipcode   ?? addr.zipCode ?? "",
  };
};

const MyOrders = () => {
  const { api, user } = useAppContext();

  const [orders,    setOrders]    = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get("/api/order/user");
      if (data.success) setOrders(data.orders);
      else toast.error(data.message ?? "Failed to load orders.");
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to load orders.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchOrders();
    else setIsLoading(false);
  }, [user]);

  if (isLoading) {
    return (
      <div className="mt-12 pb-16 max-w-4xl mx-auto px-4">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-8" />
        {[1, 2].map((i) => (
          <div key={i} className="border border-gray-200 rounded-2xl p-5 mb-6 space-y-4">
            <div className="h-4 w-3/4 bg-gray-100 rounded animate-pulse" />
            <div className="h-20 bg-gray-100 rounded-xl animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="mt-12 pb-16 max-w-4xl mx-auto px-4">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-10">My Orders</h1>
        <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
          <div className="w-20 h-20 rounded-full bg-indigo-50 flex items-center justify-center">
            <svg className="w-10 h-10 text-indigo-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-xl font-semibold text-gray-700">No orders yet</p>
          <p className="text-gray-400 text-sm">Your placed orders will appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-12 pb-16 max-w-4xl mx-auto px-4">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-8">My Orders</h1>

      <div className="space-y-6">
        {orders.map((order) => {
          const addr = getAddr(order.address);

          return (
            <div key={order._id} className="border border-gray-100 rounded-2xl shadow-sm overflow-hidden">

              {/* Order header */}
              <div className="bg-gray-50 px-5 py-4 flex flex-wrap gap-3 items-center justify-between border-b border-gray-100">
                <div className="space-y-0.5">
                  <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium">Order ID</p>
                  <p className="text-xs font-mono text-gray-600">{order._id}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div>
                    <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium">Date</p>
                    <p className="text-gray-600 font-medium">
                      {new Date(order.createdAt).toLocaleDateString("en-BD", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium">Payment</p>
                    <p className="text-gray-600 font-medium">{order.paymentType}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium">Total</p>
                    <p className="text-indigo-600 font-bold">{fmt(order.amount)}</p>
                  </div>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${STATUS_COLORS[order.status] ?? "bg-gray-50 text-gray-500 border-gray-200"}`}>
                    {order.status}
                  </span>
                </div>
              </div>

              {/* Order items */}
              <div className="divide-y divide-gray-50">
                {order.items.map((item, idx) => {
                  const product = item.product;
                  const imgSrc  = product?.image?.[0] ?? "";
                  return (
                    <div key={idx} className="flex items-center gap-4 px-5 py-4 bg-white hover:bg-gray-50/50 transition-colors">
                      <div className="w-16 h-16 rounded-xl border border-gray-100 bg-gray-50 overflow-hidden shrink-0 flex items-center justify-center">
                        {imgSrc ? (
                          <img src={imgSrc} alt={product?.name ?? "Product"}
                            className="w-full h-full object-contain p-1" loading="lazy"
                            onError={(e) => { e.currentTarget.style.display = "none"; }} />
                        ) : (
                          <svg className="w-6 h-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-800 text-sm truncate">{product?.name ?? "Unknown product"}</p>
                        <p className="text-xs text-indigo-400 font-medium mt-0.5">{product?.category ?? ""}</p>
                        <p className="text-xs text-gray-400 mt-1">{fmt(product?.offerPrice ?? 0)} × {item.quantity}</p>
                      </div>
                      <p className="font-bold text-gray-700 text-sm shrink-0">
                        {fmt((product?.offerPrice ?? 0) * item.quantity)}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Delivery address */}
              {addr && (
                <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-start gap-2">
                  <svg className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {[addr.firstName, addr.lastName].filter(Boolean).join(" ")}
                    {" · "}
                    {[addr.street, addr.city, addr.state, addr.zipcode].filter(Boolean).join(", ")}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyOrders;