import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import banner from "../assets/agrobite-banner.png";

const Banner = () => {
  return (
    <section
      aria-labelledby="banner-heading"
      className="relative w-full overflow-hidden rounded-2xl my-6 bg-gradient-to-br from-green-800 via-green-700 to-green-600"
    >
      {/* ✅ w-full h-auto — image scales naturally, zero cropping on any screen */}
      <img
        src={banner}
        alt="Fresh fruits and vegetables banner"
        className="w-full h-auto block"
        loading="eager"
        decoding="async"
      />
    </section>
  );
};

export default Banner;