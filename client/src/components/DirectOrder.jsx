// ── DirectOrder.jsx ───────────────────────────────────────────────────────────
// Replace PHONE, WHATSAPP_NUMBER, and FACEBOOK_PAGE with your actual details.
// WHATSAPP_NUMBER must be in international format without + or spaces, e.g. 8801XXXXXXXXX

const CONTACT = {
  phone:          "+880 1779-933459",       // display number
  phoneHref:      "tel:+8801779933459",     // tel: link
  whatsapp:       "8801779933459",          // no + or spaces
  whatsappMsg:    "Hello! I'd like to place a order.",
  facebookPage:   "https://www.facebook.com/share/18FtQmnXtv",
  facebookHandle: "@agrobite",
};

// ── Icon components ───────────────────────────────────────────────────────────
const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.8 19.79 19.79 0 01.23 1.18 2 2 0 012.22 0h3a2 2 0 012 1.72c.13 1 .36 1.97.72 2.9a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.18-1.18a2 2 0 012.11-.45c.93.36 1.9.59 2.9.72A2 2 0 0122 16.92z"/>
  </svg>
);

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

// ── Main component ────────────────────────────────────────────────────────────
const DirectOrder = () => {
  const whatsappUrl = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(CONTACT.whatsappMsg)}`;

  const channels = [
    {
      id:       "call",
      label:    "Call Us",
      sub:      "Speak directly with us",
      detail:   CONTACT.phone,
      href:     CONTACT.phoneHref,
      external: false,
      bg:       "bg-emerald-500",
      hover:    "hover:bg-emerald-600",
      light:    "bg-emerald-50",
      text:     "text-emerald-600",
      border:   "border-emerald-100",
      ring:     "focus-visible:ring-emerald-400",
      icon:     <PhoneIcon />,
      pulse:    true,
    },
    {
      id:       "whatsapp",
      label:    "WhatsApp",
      sub:      "Chat & send your order list",
      detail:   "Quick reply guaranteed",
      href:     whatsappUrl,
      external: true,
      bg:       "bg-[#25D366]",
      hover:    "hover:bg-[#1ebe5d]",
      light:    "bg-green-50",
      text:     "text-[#25D366]",
      border:   "border-green-100",
      ring:     "focus-visible:ring-green-400",
      icon:     <WhatsAppIcon />,
      pulse:    false,
    },
    {
      id:       "facebook",
      label:    "Facebook",
      sub:      "Message us on our page",
      detail:   CONTACT.facebookHandle,
      href:     CONTACT.facebookPage,
      external: true,
      bg:       "bg-[#1877F2]",
      hover:    "hover:bg-[#0e6ae3]",
      light:    "bg-blue-50",
      text:     "text-[#1877F2]",
      border:   "border-blue-100",
      ring:     "focus-visible:ring-blue-400",
      icon:     <FacebookIcon />,
      pulse:    false,
    },
  ];

  return (
    <section className="mt-16 md:mt-24 mb-4">
      {/* Header */}
      <div className="text-center mb-10">
        <h2 className="text-xl md:text-2xl font-medium text-gray-900">
          Order Directly
        </h2>
        <p className="text-gray-400 text-sm mt-2 max-w-md mx-auto">
          Prefer a personal touch? Reach us directly — we'll handle your order instantly.
        </p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {channels.map((ch) => (
          <a
            key={ch.id}
            href={ch.href}
            target={ch.external ? "_blank" : undefined}
            rel={ch.external ? "noopener noreferrer" : undefined}
            className={`
              group relative flex flex-col items-center text-center
              bg-white border ${ch.border} rounded-2xl p-6 md:p-8
              shadow-sm hover:shadow-xl
              transition-all duration-300 hover:-translate-y-1
              focus-visible:outline-none focus-visible:ring-2 ${ch.ring}
            `}
          >
            {/* Icon circle */}
            <div className={`
              relative flex items-center justify-center
              w-16 h-16 rounded-2xl ${ch.light} ${ch.text}
              mb-5 group-hover:scale-110 transition-transform duration-300
            `}>
              {ch.icon}

              {/* Pulse ring on Call only */}
              {ch.pulse && (
                <span className="absolute inset-0 rounded-2xl bg-emerald-400 opacity-0 group-hover:opacity-20 group-hover:scale-125 transition-all duration-500" />
              )}
            </div>

            {/* Text */}
            <p className="text-lg font-bold text-gray-900 mb-1">{ch.label}</p>
            <p className="text-sm text-gray-400 mb-3">{ch.sub}</p>
            <p className={`text-sm font-semibold ${ch.text}`}>{ch.detail}</p>

            {/* CTA button */}
            <div className={`
              mt-6 w-full py-2.5 rounded-xl
              ${ch.bg} ${ch.hover}
              text-white text-sm font-semibold
              flex items-center justify-center gap-2
              transition-colors duration-200
              shadow-sm
            `}>
              {ch.id === "call"      && "Call Now"}
              {ch.id === "whatsapp"  && "Open WhatsApp"}
              {ch.id === "facebook"  && "Message Page"}

              <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
              </svg>
            </div>

            {/* Subtle corner accent */}
            <div className={`absolute top-0 right-0 w-16 h-16 rounded-bl-[4rem] rounded-tr-2xl opacity-5 group-hover:opacity-10 transition-opacity ${ch.bg}`} />
          </a>
        ))}
      </div>

      {/* Bottom note */}
      <p className="text-center text-xs text-gray-300 mt-6">
        Available Saturday–Thursday · 9 AM – 9 PM
      </p>
    </section>
  );
};

export default DirectOrder;