import { useMemo } from "react";
import ProductCard from "../components/ProductCard";
import { useAppContext } from "../context/AppContext";

const Products = () => {
  const { products, searchQuery, isLoadingUser } = useAppContext();

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (!product.inStock) return false;
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery]);

  if (isLoadingUser) {
    return (
      <div className="mt-10 px-4 md:px-0">
        <div className="h-8 w-40 bg-gray-200 rounded animate-pulse mb-6" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-64 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-10 px-4 md:px-0">
      <div className="flex flex-wrap items-baseline gap-2 mb-5">
        <h1 className="text-xl md:text-2xl font-medium text-gray-800">
          All Products
        </h1>
        {searchQuery.trim() && (
          <p className="text-sm text-gray-400">
            {filteredProducts.length === 0
              ? `No results for "${searchQuery.trim()}"`
              : `${filteredProducts.length} result${filteredProducts.length !== 1 ? "s" : ""} for "${searchQuery.trim()}"`}
          </p>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-3 text-center">
          <svg className="w-12 h-12 text-gray-200" fill="none" viewBox="0 0 24 24"
            stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.4 7h12.8M7 13L5.4 5M10 21a1 1 0 100-2 1 1 0 000 2zm7 0a1 1 0 100-2 1 1 0 000 2z"/>
          </svg>
          <p className="text-base font-medium">
            {searchQuery.trim() ? "No products match your search." : "No products available right now."}
          </p>
          {searchQuery.trim() && <p className="text-sm">Try a different keyword or category.</p>}
        </div>
      ) : (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4"
          role="list" aria-label="Product listing"
        >
          {filteredProducts.map((product) => (
            <div key={product._id} role="listitem">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Products;