import { Routes, Route, useLocation } from "react-router-dom";
import { Suspense, lazy } from "react";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { useAppContext } from "./context/AppContext";
import Auth from "./modals/Auth";

// Lazy load all pages for code splitting & performance
const Home           = lazy(() => import("./pages/Home"));
const Products       = lazy(() => import("./pages/Products"));
const SingleProduct  = lazy(() => import("./pages/SingleProduct"));
const Cart           = lazy(() => import("./pages/Cart"));
const ProductCategory= lazy(() => import("./pages/ProductCategory"));
const Address        = lazy(() => import("./pages/Address"));
const MyOrders       = lazy(() => import("./pages/MyOrders"));
const SellerLogin    = lazy(() => import("./components/seller/SellerLogin"));
const SellerLayout   = lazy(() => import("./pages/seller/SellerLayout"));
const AddProduct     = lazy(() => import("./pages/seller/AddProduct"));
const ProductList    = lazy(() => import("./pages/seller/ProductList"));
const Orders         = lazy(() => import("./pages/seller/Orders"));

// Page loading skeleton
const PageSkeleton = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-gray-500 text-sm font-medium animate-pulse">Loading...</p>
    </div>
  </div>
);

const App = () => {
  const { pathname } = useLocation();
  const isSellerPath = pathname.includes("seller");
  const { showUserLogin, isSeller } = useAppContext();

  return (
    <div className="text-default min-h-screen bg-[#FAFAF7]">
      {!isSellerPath && <Navbar />}
      {showUserLogin && <Auth />}

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1a1a1a',
            color: '#fff',
            borderRadius: '12px',
            fontSize: '14px',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          },
          success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />

      <main
        className={`${
          isSellerPath ? "" : "px-6 md:px-16 lg:px-24 xl:px-32"
        } transition-all duration-300`}
        id="main-content"
        role="main"
      >
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/"                     element={<Home />} />
            <Route path="/products"             element={<Products />} />
            <Route path="/products/:category"   element={<ProductCategory />} />
            <Route path="/product/:category/:id" element={<SingleProduct />} />
            <Route path="/cart"                 element={<Cart />} />
            <Route path="/add-address"          element={<Address />} />
            <Route path="/my-orders"            element={<MyOrders />} />
            <Route
              path="/seller"
              element={isSeller ? <SellerLayout /> : <SellerLogin />}
            >
              <Route index                   element={isSeller ? <AddProduct /> : null} />
              <Route path="product-list"     element={isSeller ? <ProductList /> : null} />
              <Route path="orders"           element={isSeller ? <Orders /> : null} />
            </Route>
          </Routes>
        </Suspense>
      </main>

      {!isSellerPath && <Footer />}
    </div>
  );
};

export default App;