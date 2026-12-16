"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { placeOrderRequest } from "@/lib/store/account";
import { ACCOUNT_URL, CONTACT, IS_STATIC, ORDERS_ENABLED, homeAnchor, storeHref } from "@/lib/store/config";
import { emailUrl } from "@/lib/store/inquiry";
import { availabilityLabel } from "@/lib/store/products";
import { FitText } from "./FitText";
import { LogoMark } from "./LogoMark";
import { PieceImage } from "./PieceImage";
import { Screensaver } from "./Screensaver";
import { useStore } from "./StoreProvider";

type Placed = { number: string } | { error: string; signIn?: boolean } | null;

/**
 * The cart, as a side panel laid out like OUTFIT's bag page: a fit-to-width
 * "YOUR CART", thick rules, and a two-line empty state with a round picture
 * that drifts and bounces around the panel (OUTFIT's "Screensaver").
 * Checkout is an order request: signed-in customers place it here and follow
 * it in their account.
 */
export function InquiryDrawer() {
  const { products, storeReady, listOpen, setListOpen, list, toggleList, clearList, country } = useStore();
  const panel = useRef<HTMLDivElement>(null);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState<Placed>(null);

  // A link in the cart (sign in, view orders, a piece) leads to another page:
  // close the cart so it doesn't sit over it.
  const pathname = usePathname();
  useEffect(() => {
    setListOpen(false);
  }, [pathname, setListOpen]);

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
    if (IS_STATIC) {
      // No server here: the request goes to Supabase as the signed-in customer (RLS checks it).
      try {
        const number = await placeOrderRequest(
          list.map((p) => ({ slug: p.slug, name: p.name })),
          country.name,
        );
        clearList();
        setPlaced({ number });
      } catch (e) {
        setPlaced({ error: e instanceof Error ? e.message : "Something went wrong. Please try again.", signIn: !!(e as { signIn?: boolean }).signIn });
      } finally {
        setPlacing(false);
      }
      return;
    }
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

  // The bouncing circle shows a piece from this store (Nobo in India), or the
  // octopus mark while a store has no pieces yet.
  const mascot = products.find((p) => p.slug === "nobo-side-stand") ?? products[0];

  return (
    <div className={`fixed inset-0 z-50 ${listOpen ? "is-open" : "pointer-events-none"}`} aria-hidden={!listOpen} inert={!listOpen}>
      <div className="oo-scrim" onClick={() => setListOpen(false)} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="oo-list-title"
        className="oo-drawer-panel absolute inset-y-0 right-0 flex w-[min(480px,88vw)] flex-col bg-(--oo-bg) text-(--oo-fg) outline-none"
      >
        {list.length === 0 && !(placed && "number" in placed) && storeReady && (
          <Screensaver running={listOpen} className="z-[1]">
            <div className="grid h-28 w-28 place-items-center overflow-hidden rounded-full bg-(--oo-card) md:h-40 md:w-40">
              {mascot ? (
                <PieceImage image={mascot.images[0]} sizes="160px" className="h-full w-full scale-[1.55] object-cover object-[50%_45%]" />
              ) : (
                <LogoMark className="w-[62%] text-[#FF4516]" />
              )}
            </div>
          </Screensaver>
        )}
        <div className="flex items-center justify-between px-5 pt-5 md:px-6">
          <span className="text-[17px] tabular-nums">Cart ({list.length})</span>
          <button type="button" onClick={() => setListOpen(false)} className="text-[17px]">
            Close
          </button>
        </div>

        <div className="px-5 pt-6 md:px-6">
          <FitText as="h2" className="leading-[0.82] font-bold tracking-[-0.05em] uppercase" fallback="64px">
            <span id="oo-list-title">Your cart</span>
          </FitText>
          <div className="oo-rule mt-4" />
        </div>

        <div data-lenis-prevent className="flex-1 overflow-y-auto px-5 md:px-6">
          {placed && "number" in placed ? (
            <div className="py-14" role="status">
              <p className="text-[clamp(28px,4vw,40px)] leading-[0.95] font-bold tracking-[-0.04em]">Order {placed.number} requested.</p>
              <p className="oo-sans mt-3 text-(--oo-muted)">We’ll be in touch with a price and timing. You can follow it in your account.</p>
              {ACCOUNT_URL && (
                <a href={`${ACCOUNT_URL}#orders`} className="mt-6 inline-block underline underline-offset-4">
                  View your orders
                </a>
              )}
            </div>
          ) : list.length === 0 ? (
            <div className="pt-14 pb-10">
              <p className="text-[clamp(32px,4.6vw,46px)] leading-[0.95] font-bold tracking-[-0.045em]">
                Eight arms.
                <br />
                <span className="text-(--oo-muted)">Nothing to hold.</span>
              </p>
              <Link
                href={homeAnchor("pieces")}
                onClick={() => setListOpen(false)}
                className="relative z-[2] mt-8 inline-block bg-(--oo-fg) px-6 py-4 text-lg text-(--oo-bg) transition-opacity hover:opacity-85"
              >
                Explore the collection
              </Link>
            </div>
          ) : (
            <ul className="pt-2">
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
          <div className="px-5 pt-5 md:px-6">
            <p className="oo-sans text-[14px] text-(--oo-muted)">Made by hand. We’ll confirm the price, timing and delivery before anything is paid.</p>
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
              <a href={emailUrl(list, country)} className="mt-4 block w-full bg-(--oo-fg) py-4 text-center text-lg text-(--oo-bg) hover:opacity-85">
                Order by email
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
          </div>
        )}

        <div className="px-5 pt-6 pb-6 md:px-6">
          <div className="oo-rule" />
          <div className="mt-5 grid grid-cols-3 gap-4 text-[15px] font-medium">
            <button type="button" onClick={() => setListOpen(false)} className="text-left hover:underline">
              Shop
            </button>
            <a href={CONTACT.instagram} target="_blank" rel="noreferrer" className="hover:underline">
              Instagram
            </a>
            <a href={`mailto:${CONTACT.email}`} className="hover:underline">
              Email
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
