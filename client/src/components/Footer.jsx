// src/components/Footer.jsx
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

const SocialLink = ({ href, label, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={label}
    className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-green-600 hover:text-white text-gray-600 flex items-center justify-center transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2"
  >
    {children}
  </a>
);

const FooterLink = ({ href = "#", children }) => (
  <li>
    <a
      href={href}
      className="text-sm text-gray-600 hover:text-green-600 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 rounded px-1 py-0.5"
    >
      {children}
    </a>
  </li>
);

const Footer = () => {
  const emailRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();

    const rawEmail = emailRef.current?.value?.trim() || "";

    // Sanitize (remove any HTML/script attempts)
    const email = rawEmail.replace(/<[^>]*>/g, "");

    // Strong OWASP-style email validation
    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/;

    if (!email) {
      toast.error("Please enter your email address.");
      emailRef.current?.focus();
      return;
    }

    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address.");
      emailRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    // Simulate subscription (replace with real API call later)
    setTimeout(() => {
      toast.success("Subscribed successfully! 🎉 Welcome aboard.");
      setIsSuccess(true);
      setIsSubmitting(false);
      if (emailRef.current) emailRef.current.value = "";
    }, 900);
  };

  return (
    <footer
      role="contentinfo"
      className="bg-[#FAFAF7] border-t border-gray-200 pt-12 pb-8 px-6 md:px-16 lg:px-24 xl:px-32 mt-16"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 max-w-screen-2xl mx-auto">
        {/* Brand + description */}
        <div className="max-w-80">
          <h1 className="text-2xl font-semibold text-[#212121] tracking-tight">
            Agrobite
          </h1>
          <p className="text-sm text-gray-600 mt-3 leading-relaxed">
            Our Food, Your Health <br></br>
          </p>
        </div>

        {/* Company */}
        <div>
          <p className="text-lg font-semibold text-gray-800 mb-4">COMPANY</p>
          <ul className="flex flex-col gap-2.5 text-sm text-gray-600">
            <FooterLink>About</FooterLink>
            <FooterLink>Blog</FooterLink>
            <FooterLink>Partners</FooterLink>
          </ul>
        </div>

        {/* Support */}
        <div>
          <p className="text-lg font-semibold text-gray-800 mb-4">SUPPORT</p>
          <ul className="flex flex-col gap-2.5 text-sm text-gray-600">
            <FooterLink>Help Center</FooterLink>
            <FooterLink>Contact Us</FooterLink>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="max-w-80">
          <p className="text-lg font-semibold text-gray-800 mb-3">STAY UPDATED</p>
          <p className="text-sm text-gray-600 mb-4">
            Subscribe for exclusive offers.
          </p>

          {isSuccess ? (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
              <p className="text-green-700 font-medium text-sm">
                Thank you! You're now subscribed 🎉
              </p>
            </div>
          ) : (
            <form onSubmit={handleNewsletterSubmit} noValidate>
              <div className="flex items-center rounded-xl overflow-hidden border border-gray-300 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100 transition-all">
                <input
                  ref={emailRef}
                  type="email"
                  name="newsletter-email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  placeholder="Enter your email"
                  disabled={isSubmitting}
                  aria-label="Email address for newsletter subscription"
                  className="flex-1 px-4 py-2.5 text-sm outline-none bg-white disabled:opacity-70 disabled:cursor-not-allowed"
                />
                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label="Subscribe to newsletter"
                  className="h-10 w-10 flex items-center justify-center bg-black text-white disabled:bg-gray-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-green-500"
                >
                  {isSubmitting ? (
                    <svg
                      className="w-5 h-5 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M14 5l7 7m0 0l-7 7m7-7H3"
                      />
                    </svg>
                  )}
                </motion.button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                We respect your privacy • No spam • Unsubscribe anytime
              </p>
            </form>
          )}
        </div>
      </div>

      <hr className="border-gray-200 my-8" />

      <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-600">
        <p>
          © {new Date().getFullYear()} Agrobite. All rights reserved.
        </p>
        <ul className="flex items-center gap-6">
          <li>
            <a
              href="#"
              className="hover:text-green-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 rounded"
            >
              Privacy Policy
            </a>
          </li>
          <li>
            <a
              href="#"
              className="hover:text-green-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 rounded"
            >
              Terms of Service
            </a>
          </li>
          <li>
            <a
              href="#"
              className="hover:text-green-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 rounded"
            >
              Sitemap
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
};

export default Footer;