import { useState } from "react";
import { Link, NavLink, Outlet, Navigate } from "react-router-dom";
import { assets } from "../../assets/assets";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const SIDEBAR_LINKS = [
  { name: "Add Product",   path: "/seller",              icon: assets.add_icon          },
  { name: "Product List",  path: "/seller/product-list", icon: assets.product_list_icon },
  { name: "Orders",        path: "/seller/orders",       icon: assets.order_icon        },
];

const SellerLayout = () => {
  const { isSeller, logoutSeller, isLoadingUser } = useAppContext();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // ── Guard: redirect non-sellers away before rendering anything ──────────────
  // isLoadingUser prevents a flash-redirect while auth status is still resolving
  if (!isLoadingUser && !isSeller) {
    return <Navigate to="/" replace />;
  }

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      // logoutSeller from hardened context: POSTs to /api/seller/logout,
      // clears isSeller state, and navigates to "/" — all in one place
      await logoutSeller();
      toast.success("Logged out successfully.");
    } catch {
      toast.error("Failed to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* ── Top navbar ─────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 md:px-8 border-b border-gray-200 py-3 bg-white shadow-sm z-10">
        <Link
          to="/"
          className="text-xl font-bold text-gray-800 hover:text-indigo-600 transition-colors"
          aria-label="Go to storefront"
        >
        Agrobite Seller
        </Link>

        <div className="flex items-center gap-4 text-gray-500">
          {/* Role badge — makes it clear who's logged in */}
          <span className="hidden sm:flex items-center gap-1.5 text-sm bg-indigo-50 text-indigo-600 font-medium px-3 py-1 rounded-full border border-indigo-100">
            <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" />
            Admin
          </span>

          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Logout"
            className="
              flex items-center gap-1.5 border border-gray-300 rounded-full
              text-sm px-4 py-1.5 cursor-pointer text-gray-600
              hover:border-red-300 hover:text-red-500 hover:bg-red-50
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-150
            "
          >
            {isLoggingOut ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Logging out…
              </>
            ) : (
              "Logout"
            )}
          </button>
        </div>
      </header>

      {/* ── Body: sidebar + outlet ──────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <nav
          aria-label="Seller navigation"
          className="md:w-60 w-14 border-r border-gray-200 bg-white pt-4 flex flex-col shrink-0"
        >
          {SIDEBAR_LINKS.map((item) => (
            <NavLink
              to={item.path}
              key={item.name}
              end={item.path === "/seller"}
              aria-label={item.name}
              className={({ isActive }) =>
                `flex items-center py-3 px-3 md:px-4 gap-3 rounded-r-lg mr-2 transition-all duration-150
                ${
                  isActive
                    ? "bg-indigo-50 text-indigo-600 border-r-4 border-indigo-500 font-medium"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-800 border-r-4 border-transparent"
                }`
              }
            >
              <img
                src={item.icon}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 shrink-0"
              />
              <span className="hidden md:block text-sm">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default SellerLayout;