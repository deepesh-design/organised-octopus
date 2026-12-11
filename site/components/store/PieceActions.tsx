"use client";

import type { Product } from "@/lib/store/products";
import { NotifyForm } from "./NotifyForm";
import { useStore } from "./StoreProvider";

/** Piece-page actions, OUTFIT-spare: out of stock → an email field to hear when it's back; otherwise add to cart. */
export function PieceActions({ product }: { product: Product }) {
  const { country, setCountryOpen, inList, toggleList, setListOpen } = useStore();
  const listed = inList(product.slug);
  return (
    <div>
      {product.availability === "sold_out" ? (
        <NotifyForm piece={product.name} label="Get notified when it’s back." className="mt-10" />
      ) : (
        <button
          type="button"
          aria-pressed={listed}
          onClick={() => {
            if (!listed) setListOpen(true);
            toggleList(product.slug);
          }}
          className="mt-10 block w-full bg-(--oo-fg) py-5 text-center text-xl text-(--oo-bg) transition-opacity hover:opacity-85"
        >
          {listed ? "In your cart ✓" : "Add to cart"}
        </button>
      )}
      <p className="oo-sans mt-6 text-[13px] text-(--oo-muted)">
        Delivering to {country.name}.{" "}
        <button type="button" onClick={() => setCountryOpen(true)} className="underline underline-offset-2">
          Change
        </button>
      </p>
      <p className="oo-sans mt-6 text-[12px] leading-snug text-(--oo-muted)">
        Painted by hand, so each one varies. Photos are digital visualisations made from photographs of the piece.
      </p>
    </div>
  );
}
