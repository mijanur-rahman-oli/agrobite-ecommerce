import { useEffect, useState, useCallback, useRef, memo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAppContext } from "../context/AppContext";
import logoSrc from "../assets/agrobite-logo.png";

// ── Logo ───────────────────────────────────────────────────────────────────────
const Logo = memo(() => (
  <Link
    to="/"
    className="flex items-center gap-3 group focus:outline-none"
    aria-label="Agrobite homepage"
  >
    <div className="h-12 w-12 rounded-xl flex items-center justify-center shadow-lg shadow-green-100 overflow-hidden">
      <img
        src={logoSrc}
        alt="Agrobite"
        className="h-full w-full object-contain p-0.5"
      />
    </div>
    <span className="text-2xl font-bold text-gray-900 tracking-tight">
      Agro<span className="text-green-500">bite</span>
    </span>
  </Link>
));
Logo.displayName = "Logo";

// ── Search Bar ─────────────────────────────────────────────────────────────────
const SearchBar = memo(({ value, onChange, className = "" }) => {
  const { navigate } = useAppContext();

  const handleChange = useCallback(
    (e) => {
      const sanitized = e.target.value.replace(/<[^>]*>/g, "").slice(0, 100);
      onChange(sanitized);
    },
    [onChange]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" && value.trim()) navigate("/products");
    },
    [navigate, value]
  );

  return (
    <div
      className={`flex items-center gap-2 border border-gray-200 bg-gray-50
        hover:border-green-400 focus-within:border-green-500 focus-within:bg-white
        focus-within:ring-2 focus-within:ring-green-100 px-4 rounded-full
        transition-all duration-200 ${className}`}
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className="w-4 h-4 text-gray-400 shrink-0"
        aria-hidden="true"
      >
        <path
          d="M10.836 10.615 15 14.695M9.141 11.738c2.729-1.136 4.001-4.224 2.841-6.898S7.67.921 4.942 2.057C2.211 3.193.94 6.281 2.1 8.955s4.312 3.92 7.041 2.783"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <input
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        type="text"
        placeholder="Search fruits, vegetables..."
        maxLength={100}
        autoComplete="off"
        spellCheck={false}
        aria-label="Search products"
        className="py-2 w-full bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
      />
      {value && (
        <button
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
        >
          <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
            <path
              d="M3 3l10 10M13 3L3 13"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
});
SearchBar.displayName = "SearchBar";

// ── Cart Button ────────────────────────────────────────────────────────────────
const CartButton = memo(({ count, onClick }) => (
  <motion.button
    onClick={onClick}
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
    aria-label={`Shopping cart, ${count} item${count !== 1 ? "s" : ""}`}
    className="relative p-2.5 rounded-xl hover:bg-green-50 transition-colors
               focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="w-5 h-5 text-gray-700"
      aria-hidden="true"
    >
      <path
        d="M2 2h2l2.68 13.39a2 2 0 001.98 1.61h9.72a2 2 0 001.98-1.69L21 7H6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="21" r="1" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="20" cy="21" r="1" stroke="currentColor" strokeWidth="1.8" />
    </svg>
    <AnimatePresence>
      {count > 0 && (
        <motion.span
          key={count}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1
                     flex items-center justify-center text-[10px] font-bold
                     text-white bg-green-500 rounded-full shadow-sm"
          aria-hidden="true"
        >
          {count > 99 ? "99+" : count}
        </motion.span>
      )}
    </AnimatePresence>
  </motion.button>
));
CartButton.displayName = "CartButton";

// ── User Dropdown ──────────────────────────────────────────────────────────────
const UserDropdown = memo(({ user, onLogout }) => {
  // ✅ FIX: uses its own useNavigate() hook — not passed from parent context
  // This ensures navigate is always the live React Router instance,
  // never a stale closure or undefined reference from AppContext.
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  const goTo = useCallback(
    (path) => {
      setOpen(false);
      navigate(path); // ✅ direct call — never undefined
    },
    [navigate]
  );

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="User account menu"
        className="flex items-center gap-2 p-1 rounded-xl hover:bg-gray-100
                   focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500
                   transition-colors"
      >
        <div
          className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-600
                     flex items-center justify-center text-white text-sm font-semibold shadow"
        >
          {user?.name?.[0]?.toUpperCase() ?? "U"}
        </div>
        <motion.svg
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          viewBox="0 0 16 16"
          fill="none"
          className="w-3.5 h-3.5 text-gray-500 hidden sm:block"
          aria-hidden="true"
        >
          <path
            d="M4 6l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            role="menu"
            className="absolute right-0 top-12 w-48 bg-white rounded-2xl shadow-xl
                       border border-gray-100 py-2 z-50 overflow-hidden"
          >
            {/* User info header */}
            <div className="px-4 py-2.5 border-b border-gray-100">
              <p className="text-xs font-semibold text-gray-900 truncate">
                {user?.name ?? "Account"}
              </p>
              <p className="text-[11px] text-gray-400 truncate">
                {user?.email ?? ""}
              </p>
            </div>

            {/* My Orders */}
            <button
              role="menuitem"
              onClick={() => goTo("/my-orders")}
              className="w-full text-left px-4 py-2.5 text-sm text-gray-700
                         hover:bg-green-50 hover:text-green-700 transition-colors
                         flex items-center gap-2.5"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              My Orders
            </button>

            {/* Logout */}
            <button
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full text-left px-4 py-2.5 text-sm text-red-500
                         hover:bg-red-50 transition-colors flex items-center gap-2.5"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Logout
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
UserDropdown.displayName = "UserDropdown";

// ── Desktop Nav Link ───────────────────────────────────────────────────────────
// ✅ Each link has its own independent underline animation — no shared layoutId
// that causes the underline to fly across the screen between links.
const NavLink = memo(({ to, children }) => {
  const { pathname } = useLocation();
  const isActive = pathname === to;

  return (
    <Link
      to={to}
      className={`relative text-sm font-medium transition-colors duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500
        rounded px-1 pb-1
        ${isActive ? "text-green-600" : "text-gray-600 hover:text-green-600"}`}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
      <span
        className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500 rounded-full
                   transition-all duration-200 origin-left"
        style={{
          transform: isActive ? "scaleX(1)" : "scaleX(0)",
          opacity: isActive ? 1 : 0,
        }}
      />
    </Link>
  );
});
NavLink.displayName = "NavLink";

// ── Hamburger Icon ─────────────────────────────────────────────────────────────
// ✅ Two overlapping SVGs with CSS opacity crossfade — no AnimatePresence
// path-swapping which caused layout recalculation and position jumps.
const HamburgerIcon = memo(({ open }) => (
  <div className="relative w-5 h-5 shrink-0">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="absolute inset-0 w-5 h-5 text-gray-700 transition-opacity duration-200"
      style={{ opacity: open ? 0 : 1 }}
      aria-hidden="true"
    >
      <path
        d="M4 6h16M4 12h12M4 18h16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="absolute inset-0 w-5 h-5 text-gray-700 transition-opacity duration-200"
      style={{ opacity: open ? 1 : 0 }}
      aria-hidden="true"
    >
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  </div>
));
HamburgerIcon.displayName = "HamburgerIcon";

// ── Skeleton ───────────────────────────────────────────────────────────────────
const NavbarSkeleton = () => (
  <nav className="sticky top-0 z-50 flex items-center justify-between px-6 md:px-16 lg:px-24 xl:px-32 h-16 bg-white border-b border-gray-100">
    <div className="flex items-center gap-2">
      <div className="w-9 h-9 bg-gray-200 rounded-xl animate-pulse" />
      <div className="w-28 h-5 bg-gray-200 rounded animate-pulse" />
    </div>
    <div className="hidden md:flex items-center gap-3">
      <div className="w-56 h-9 bg-gray-200 rounded-full animate-pulse" />
      <div className="w-10 h-10 bg-gray-200 rounded-xl animate-pulse" />
      <div className="w-20 h-9 bg-gray-200 rounded-full animate-pulse" />
    </div>
    <div className="flex md:hidden items-center gap-2">
      <div className="w-10 h-10 bg-gray-200 rounded-xl animate-pulse" />
      <div className="w-10 h-10 bg-gray-200 rounded-xl animate-pulse" />
    </div>
  </nav>
);

// ── MAIN NAVBAR ────────────────────────────────────────────────────────────────
const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // ✅ FIX: useLocation() called here in Navbar so `pathname` is available
  // for the mobile nav link active state — was previously using window.location
  // which is not React Router-aware and doesn't trigger re-renders on navigation.
  const { pathname } = useLocation();

  const {
    user,
    setShowUserLogin,
    navigate,
    searchQuery,
    setSearchQuery,
    cartCount,
    isLoadingUser,
    logoutUser,
  } = useAppContext();

  // Shadow on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  // ✅ FIX: logoutUser must call POST /api/user/logout in AppContext
  // (the hardened backend changed logout from GET to POST).
  // Make sure AppContext.logoutUser uses: await axios.post("/api/user/logout")
  const handleLogout = useCallback(() => {
    closeMobile();
    logoutUser();
  }, [logoutUser, closeMobile]);

  if (isLoadingUser) return <NavbarSkeleton />;

  return (
    <>
      {/* Skip navigation link for screen readers */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2
                   z-[100] bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-medium"
      >
        Skip to main content
      </a>

      <nav
        role="navigation"
        aria-label="Main navigation"
        className={`sticky top-0 z-50 flex items-center justify-between
          px-6 md:px-16 lg:px-24 xl:px-32 h-16 bg-white/95 backdrop-blur-md
          border-b border-gray-100 transition-shadow duration-300
          ${scrolled ? "shadow-[0_2px_20px_rgba(0,0,0,0.08)]" : ""}`}
      >
        {/* Logo */}
        <Logo />

        {/* Desktop center links */}
        <div className="hidden md:flex items-center gap-8">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/products">All Products</NavLink>
        </div>

        {/* Desktop right section */}
        <div className="hidden md:flex items-center gap-3">
          <SearchBar
            value={searchQuery ?? ""}
            onChange={setSearchQuery}
            className="w-56 lg:w-72"
          />
          <CartButton
            count={cartCount()}
            onClick={() => navigate("/cart")}
          />
          {user ? (
            // ✅ UserDropdown uses its own useNavigate() — no onNavigate prop needed
            <UserDropdown user={user} onLogout={handleLogout} />
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowUserLogin(true)}
              className="px-5 py-2 bg-green-500 hover:bg-green-600 text-white text-sm
                         font-semibold rounded-full transition-colors shadow-md
                         shadow-green-200 focus:outline-none focus-visible:ring-2
                         focus-visible:ring-green-500"
            >
              Login
            </motion.button>
          )}
        </div>

        {/* Mobile right section */}
        <div className="flex md:hidden items-center gap-1">
          <CartButton
            count={cartCount()}
            onClick={() => navigate("/cart")}
          />
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
          >
            <HamburgerIcon open={mobileOpen} />
          </button>
        </div>
      </nav>

      {/* ── Mobile Drawer ──────────────────────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closeMobile}
              className="fixed inset-0 bg-black/25 backdrop-blur-sm z-40 md:hidden"
              aria-hidden="true"
            />

            {/* Drawer panel */}
            {/* ✅ will-change: transform isolates this layer so text inside
                doesn't reflow or shift position during the slide animation */}
            <motion.div
              id="mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              style={{ willChange: "transform" }}
              className="fixed top-0 right-0 h-full w-[80%] max-w-sm bg-white
                         z-50 md:hidden flex flex-col shadow-2xl"
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between px-6 h-16 border-b border-gray-100 shrink-0">
                <Logo />
                <button
                  onClick={closeMobile}
                  aria-label="Close menu"
                  className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-5 h-5 text-gray-600"
                    aria-hidden="true"
                  >
                    <path
                      d="M6 6l12 12M18 6L6 18"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Mobile search */}
              <div className="px-6 py-4 border-b border-gray-100 shrink-0">
                <SearchBar
                  value={searchQuery ?? ""}
                  onChange={setSearchQuery}
                  className="w-full"
                />
              </div>

              {/* Nav links */}
              {/* ✅ transform-gpu forces GPU compositing — text stays sharp
                  and doesn't shift position during the parent slide animation */}
              <nav
                className="flex flex-col px-6 py-4 gap-1 transform-gpu"
                aria-label="Mobile navigation"
              >
                {[
                  { to: "/", label: "Home" },
                  { to: "/products", label: "All Products" },
                  ...(user ? [{ to: "/my-orders", label: "My Orders" }] : []),
                ].map(({ to, label }) => {
                  // ✅ FIX: use `pathname` from useLocation() hook at top of Navbar
                  // NOT window.location.pathname — that's not React Router aware
                  // and doesn't re-render when navigation happens via <Link>
                  const isActive = pathname === to;
                  return (
                    <Link
                      key={to}
                      to={to}
                      onClick={closeMobile}
                      aria-current={isActive ? "page" : undefined}
                      className={`px-4 py-3 rounded-xl font-medium transition-colors text-sm
                        ${isActive
                          ? "bg-green-50 text-green-700"
                          : "text-gray-700 hover:bg-gray-50 hover:text-green-700"
                        }`}
                    >
                      {label}
                    </Link>
                  );
                })}
              </nav>

              {/* Auth section */}
              <div className="mt-auto px-6 py-6 border-t border-gray-100 shrink-0">
                {user ? (
                  <div className="flex flex-col gap-3">
                    {/* User info card */}
                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-xl">
                      <div
                        className="w-9 h-9 rounded-full bg-gradient-to-br from-green-400
                                   to-emerald-600 flex items-center justify-center
                                   text-white text-sm font-semibold shrink-0"
                      >
                        {user?.name?.[0]?.toUpperCase() ?? "U"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {user?.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {user?.email}
                        </p>
                      </div>
                    </div>

                    {/* Logout button */}
                    <button
                      onClick={handleLogout}
                      className="w-full py-3 text-sm font-semibold text-red-500
                                 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      closeMobile();
                      setShowUserLogin(true);
                    }}
                    className="w-full py-3 bg-green-500 hover:bg-green-600 text-white
                               font-semibold rounded-xl transition-colors shadow-lg
                               shadow-green-200"
                  >
                    Login to your account
                  </motion.button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export { Navbar };
export default Navbar;