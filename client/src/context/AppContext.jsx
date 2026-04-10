import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axios from "axios";

// ── Axios instance ────────────────────────────────────────────────────────────
const api = axios.create({
  baseURL:         import.meta.env.VITE_BACKEND_URL,
  withCredentials: true,
  timeout:         15_000,
  headers:         { "Content-Type": "application/json" },
});

// ── Helpers ───────────────────────────────────────────────────────────────────
const ID_RE = /^[a-f\d]{24}$/i;

const normaliseCart = (raw) => {
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([k, v]) => ID_RE.test(k) && Number.isInteger(v) && v > 0
    )
  );
};

const getErrorMessage = (err) =>
  err.response?.data?.message ?? err.message ?? "Something went wrong.";

// ── Context ───────────────────────────────────────────────────────────────────
export const AppContext = createContext(null);

export const AppContextProvider = ({ children }) => {
  const navigate = useNavigate();

  const [user,          setUser]          = useState(null);
  const [isSeller,      setIsSeller]      = useState(false);
  const [showUserLogin, setShowUserLogin] = useState(false);
  const [products,      setProducts]      = useState([]);
  const [cartItems,     setCartItems]     = useState({});
  const [searchQuery,   setSearchQuery]   = useState("");
  const [isLoadingUser, setIsLoadingUser] = useState(true);

  const cartSyncTimer = useRef(null);
  const wasLoggedIn   = useRef(false);
  const isHydrating   = useRef(false);
  const isHydrated    = useRef(false);

  // ── Axios interceptor ─────────────────────────────────────────────────────
  useEffect(() => {
    const id = api.interceptors.response.use(
      (res) => res,
      (err) => {
        const url       = err.config?.url ?? "";
        const isAuthUrl = url.includes("/is-auth") || url.includes("/logout");
        if (err.response?.status === 401 && wasLoggedIn.current && !isAuthUrl) {
          setUser(null);
          setCartItems({});
          setIsSeller(false);
          wasLoggedIn.current = false;
          isHydrated.current  = false;
          isHydrating.current = false;
          toast.error("Session expired. Please sign in again.");
          navigate("/");
        }
        return Promise.reject(err);
      }
    );
    return () => api.interceptors.response.eject(id);
  }, [navigate]);

  // ── Fetch seller ──────────────────────────────────────────────────────────
  const fetchSeller = useCallback(async () => {
    try {
      const { data } = await api.get("/api/seller/is-auth");
      setIsSeller(!!data.success);
    } catch { setIsSeller(false); }
  }, []);

  // ── Fetch user ────────────────────────────────────────────────────────────
  const fetchUser = useCallback(async () => {
    setIsLoadingUser(true);
    try {
      const { data } = await api.get("/api/user/is-auth");
      if (data.success) {
        setUser(data.user);
        wasLoggedIn.current = true;
        const serverCart = normaliseCart(data.user.cartItems);
        isHydrated.current  = false;
        isHydrating.current = true;
        setCartItems(() => {
          isHydrating.current = false;
          isHydrated.current  = true;
          return serverCart;
        });
      }
    } catch { /* silent — guest */ }
    finally  { setIsLoadingUser(false); }
  }, []);

  // ── Fetch products ────────────────────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    try {
      const { data } = await api.get("/api/product/list");
      if (data.success) setProducts(data.products);
      else toast.error(data.message);
    } catch (err) { toast.error(getErrorMessage(err)); }
  }, []);

  useEffect(() => {
    fetchSeller();
    fetchProducts();
    fetchUser();
  }, [fetchSeller, fetchProducts, fetchUser]);

  // ── Cart → server sync (logged-in users only) ─────────────────────────────
  useEffect(() => {
    if (!user || isHydrating.current || !isHydrated.current) return;
    clearTimeout(cartSyncTimer.current);
    cartSyncTimer.current = setTimeout(async () => {
      try {
        const { data } = await api.post("/api/cart/update", { cartItems });
        if (!data.success) toast.error(data.message);
      } catch (err) {
        console.error("Cart sync failed:", getErrorMessage(err));
      }
    }, 800);
    return () => clearTimeout(cartSyncTimer.current);
  }, [cartItems, user]);

  // ── Cart actions ──────────────────────────────────────────────────────────
  // ✅ Guests can now add to cart — no login required
  const addToCart = useCallback((itemId) => {
    setCartItems((prev) => ({ ...prev, [itemId]: (prev[itemId] ?? 0) + 1 }));
    toast.success("Added to cart");
  }, []);

  const removeFromCart = useCallback((itemId) => {
    setCartItems((prev) => {
      const qty = prev[itemId] ?? 0;
      if (qty <= 1) { const { [itemId]: _, ...rest } = prev; return rest; }
      return { ...prev, [itemId]: qty - 1 };
    });
    toast.success("Removed from cart");
  }, []);

  const updateCartItem = useCallback((itemId, quantity) => {
    const qty = Math.max(0, Math.floor(quantity));
    setCartItems((prev) => {
      if (qty === 0) { const { [itemId]: _, ...rest } = prev; return rest; }
      return { ...prev, [itemId]: qty };
    });
  }, []);

  const clearCart = useCallback(() => {
    isHydrated.current  = false;
    isHydrating.current = false;
    setCartItems({});
  }, []);

  // ── Computed ──────────────────────────────────────────────────────────────
  const cartCount = useCallback(
    () => Object.values(cartItems).reduce((a, q) => a + q, 0),
    [cartItems]
  );

  const totalCartAmount = useCallback(() => {
    const total = Object.entries(cartItems).reduce((acc, [id, qty]) => {
      const p = products.find((p) => p._id === id);
      return p ? acc + qty * p.offerPrice : acc;
    }, 0);
    return Math.floor(total * 100) / 100;
  }, [cartItems, products]);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logoutUser = useCallback(async () => {
    setUser(null);
    setCartItems({});
    wasLoggedIn.current = false;
    isHydrated.current  = false;
    isHydrating.current = false;
    toast.success("Logged out successfully.");
    navigate("/");
    try { await api.post("/api/user/logout"); } catch { /* ignore */ }
  }, [navigate]);

  const logoutSeller = useCallback(async () => {
    setIsSeller(false);
    navigate("/");
    try { await api.post("/api/seller/logout"); } catch { /* ignore */ }
  }, [navigate]);

  // ── Context value ─────────────────────────────────────────────────────────
  const value = {
    navigate,
    user, setUser,
    isSeller, setIsSeller,
    isLoadingUser,
    showUserLogin, setShowUserLogin,
    logoutUser, logoutSeller,
    products, fetchProducts,
    cartItems, setCartItems,
    addToCart, removeFromCart, updateCartItem, clearCart,
    cartCount, totalCartAmount,
    searchQuery, setSearchQuery,
    api,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside AppContextProvider");
  return ctx;
};