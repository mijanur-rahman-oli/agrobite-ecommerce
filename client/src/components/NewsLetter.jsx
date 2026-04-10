import { useState, useRef, useCallback, memo } from "react";
import toast from "react-hot-toast";

export const NewsLetter = memo(() => {
  const emailRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Robust email validation regex
  const EMAIL_RE = /^[a-zA-Z0-9._%+\-]{1,64}@[a-zA-Z0-9.\-]{1,253}\.[a-zA-Z]{2,}$/;

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError("");

    const email = emailRef.current?.value?.trim() ?? "";

    // Security Validation
    if (!email) {
      setError("Email is required.");
      emailRef.current?.focus();
      return;
    }

    if (!EMAIL_RE.test(email)) {
      setError("Please enter a valid email.");
      emailRef.current?.focus();
      return;
    }

    setLoading(true);

    try {
      // Simulate API call - Replace with your actual backend endpoint
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      toast.success("Subscribed successfully!");
      if (emailRef.current) emailRef.current.value = "";
    } catch (err) {
      toast.error("Something went wrong. Try again?");
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="my-16 flex flex-col items-center justify-center text-center space-y-2">
      <h1 className="md:text-4xl text-2xl font-semibold">Never Miss a Deal!</h1>
      <p className="md:text-lg text-gray-500/70 pb-8">
        Subscribe to get the latest offers, new arrivals, and exclusive discounts
      </p>

      <form 
        onSubmit={handleSubmit}
        noValidate 
        className="flex flex-col items-center max-w-2xl w-full"
      >
        <div className="flex items-center justify-between w-full md:h-13 h-12">
          <input
            ref={emailRef}
            className={`border ${error ? 'border-red-500' : 'border-gray-300'} rounded-md h-full border-r-0 outline-none w-full rounded-r-none px-3 text-gray-800 placeholder-gray-400 focus:border-indigo-500 transition-colors`}
            type="email"
            name="newsletter_email"
            autoComplete="email"
            placeholder="Enter your email id"
            required
            onChange={() => error && setError("")}
          />
          <button
            type="submit"
            disabled={loading}
            className="md:px-12 px-8 h-full text-white bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-300 transition-all cursor-pointer rounded-md rounded-l-none font-medium"
          >
            {loading ? "..." : "Subscribe"}
          </button>
        </div>

        {/* Error Feedback */}
        {error && (
          <p className="text-red-500 text-sm mt-2 self-start pl-1 animate-pulse">
            {error}
          </p>
        )}
      </form>
    </div>
  );
});

NewsLetter.displayName = "NewsLetter";
export default NewsLetter;