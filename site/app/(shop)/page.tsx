import { HeroMeta } from "@/components/store/HeroMeta";
import { LogoLockup } from "@/components/store/LogoLockup";
import { ProductGrid } from "@/components/store/ProductGrid";

// Kept as spare as OUTFIT's home page: logo, one-line "why", the pieces.
// The closing statement and footer come from the layout.
export default function StorePage() {
  return (
    <>
      <section className="px-4 pt-20 md:px-6 md:pt-[96px]">
        <h1 className="sr-only">Organised Octopus: art that works, made slowly by hand</h1>
        <div aria-hidden="true">
          <LogoLockup className="block h-auto w-full" />
        </div>
        <div className="oo-rule mt-5 md:mt-7" />
        <HeroMeta />
      </section>

      <section id="pieces" className="scroll-mt-24 px-4 pt-16 md:px-6 md:pt-20" aria-label="Pieces">
        <span id="collection" className="block scroll-mt-24" aria-hidden="true" />
        <ProductGrid />
      </section>
    </>
  );
}
