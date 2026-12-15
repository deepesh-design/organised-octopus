"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { storeHref } from "@/lib/store/config";
import { availabilityLabel, type Product } from "@/lib/store/products";
import { PieceActions } from "./PieceActions";
import { PieceImage } from "./PieceImage";
import { useStore } from "./StoreProvider";

/**
 * A piece page: photos on the left, details on the right. Pieces with
 * variants get OUTFIT's "Color" choice, which swaps the photos.
 */
export function PieceView({ product, facts }: { product: Product; facts: string[] }) {
  const { products, storeReady, country } = useStore();
  const inStore = products.some((p) => p.slug === product.slug);
  const elsewhere = storeReady && !inStore;

  // Another store's piece: show none of it, not even in the tab title (Next
  // writes the page's metadata title after hydration, so keep it replaced).
  useEffect(() => {
    if (!elsewhere) return;
    const original = document.title;
    const title = "Not in this store | Organised Octopus";
    const set = () => document.title !== title && (document.title = title);
    set();
    const watch = new MutationObserver(set);
    watch.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => {
      watch.disconnect();
      document.title = original;
    };
  }, [elsewhere]);

  if (elsewhere) {
    return (
      <section className="px-4 pt-20 pb-10 md:px-6 md:pt-24">
        <p className="max-w-[18ch] text-[clamp(40px,5.6vw,88px)] leading-[0.92] font-bold tracking-[-0.045em]">
          This piece isn’t in the {country.code === "US" ? "United States" : country.name} store.
        </p>
        <Link href={storeHref()} className="mt-10 inline-flex items-center gap-3 text-[17px] font-medium">
          <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 8H2M8 1L1 8l7 7" />
          </svg>
          Back to shop
        </Link>
      </section>
    );
  }

  return <PieceDetail product={product} facts={facts} hidden={!storeReady} />;
}

/** The piece itself; kept invisible until the visitor's store is known. */
function PieceDetail({ product, facts, hidden }: { product: Product; facts: string[]; hidden: boolean }) {
  const variants = product.variants ?? [];
  const [variantId, setVariantId] = useState(variants[0]?.id);
  const variant = variants.find((v) => v.id === variantId);
  const images = variant?.images ?? product.images;

  return (
    // Phones (as OUTFIT's product page): back link, name and availability, then
    // the photos in a row you swipe (the next one peeking in), then the rest.
    // From lg: photos stacked on the left, everything else sticky on the right.
    // The right column is `display: contents` below lg so its two halves can
    // sit either side of the photos.
    <article
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
      className={`${hidden ? "invisible" : ""} flex flex-col px-4 pt-20 md:px-6 md:pt-24 lg:grid lg:grid-cols-12 lg:gap-6`}
    >
      <div
        key={variant?.id}
        aria-label="Photos"
        className="oo-no-scrollbar order-2 -mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:-mx-6 md:scroll-px-6 md:px-6 lg:order-none lg:col-span-7 lg:mx-0 lg:mt-0 lg:block lg:space-y-4 lg:overflow-visible lg:px-0"
      >
        {images.map((img, i) => (
          <div key={img.src} className="w-[76%] shrink-0 snap-start bg-(--oo-card) md:w-[46%] lg:w-auto">
            <PieceImage image={img} sizes="(min-width: 1024px) 58vw, (min-width: 768px) 46vw, 76vw" eager={i === 0} className="h-auto w-full" />
          </div>
        ))}
      </div>

      <div className="contents lg:col-span-5 lg:block">
        <div className="contents lg:sticky lg:top-28 lg:block">
          <div className="order-1">
            <Link href={storeHref()} className="inline-flex items-center gap-3 text-[17px] font-medium">
              <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 8H2M8 1L1 8l7 7" />
              </svg>
              Back to shop
            </Link>
            <h1 className="mt-6 text-[clamp(44px,5.6vw,88px)] lg:mt-8 leading-[0.92] font-bold tracking-[-0.045em]">{product.name}</h1>
            <p className="mt-4 text-[clamp(24px,2.6vw,40px)] leading-none tracking-[-0.03em] lg:mt-6">{availabilityLabel(product)}</p>
          </div>
          <div className="order-3 pt-6 lg:pt-0">
            <p className="max-w-[34ch] lg:mt-6 text-[clamp(18px,1.5vw,22px)] leading-[1.25] font-medium">{product.description}</p>
            {facts.length > 0 && (
              <ul className="oo-sans mt-4 space-y-1 text-[15px] text-(--oo-muted)">
                {facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}

            {variant && (
              <fieldset className="mt-8">
                <legend className="text-[17px] font-medium">
                  Colour <span className="text-(--oo-muted)">{variant.name}</span>
                </legend>
                <div className="mt-3 flex gap-3">
                  {variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVariantId(v.id)}
                      aria-pressed={v.id === variant.id}
                      aria-label={v.name}
                      title={v.name}
                      className={`h-10 w-10 rounded-full p-0 ring-offset-2 ring-offset-(--oo-bg) transition-shadow ${v.id === variant.id ? "ring-2 ring-(--oo-fg)" : "hover:ring-1 hover:ring-(--oo-muted)"}`}
                    >
                      {/* The colour sits on its own disc, outlined with an inset shadow: a border
                        here would make a gradient swatch repeat into the edge. */}
                      <span
                        className="block h-full w-full rounded-full"
                        style={{
                          background: v.swatch,
                          boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.15)",
                        }}
                      />
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <PieceActions product={product} variantName={variant?.name} />
          </div>
        </div>
      </div>
    </article>
  );
}
