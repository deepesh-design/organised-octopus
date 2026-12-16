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
      <div className={`oo-signed-up flex min-h-[126px] items-start gap-5 ${className ?? ""}`} role="status">
        {/* The octopus mark comes alive: it pops in, its eyes glance left and right, and the square one winks (store.css). */}
        <svg className="oo-octo mt-1 h-auto w-[68px] shrink-0 text-[#FF4516]" viewBox="-4 -4 393.37 191.81" fill="currentColor" aria-hidden="true">
          <defs>
            <clipPath id={`${id}-eye-l`}>
              <circle cx="91.88" cy="91.88" r="91.88" />
            </clipPath>
            <clipPath id={`${id}-eye-r`}>
              <rect x="201.6" y="0.05" width="183.77" height="183.76" rx="37.46" />
            </clipPath>
          </defs>
          <g className="oo-octo-eye-l">
            <path d="M91.88,0C41.22,0,0,41.22,0,91.88s41.22,91.88,91.88,91.88c5.91,0,11.68-.56,17.28-1.63,26.37-5.03,48.77-21.38,61.96-43.78,8.03-13.64,12.64-29.53,12.64-46.47C183.76,41.22,142.54,0,91.88,0ZM91.88,161.58c-3.99,0-7.91-.34-11.72-.99-32.87-5.59-57.98-34.27-57.98-68.71,0-38.44,31.27-69.7,69.7-69.7s69.7,31.27,69.7,69.7c0,4.08-.35,8.08-1.03,11.97-5.69,32.75-34.32,57.73-68.67,57.73Z" />
            <g clipPath={`url(#${id}-eye-l)`}>
              <path className="oo-octo-pupil" d="M171.27,134.53c0,1.29-.05,2.56-.15,3.82-13.18,22.4-35.59,38.74-61.96,43.78-12.18-3.27-22.49-11.09-29-21.53-4.73-7.56-7.45-16.49-7.45-26.06,0-27.22,22.06-49.28,49.28-49.28,15.62,0,29.54,7.27,38.57,18.6,6.71,8.42,10.72,19.08,10.72,30.68Z" />
            </g>
          </g>
          <g className="oo-octo-eye-r">
            <path d="M201.6,37.51v108.84c0,20.66,16.81,37.46,37.46,37.46h108.84c20.65,0,37.46-16.81,37.46-37.46V37.51c0-20.65-16.81-37.46-37.46-37.46h-108.84c-20.65,0-37.46,16.81-37.46,37.46ZM223.78,37.51c0-8.43,6.85-15.28,15.28-15.28h108.84c8.43,0,15.28,6.85,15.28,15.28v108.84c0,8.43-6.85,15.28-15.28,15.28h-108.84c-8.43,0-15.28-6.85-15.28-15.28V37.51Z" />
            <g clipPath={`url(#${id}-eye-r)`}>
              <path className="oo-octo-pupil" d="M291.43,139.16c0,8.1,1.95,15.74,5.41,22.48,4.98,9.71,13.09,17.54,23,22.18h28.07c20.65,0,37.46-16.81,37.46-37.46v-28.06c-4.64-9.91-12.47-18.01-22.18-23-6.74-3.46-14.38-5.41-22.48-5.41-27.22,0-49.28,22.06-49.28,49.28Z" />
            </g>
          </g>
        </svg>
        <div className="min-w-0">
          <p className="text-[22px] leading-tight font-semibold tracking-[-0.02em]">Noted, by all eight arms.</p>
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
