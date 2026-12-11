"use client";

import { emailUrl, whatsappUrl } from "@/lib/store/inquiry";
import type { Product } from "@/lib/store/products";
import { DeliveryNote } from "./CountryText";
import { useStore } from "./StoreProvider";

/** Piece-page actions, OUTFIT-spare: price line, one button, add to list, one note. */
export function InquireActions({ product }: { product: Product }) {
  const { country, inList, toggleList, setListOpen } = useStore();
  const listed = inList(product.slug);
  return (
    <div>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <a
          href={whatsappUrl([product], country)}
          target="_blank"
          rel="noreferrer"
          className="flex-1 bg-(--oo-fg) py-5 text-center text-xl text-(--oo-bg) transition-opacity hover:opacity-85"
        >
          Ask for a price
        </a>
        <button
          type="button"
          aria-pressed={listed}
          disabled={product.availability === "sold_out" && !listed}
          onClick={() => {
            if (!listed) setListOpen(true);
            toggleList(product.slug);
          }}
          className="flex-1 border-2 border-current py-[18px] text-xl transition-colors hover:bg-(--oo-fg) hover:text-(--oo-bg) disabled:cursor-not-allowed disabled:opacity-40"
        >
          {listed ? "In your cart ✓" : product.availability === "sold_out" ? "Sold out" : "Add to cart"}
        </button>
      </div>
      <div className="oo-sans mt-3 flex flex-wrap justify-between gap-2 text-[13px] text-(--oo-muted)">
        <DeliveryNote />
        <a href={emailUrl([product], country)} className="underline underline-offset-2">
          Ask by email
        </a>
      </div>
      <p className="oo-sans mt-8 text-[12px] leading-snug text-(--oo-muted)">
        Painted by hand, so each one varies. Photos are digital visualisations made from photographs of the piece.
      </p>
    </div>
  );
}
