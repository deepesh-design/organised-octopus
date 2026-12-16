"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { storeHref } from "@/lib/store/config";
import { getBrowserAppOrigin } from "@/lib/url";
import { createClient } from "@/lib/supabase/client";

// "Continue with Google" shows once Google is switched on in Supabase (Authentication → Providers)
// and NEXT_PUBLIC_GOOGLE_SIGNIN=1 is set; the emailed link always works.
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === "1";

/** Supabase lets the same address ask for a new link once a minute. */
const RESEND_AFTER = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Supabase's errors, in words a customer can act on. */
function friendly(message: string) {
  if (/only request this after|security purposes/i.test(message)) return "Please wait a minute before asking for another link.";
  if (/rate limit/i.test(message)) return "Too many sign-in emails just now. Please try again in a little while.";
  if (/invalid/i.test(message) && /email/i.test(message)) return "That email address doesn’t look right.";
  return "That didn’t go through. Please try again in a moment.";
}

/**
 * Customer sign-in, as on Shopify's customer accounts: no password, a
 * one-time link by email (or Google), in a card. After sending, the card
 * becomes "Check your email" with the address, tips, Resend and a way to
 * change the address.
 */
export function AccountSignIn({
  next,
  failed,
  callback = "/auth/callback",
}: {
  next: string;
  failed?: boolean;
  /** Where Supabase sends people back: this app's /auth/callback, or the static site's account page. */
  callback?: string;
}) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(failed ? "That sign-in link has expired or was opened in another browser. Ask for a new one below." : "");
  const [wait, setWait] = useState(0);

  // Countdown before "Resend" works again.
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // This app's /auth/callback takes ?next=. The static site's account page is
  // the exact address allowed in Supabase (Authentication → URL Configuration),
  // so the page to return to is kept in the browser instead of the link.
  const redirectTo = () => {
    if (callback.startsWith("/auth/")) return `${getBrowserAppOrigin()}${callback}?next=${encodeURIComponent(next)}`;
    try {
      localStorage.setItem("oo_next", next);
    } catch {
      /* storage off: they land on their account page */
    }
    return `${getBrowserAppOrigin()}${callback}`;
  };

  async function google() {
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
  }

  async function send() {
    const address = email.trim();
    if (!EMAIL_RE.test(address)) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setSending(true);
    const { error: err } = await createClient().auth.signInWithOtp({ email: address, options: { emailRedirectTo: redirectTo(), shouldCreateUser: true } });
    setSending(false);
    if (err) {
      setError(friendly(err.message));
      return;
    }
    setSent(true);
    setWait(RESEND_AFTER);
  }

  const card = "mx-auto w-full max-w-[440px] rounded-2xl border border-(--oo-line) bg-(--oo-bg) p-7 md:p-10";

  if (sent) {
    return (
      <div className={card}>
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="22" fill="var(--oo-fg)" />
          <path d="M12.5 16h19v13h-19z M12.5 16.5l9.5 7.5 9.5-7.5" stroke="var(--oo-bg)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <h1 className="mt-6 text-[clamp(28px,3vw,34px)] leading-[1.05] font-semibold tracking-[-0.03em]">Check your email</h1>
        <p className="oo-sans mt-3 text-[15px] leading-relaxed text-(--oo-muted)">
          We sent a sign-in link to <span className="break-all text-(--oo-fg)">{email.trim()}</span>. Open it in this browser to sign in. It works once and expires in an hour.
        </p>
        <p className="oo-sans mt-4 text-[14px] leading-relaxed text-(--oo-muted)">Can’t see it? Give it a minute, and check your spam or promotions folder.</p>

        <div className="mt-8 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={send}
            disabled={wait > 0 || sending}
            className="w-full border-2 border-current py-3.5 text-[17px] transition-colors hover:bg-(--oo-fg) hover:text-(--oo-bg) disabled:pointer-events-none disabled:opacity-45"
          >
            {sending ? "Sending…" : wait > 0 ? `Resend link in ${wait}s` : "Resend link"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError("");
            }}
            className="oo-sans text-[14px] underline underline-offset-2"
          >
            Use a different email
          </button>
        </div>
        <p className="oo-sans mt-4 min-h-[1.25em] text-center text-[14px]" role="status">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className={card}>
      <h1 className="text-[clamp(30px,3.2vw,38px)] leading-[1.05] font-semibold tracking-[-0.03em]">Sign in</h1>
      <p className="oo-sans mt-3 text-[15px] leading-relaxed text-(--oo-muted)">Enter your email and we’ll send you a link to sign in. No password needed.</p>

      {GOOGLE && (
        <>
          <button type="button" onClick={google} className="mt-8 w-full border-2 border-current py-3.5 text-[17px] transition-colors hover:bg-(--oo-fg) hover:text-(--oo-bg)">
            Continue with Google
          </button>
          <p className="oo-label my-5 text-center text-(--oo-muted)">or</p>
        </>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        noValidate
        className={GOOGLE ? "" : "mt-8"}
      >
        <label htmlFor="oo-account-email" className="oo-sans mb-2 block text-[14px]">
          Email
        </label>
        <input
          id="oo-account-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          aria-invalid={!!error || undefined}
          aria-describedby="oo-account-email-note"
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError("");
          }}
          placeholder="you@example.com"
          className="w-full border border-current bg-transparent px-4 py-3.5 text-[17px] outline-none placeholder:text-(--oo-muted)"
        />
        <p id="oo-account-email-note" className="oo-sans mt-2 min-h-[1.25em] text-[14px]" role="status">
          {error}
        </p>
        <button type="submit" disabled={sending} className="mt-3 w-full bg-(--oo-fg) py-4 text-[17px] text-(--oo-bg) hover:opacity-85 disabled:opacity-50">
          {sending ? "Sending link…" : "Continue"}
        </button>
      </form>

      <p className="oo-sans mt-6 text-[13px] leading-relaxed text-(--oo-muted)">
        New here? The same link creates your account, so you can save delivery details and follow your orders. No account is needed to browse. By continuing you agree to our{" "}
        <Link href={storeHref("/legal/terms")} className="underline underline-offset-2">
          terms
        </Link>
        .
      </p>
    </div>
  );
}
