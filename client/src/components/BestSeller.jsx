import ProductCard from "./ProductCard";
import { useAppContext } from "../context/AppContext";

const BestSeller = () => {
  const { products } = useAppContext();
  const bestSellers = products.filter((p) => p.inStock).slice(0, 5);

  return (
    <div className="mt-10 md:mt-16">
      <p className="text-xl md:text-2xl font-medium">Best Sellers</p>
      <p className="text-gray-400 text-sm mt-1">Top picks loved by our customers</p>

      <div className="my-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
        {bestSellers.length === 0
          ? [...Array(5)].map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-gray-100 animate-pulse" />
            ))
          : bestSellers.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
      </div>
    </div>
  );
};

export default BestSeller;