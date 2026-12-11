"use client";

import { useId, useState } from "react";
import { EMAIL_RE, notifySignup } from "@/lib/store/notify";
import { useStore } from "./StoreProvider";

/** One email field and a button: "tell me when it's back" (a piece) or "when there's something new" (no piece). */
export function NotifyForm({ piece, label, button = "Notify me", className }: { piece?: string; label: string; button?: string; className?: string }) {
  const { country } = useStore();
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "invalid">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (data.get("company")) return; // bots fill the hidden field
    const email = String(data.get("email") ?? "").trim();
    if (!EMAIL_RE.test(email)) return setState("invalid");
    setState("sending");
    try {
      await notifySignup({ email, piece, country: country.name });
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className={className} role="status">
        <span className="block text-xl leading-tight font-medium">You’re on the list.</span>
        <span className="oo-sans mt-1 block text-[15px] text-(--oo-muted)">
          {piece ? `We’ll email you once when ${piece} is back.` : "We’ll email you when there’s something new."}
        </span>
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={className}>
      <label htmlFor={id} className="block text-[17px] font-medium">
        {label}
      </label>
      <div className="mt-3 flex border-2 border-current">
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="Email address"
          aria-invalid={state === "invalid"}
          className="oo-sans min-w-0 flex-1 bg-transparent px-4 py-4 text-[17px] outline-none placeholder:text-(--oo-muted)"
        />
        <button type="submit" disabled={state === "sending"} className="shrink-0 bg-(--oo-fg) px-6 text-lg text-(--oo-bg) transition-opacity hover:opacity-85 disabled:opacity-50">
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
