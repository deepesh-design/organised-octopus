import { Cursor } from "./Cursor";
import { CountryModal } from "./CountryModal";
import { InquiryDrawer } from "./InquiryDrawer";
import { Intro } from "./Intro";
import { PageTransition } from "./PageTransition";
import { SmoothScroll } from "./SmoothScroll";
import { ClosingStatement, StoreFooter } from "./StoreFooter";
import { StoreHeader } from "./StoreHeader";
import { StoreProvider } from "./StoreProvider";
import type { Product } from "@/lib/store/products";
import type { Theme } from "@/lib/store/theme";

/**
 * Everything around a shop page. Shared by app/(shop)/layout.tsx (server
 * passes cookie values) and the static export's root layout (passes none;
 * the client resolves them).
 */
export function StoreShell({
  children,
  products,
  initialTheme,
  initialCountry,
  ipCountry,
  showIntro,
}: {
  children: React.ReactNode;
  /** Pieces on the site, from getLiveProducts(). */
  products: Product[];
  initialTheme?: Theme;
  initialCountry?: string | null;
  ipCountry?: string | null;
  /** Known on the server from the session cookie; undefined → decided client-side. */
  showIntro?: boolean;
}) {
  return (
    <StoreProvider products={products} initialTheme={initialTheme} initialCountry={initialCountry} ipCountry={ipCountry}>
      {showIntro !== false && <Intro server={showIntro} />}
      <a href="#oo-main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[70] focus:bg-(--oo-fg) focus:px-3 focus:py-2 focus:text-(--oo-bg)">
        Skip to content
      </a>
      <StoreHeader />
      {/* main + footer scale away together during a page change (PageTransition). */}
      <div id="oo-page" className="flex flex-1 flex-col">
        <main id="oo-main" className="flex-1">
          {children}
          <ClosingStatement />
        </main>
        <StoreFooter />
      </div>
      <InquiryDrawer />
      <CountryModal />
      <Cursor />
      <PageTransition />
      <SmoothScroll />
    </StoreProvider>
  );
}
