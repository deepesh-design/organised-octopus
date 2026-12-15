"use client";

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

/**
 * The pieces in the visitor's store. Until the store is known (the IP lookup
 * on a first visit) the grid keeps its place but stays invisible, so a US
 * visitor never glimpses the India catalogue.
 */
export function ProductGrid() {
  const { products, storeReady, country } = useStore();
  const pieces = products;
  // A new studio with few pieces: one or two large side by side; three or
  // four as one large piece with the rest beside it.
  const few = pieces.length <= 2;
  const small = !few && pieces.length <= 4;
  // Five to eight: an even four-across grid, every card the same size.
  const even = !few && !small && pieces.length <= 8;

  if (storeReady && pieces.length === 0) {
    const where = country.code === "US" ? "the United States" : country.name;
    return (
      <div className="grid gap-10 pt-4 pb-10 lg:grid-cols-12 lg:gap-6">
        <p className="text-[clamp(32px,4.6vw,64px)] leading-[0.95] font-bold tracking-[-0.045em] lg:col-span-7">
          Nothing here yet.
          <br />
          <span className="text-(--oo-muted)">The first pieces for {where} are still being made.</span>
        </p>
        {/* The footer's "Fresh from the studio." sign-up is the one form for this. */}
        <a href="#contact" className="oo-label oo-link-underline self-end justify-self-start lg:col-span-3 lg:col-start-10">
          Get an email when they’re ready
        </a>
      </div>
    );
  }

  return (
    <ul
      aria-hidden={!storeReady || undefined}
      inert={!storeReady || undefined}
      className={`${storeReady ? "" : "invisible"} grid grid-cols-2 items-start gap-x-4 gap-y-12 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-0`}
      aria-label="All pieces"
    >
      {pieces.map((p, i) => {
        const [col, span, mt, aspect] = few
          ? ([[1, 6, 0, "aspect-[2/3]"], [7, 6, 0, "aspect-[2/3]"]][i] as [number, number, number, string])
          : small
            ? ([[1, 6, 0, "aspect-[2/3]"], [7, 3, 0], [10, 3, 0], [7, 3, 80]][i] as [number, number, number, string?])
            : even
              ? ([[1, 3, 0], [4, 3, 0], [7, 3, 0], [10, 3, 0]][i % 4].map((v, k) => (k === 2 && i >= 4 ? 80 : v)) as [number, number, number])
              : LAYOUT[i % LAYOUT.length];
        const wide = span >= 4;
        return (
          <Reveal
            as="li"
            key={p.slug}
            delay={(i % 4) * 90}
            className={`${wide ? "col-span-2" : ""} lg:col-(--c) lg:mt-(--mt)`}
            style={{ ["--c" as string]: `${col} / span ${span}`, ["--mt" as string]: `${mt}px` }}
          >
            <ProductCard product={p} aspect={aspect} sizes={wide ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} />
          </Reveal>
        );
      })}
    </ul>
  );
}
