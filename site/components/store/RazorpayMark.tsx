/**
 * Razorpay's logo, loaded from Razorpay's own CDN (not copied into this site),
 * on a white chip so it reads on every theme.
 */
export const RAZORPAY_LOGO = "https://cdn.razorpay.com/logo.svg";

export function RazorpayLogo({ height = 18, className = "" }: { height?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- third-party SVG on Razorpay's CDN
    <img src={RAZORPAY_LOGO} alt="Razorpay" width={Math.round((height * 1896) / 401)} height={height} className={className} loading="lazy" decoding="async" />
  );
}

/** "🔒 Secured by Razorpay", under pay buttons. */
export function SecuredByRazorpay({ className = "" }: { className?: string }) {
  return (
    <p className={`oo-sans inline-flex items-center gap-2 text-[13px] text-(--oo-muted) ${className}`}>
      <svg width="11" height="13" viewBox="0 0 11 13" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <rect x="0.7" y="5.7" width="9.6" height="6.6" rx="1" />
        <path d="M2.8 5.7V3.9a2.7 2.7 0 015.4 0v1.8" />
      </svg>
      Secured by
      <span className="inline-flex rounded-[4px] bg-white px-1.5 py-1">
        <RazorpayLogo height={12} />
      </span>
    </p>
  );
}
