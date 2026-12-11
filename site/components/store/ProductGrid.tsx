"use client";

import { useEffect, useState } from "react";
import { SPACES, fitsSpace, spaceLabel, spaceSlug, type Space } from "@/lib/store/products";
import { cn } from "@/lib/utils";
import { ProductCard } from "./ProductCard";
import { Reveal } from "./Reveal";
import { useStore } from "./StoreProvider";

// Editorial placement on a 12-column grid (lg+), echoing OUTFIT's rhythm:
// a row of four, two small against one large, scattered small ones, then a
// large one with a small one dropped low. [column start, span, top offset,
// aspect]. Below lg it's a plain two-up grid, large cards spanning both.
const LAYOUT: [number, number, number, string?][] = [
  [1, 3, 0],
  [4, 3, 0],
  [7, 3, 0],
  [10, 3, 0],
  [1, 2, 140],
  [3, 2, 140],
  [7, 6, 140, "aspect-square"],
  [1, 2, 120],
  [5, 2, 120],
  [7, 2, 120],
  [1, 4, 140, "aspect-square"],
  [9, 2, 300],
  [1, 3, 140],
  [5, 4, 140, "aspect-square"],
  [10, 3, 260],
];

/** The pieces, filterable by where they belong (for home / for office), synced to the URL hash. */
export function ProductGrid() {
  const { products } = useStore();
  const [space, setSpace] = useState<Space | null>(null);

  useEffect(() => {
    const read = (e?: Event) => {
      const match = SPACES.find((s) => `#${spaceSlug(s)}` === location.hash) ?? null;
      setSpace(match);
      // #home / #office have no element of their own: bring the pieces into view.
      if (match) document.getElementById("pieces")?.scrollIntoView({ behavior: e ? "smooth" : "auto" });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const pieces = space ? products.filter((p) => fitsSpace(p, space)) : products;
  // A new studio with few pieces: one or two large side by side; three or
  // four as one large piece with the rest beside it.
  const few = pieces.length <= 2;
  const small = !few && pieces.length <= 4;
  // Five to eight: an even four-across grid, every card the same size.
  const even = !few && !small && pieces.length <= 8;
  const pick = (s: Space | null) => {
    setSpace(s);
    history.replaceState(null, "", s ? `#${spaceSlug(s)}` : location.pathname + location.search);
  };

  if (products.length === 0) return <p className="oo-label py-20">New pieces are on the way.</p>;

  return (
    <>
      {products.length > 2 && (
      <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2" role="group" aria-label="Filter by space">
        {[null, ...SPACES].map((r) => (
          <button
            key={r ?? "all"}
            type="button"
            onClick={() => pick(r)}
            aria-pressed={space === r}
            className={cn("oo-label transition-opacity", space === r ? "underline underline-offset-4" : "opacity-50 hover:opacity-100")}
          >
            {r ?? "All"} ({(r ? products.filter((p) => fitsSpace(p, r)) : products).length})
          </button>
        ))}
      </div>
      )}
      <ul key={space ?? "all"} className="grid grid-cols-2 items-start gap-x-4 gap-y-12 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-0" aria-label={space ? `Pieces ${spaceLabel(space).toLowerCase()}` : "All pieces"}>
        {pieces.map((p, i) => {
          const [col, span, mt, aspect] = few
            ? ([[1, 6, 0, "aspect-[2/3]"], [7, 6, 0, "aspect-[2/3]"]][i] as [number, number, number, string])
            : small
              ? ([[1, 6, 0, "aspect-[2/3]"], [7, 3, 0], [10, 3, 0], [7, 3, 80]][i] as [number, number, number, string?])
              : even
                ? ([[1, 3, 0], [4, 3, 0], [7, 3, 0], [10, 3, 0]][i % 4].map((v, k) => (k === 2 && i >= 4 ? 80 : v)) as [number, number, number])
                : space ? ([[1, 3, 0], [4, 3, 0], [7, 3, 0], [10, 3, 0]][i % 4] as [number, number, number]) : LAYOUT[i % LAYOUT.length];
          const wide = span >= 4;
          return (
            <Reveal
              as="li"
              key={p.slug}
              delay={(i % 4) * 90}
              className={`${wide ? "col-span-2" : ""} lg:col-(--c) lg:mt-(--mt)`}
              style={{ ["--c" as string]: `${col} / span ${span}`, ["--mt" as string]: `${space && !few && !small && !even && i >= 4 ? 80 : mt}px` }}
            >
              <ProductCard product={p} aspect={aspect} sizes={wide ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} />
            </Reveal>
          );
        })}
      </ul>
    </>
  );
}
