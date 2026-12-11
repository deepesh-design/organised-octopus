"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ACCOUNT_URL, ORDERS_ENABLED, storeHref } from "@/lib/store/config";
import { deliveryNote } from "@/lib/store/countries";
import { emailUrl, whatsappUrl } from "@/lib/store/inquiry";
import { availabilityLabel } from "@/lib/store/products";
import { PieceImage } from "./PieceImage";
import { useStore } from "./StoreProvider";

type Placed = { number: string } | { error: string; signIn?: boolean } | null;

/**
 * The cart (OUTFIT's bag drawer). Pieces are made to order and priced on
 * request, so checkout is an order request: signed-in customers place it
 * here and follow it in their account; anyone can still ask on WhatsApp or
 * by email instead.
 */
export function InquiryDrawer() {
  const { listOpen, setListOpen, list, toggleList, clearList, country, setCountryOpen } = useStore();
  const panel = useRef<HTMLDivElement>(null);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState<Placed>(null);

  useEffect(() => {
    if (!listOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => panel.current?.focus({ preventScroll: true }), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setListOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      prev?.focus?.({ preventScroll: true });
    };
  }, [listOpen, setListOpen]);

  async function placeOrder() {
    setPlacing(true);
    setPlaced(null);
    try {
      const res = await fetch(storeHref("/api/orders"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slugs: list.map((p) => p.slug), country: country.code }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        clearList();
        setPlaced({ number: body.number });
      } else {
        setPlaced({ error: body.error ?? "Something went wrong. Please try again.", signIn: res.status === 401 });
      }
    } catch {
      setPlaced({ error: "Couldn’t reach the shop. Check your connection and try again." });
    } finally {
      setPlacing(false);
    }
  }

  const signInHref = ACCOUNT_URL ? `${ACCOUNT_URL}?next=${encodeURIComponent(storeHref() || "/")}` : null;

  return (
    <div className={`fixed inset-0 z-50 ${listOpen ? "is-open" : "pointer-events-none"}`} aria-hidden={!listOpen} inert={!listOpen}>
      <div className="oo-scrim" onClick={() => setListOpen(false)} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="oo-list-title"
        className="oo-drawer-panel absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-(--oo-bg) text-(--oo-fg) outline-none"
      >
        <div className="flex items-baseline justify-between px-6 pt-7 pb-5">
          <h2 id="oo-list-title" className="text-[32px] leading-none font-semibold tracking-[-0.03em]">
            Cart <span className="tabular-nums text-(--oo-muted)">({list.length})</span>
          </h2>
          <button type="button" onClick={() => setListOpen(false)} className="text-base">
            Close
          </button>
        </div>

        <div className="oo-sans border-y border-(--oo-line) px-6 py-4 text-[15px]">
          <p>
            {deliveryNote(country)}{" "}
            <button type="button" className="underline underline-offset-2" onClick={() => setCountryOpen(true)}>
              Change
            </button>
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-6">
          {placed && "number" in placed ? (
            <div className="py-16" role="status">
              <p className="text-2xl leading-tight font-semibold tracking-[-0.02em]">Order {placed.number} requested.</p>
              <p className="oo-sans mt-2 text-(--oo-muted)">We’ll be in touch with a price and how long it will take. You can follow it in your account.</p>
              {ACCOUNT_URL && (
                <a href={ACCOUNT_URL} className="mt-6 inline-block underline underline-offset-4">
                  View your orders
                </a>
              )}
            </div>
          ) : list.length === 0 ? (
            <div className="py-16">
              <p className="text-2xl leading-tight font-semibold tracking-[-0.02em]">Your cart is empty.</p>
              <button type="button" onClick={() => setListOpen(false)} className="mt-6 underline underline-offset-4">
                Back to shop
              </button>
            </div>
          ) : (
            <ul>
              {list.map((p) => (
                <li key={p.slug} className="flex gap-4 border-b border-(--oo-line) py-5">
                  <Link href={storeHref(`/pieces/${p.slug}`)} onClick={() => setListOpen(false)} className="w-[84px] shrink-0 bg-(--oo-card)">
                    <PieceImage image={p.images[0]} sizes="84px" className="aspect-[2/3] w-full object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-lg leading-5 font-medium">{p.name}</p>
                    <p className="oo-sans mt-1 text-sm text-(--oo-muted)">{availabilityLabel(p)}</p>
                    <button type="button" onClick={() => toggleList(p.slug)} className="oo-sans mt-auto self-start text-sm text-(--oo-muted) underline underline-offset-2">
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {list.length > 0 && (
          <div className="border-t border-(--oo-line) px-6 pt-5 pb-7">
            <p className="oo-sans text-[14px] text-(--oo-muted)">Made by hand and priced on request. We’ll confirm the price, timing and delivery before anything is paid.</p>
            {ORDERS_ENABLED ? (
              <button
                type="button"
                onClick={placeOrder}
                disabled={placing}
                className="mt-4 block w-full bg-(--oo-fg) py-4 text-center text-lg text-(--oo-bg) hover:opacity-85 disabled:opacity-50"
              >
                {placing ? "Placing request…" : "Place order request"}
              </button>
            ) : (
              <a href={whatsappUrl(list, country)} target="_blank" rel="noreferrer" className="mt-4 block w-full bg-(--oo-fg) py-4 text-center text-lg text-(--oo-bg) hover:opacity-85">
                Order on WhatsApp
              </a>
            )}
            {placed && "error" in placed && (
              <p className="oo-sans mt-3 text-[14px]" role="alert">
                {placed.error}{" "}
                {placed.signIn && signInHref && (
                  <a href={signInHref} className="underline underline-offset-2">
                    Sign in
                  </a>
                )}
              </p>
            )}
            <p className="oo-sans mt-3 text-center text-sm">
              {ORDERS_ENABLED && (
                <>
                  <a href={whatsappUrl(list, country)} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    Ask on WhatsApp
                  </a>
                  {" · "}
                </>
              )}
              <a href={emailUrl(list, country)} className="underline underline-offset-2">
                Ask by email
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
