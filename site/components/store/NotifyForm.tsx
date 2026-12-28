"use client";

import { useId, useState } from "react";
import { EMAIL_RE, notifySignup } from "@/lib/store/notify";
import { useStore } from "./StoreProvider";

/** One email field and a button: "tell me when it's back" (a piece) or "when there's something new" (no piece). */
export function NotifyForm({ piece, label, button = "Notify me", className }: { piece?: string; label: string; button?: string; className?: string }) {
  const { country } = useStore();
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "invalid">("idle");
  const [signedUp, setSignedUp] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (data.get("company")) return; // bots fill the hidden field
    const email = String(data.get("email") ?? "").trim();
    if (!EMAIL_RE.test(email)) return setState("invalid");
    setState("sending");
    try {
      await notifySignup({ email, piece, country: country.name });
      setSignedUp(email);
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    // Same height as the form it replaces, so nothing below jumps.
    return (
      <div className={`oo-signed-up flex min-h-[126px] items-start gap-4 ${className ?? ""}`} role="status">
        <svg className="oo-signed-up-mark mt-0.5 h-11 w-11 shrink-0" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="22" fill="var(--oo-fg)" />
          <path d="M13 22.5l6 6 12-13" fill="none" stroke="var(--oo-bg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="min-w-0">
          <p className="text-[22px] leading-tight font-semibold tracking-[-0.02em]">You’re on the list.</p>
          <p className="oo-sans mt-1.5 text-[15px] leading-snug text-(--oo-muted)">
            We’ll write to{" "}
            <span className="break-all text-(--oo-fg)">{signedUp}</span>
            {piece ? ` once, when ${piece} is back.` : " when something new leaves the studio."}
          </p>
          <button
            type="button"
            onClick={() => {
              setState("idle");
              setSignedUp("");
            }}
            className="oo-sans mt-3 text-[13px] text-(--oo-muted) underline underline-offset-2 hover:text-(--oo-fg)"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={className}>
      <label htmlFor={id} className="block text-[17px] font-medium">
        {label}
      </label>
      <div className="mt-3 flex flex-col border-2 border-current sm:flex-row">
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="Email address"
          aria-invalid={state === "invalid"}
          className="oo-sans w-full min-w-0 flex-1 bg-transparent px-4 py-4 text-[17px] outline-none placeholder:text-(--oo-muted)"
        />
        <button type="submit" disabled={state === "sending"} className="shrink-0 bg-(--oo-fg) px-6 py-4 text-lg text-(--oo-bg) transition-opacity hover:opacity-85 disabled:opacity-50 sm:py-0">
          {state === "sending" ? "Sending…" : button}
        </button>
      </div>
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <p className="oo-sans mt-2 min-h-[1.25em] text-[13px] text-(--oo-muted)" aria-live="polite">
        {state === "invalid" ? "Please enter a valid email address." : state === "error" ? "That didn’t go through. Please try again in a moment." : piece ? "One email when it’s back, nothing else." : "Only when there’s a new piece."}
      </p>
    </form>
  );
}
