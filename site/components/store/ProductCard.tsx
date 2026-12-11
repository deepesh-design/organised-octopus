"use client";

import Link from "next/link";
import { storeHref } from "@/lib/store/config";
import { availabilityLabel, spaceTag, studioImage, type Product } from "@/lib/store/products";
import { PieceImage } from "./PieceImage";

/** OUTFIT card: the piece in a real setting, wiping to its studio shot on hover. */
export function ProductCard({ product, aspect = "aspect-[2/3]", sizes = "(min-width: 1024px) 25vw, 50vw" }: { product: Product; aspect?: string; sizes?: string }) {
  return (
    <Link href={storeHref(`/pieces/${product.slug}`)} className="oo-card group block" data-cursor="view">
      <div className={`oo-card-media ${aspect}`}>
        <PieceImage image={product.images[0]} sizes={sizes} />
        <div className="oo-card-back" aria-hidden="true">
          <PieceImage image={studioImage(product)} sizes={sizes} low />
        </div>
      </div>
      <div className="mt-3 flex flex-col justify-between gap-1 text-lg leading-5 font-medium md:flex-row md:gap-4">
        <p>{product.name}</p>
        <p className="shrink-0 text-(--oo-muted)">{availabilityLabel(product)}</p>
      </div>
      <div className="mt-1.5 flex items-center gap-1 text-[11px] uppercase">
        <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
        <span>{spaceTag(product.space)}</span>
      </div>
    </Link>
  );
}
