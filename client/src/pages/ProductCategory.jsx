import { useParams, Link } from "react-router-dom";
import { categories } from "../assets/assets";
import ProductCard from "../components/ProductCard";
import { useAppContext } from "../context/AppContext";
import { motion as motionCat } from "framer-motion";

export const ProductCategory = () => {
  const { products } = useAppContext();
  const { category } = useParams();

  const isLoading = products === null;

  /* ── Match category metadata ── */
  const categoryMeta = categories.find(
    (c) => c.path.toLowerCase() === category?.toLowerCase()
  );

  /* ── Filter products by category, in-stock ── */
  const filteredProducts = (products ?? []).filter(
    (p) => p.category?.toLowerCase() === category?.toLowerCase() && p.inStock
  );

  return (
    <div className="mt-10 md:mt-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex items-center gap-2 text-sm text-gray-400">
          <li><Link to="/" className="hover:text-green-600 transition-colors">Home</Link></li>
          <li aria-hidden="true" className="text-gray-300">/</li>
          <li><Link to="/products" className="hover:text-green-600 transition-colors">Products</Link></li>
          <li aria-hidden="true" className="text-gray-300">/</li>
          <li className="text-gray-800 font-medium" aria-current="page">
            {categoryMeta?.text ?? category}
          </li>
        </ol>
      </nav>

      {/* Category header */}
      <div className="flex items-center gap-4 mb-8">
        {categoryMeta?.image && (
          <img
            src={categoryMeta.image}
            alt=""
            aria-hidden="true"
            className="w-12 h-12 object-contain"
          />
        )}
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
            {categoryMeta?.text ?? category}
          </h1>
          {!isLoading && (
            <p className="text-sm text-gray-500 mt-1">
              {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""} available
            </p>
          )}
        </div>
      </div>

      {/* Product grid */}
      <div role="list" aria-label={`${categoryMeta?.text ?? category} products`}
           className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">

        {/* Loading skeletons */}
        {isLoading && Array.from({ length: 10 }).map((_, i) => (
          <div role="listitem" key={i}>
            <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden animate-pulse" aria-hidden="true">
              <div className="h-36 bg-gray-100" />
              <div className="p-3.5 space-y-2">
                <div className="h-2.5 bg-gray-100 rounded w-1/3" />
                <div className="h-3.5 bg-gray-100 rounded w-3/4" />
                <div className="h-9 bg-gray-100 rounded-xl mt-3 w-full" />
              </div>
            </div>
          </div>
        ))}

        {/* Empty state */}
        {!isLoading && filteredProducts.length === 0 && (
          <div className="col-span-full flex flex-col items-center py-24 text-center">
            <span className="text-7xl mb-4" aria-hidden="true">📭</span>
            <h2 className="text-xl font-bold text-gray-800 mb-2">No products here yet</h2>
            <p className="text-gray-500 text-sm mb-6">
              We're working on stocking this category. Check back soon!
            </p>
            <Link
              to="/products"
              className="px-6 py-2.5 bg-green-500 text-white text-sm font-semibold rounded-full hover:bg-green-600 transition-colors"
            >
              Browse All Products
            </Link>
          </div>
        )}

        {/* Products */}
        {!isLoading && filteredProducts.map((product, i) => (
          <motionCat.div
            role="listitem"
            key={product._id} /* ✅ stable key */
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(i * 0.04, 0.4) }}
          >
            <ProductCard product={product} />
          </motionCat.div>
        ))}
      </div>
    </div>
  );
};

export default ProductCategory;