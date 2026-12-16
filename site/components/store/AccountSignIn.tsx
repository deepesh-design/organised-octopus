"use client";

import { useState } from "react";
import { getBrowserAppOrigin } from "@/lib/url";
import { createClient } from "@/lib/supabase/client";

/**
 * Customer sign-in, Shopify-style: no password, just Google or a one-time
 * link by email, then back through /auth/callback.
 */
// "Continue with Google" shows once Google is switched on in Supabase (Authentication → Providers)
// and NEXT_PUBLIC_GOOGLE_SIGNIN=1 is set; the emailed link always works.
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === "1";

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
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(failed ? "error" : "idle");
  const [message, setMessage] = useState(failed ? "That sign-in link didn’t work. Try again." : "");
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

  async function emailLink(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setState("error");
      setMessage("Enter a valid email address.");
      return;
    }
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: true } });
    if (error) {
      setState("error");
      setMessage(error.message);
    } else {
      setState("sent");
      setMessage(`Check ${email} for a sign-in link.`);
    }
  }

  return (
    <div className="max-w-[420px]">
      <h1 className="text-[clamp(40px,5vw,64px)] leading-[0.95] font-semibold tracking-[-0.045em]">Sign in</h1>
      <p className="oo-sans mt-4 text-[15px] text-(--oo-muted)">To place orders and see your order history. No account needed to browse.</p>

      {GOOGLE && (
        <>
          <button type="button" onClick={google} className="mt-8 w-full border-2 border-current py-4 text-lg transition-colors hover:bg-(--oo-fg) hover:text-(--oo-bg)">
            Continue with Google
          </button>

          <p className="oo-label my-6 text-center text-(--oo-muted)">or</p>
        </>
      )}

      <form onSubmit={emailLink} noValidate>
        <label htmlFor="oo-account-email" className="mb-1.5 block text-[15px]">
          Email
        </label>
        <input
          id="oo-account-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-current bg-transparent px-3.5 py-3.5 text-[17px] outline-none"
        />
        <button type="submit" disabled={state === "sending"} className="mt-3 w-full bg-(--oo-fg) py-4 text-lg text-(--oo-bg) hover:opacity-85 disabled:opacity-50">
          {state === "sending" ? "Sending…" : "Email me a sign-in link"}
        </button>
      </form>
      <p className="oo-sans mt-3 min-h-[1.5em] text-[14px]" role="status">
        {message}
      </p>
    </div>
  );
}
