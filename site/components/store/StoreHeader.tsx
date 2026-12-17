"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ACCOUNT_URL, homeAnchor, isAccountPath, storeHref } from "@/lib/store/config";
import { LogoMark } from "./LogoMark";
import { useStore } from "./StoreProvider";
import { ThemeDots } from "./ThemeDots";

export function StoreHeader() {
  const { list, setListOpen, menuOpen, setMenuOpen } = useStore();
  const pathname = usePathname();

  // Close the menu on navigation.
  useEffect(() => setMenuOpen(false), [pathname, setMenuOpen]);

  const listButton = (
    <button type="button" onClick={() => { setMenuOpen(false); setListOpen(true); }} className="oo-link-underline pb-0.5 tabular-nums">
      Cart ({list.length})
    </button>
  );

  // Account and studio pages: just the logo and a way back, as on Shopify's customer accounts.
  if (isAccountPath(pathname)) {
    return (
      <header className="mx-auto flex w-full max-w-[1180px] items-center justify-between px-4 pt-6 pb-2 md:px-10 md:pt-8">
        <Link href={storeHref()} aria-label="Organised Octopus — home">
          <LogoMark className="h-[24px] w-auto md:h-[28px]" />
        </Link>
        <a href={homeAnchor("pieces")} className="oo-sans text-[15px] underline-offset-4 hover:underline">
          Back to shop
        </a>
      </header>
    );
  }

  return (
    <>
      <header className={`${menuOpen ? "text-(--oo-bg)" : "oo-header"} pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 pt-5 md:px-6 md:pt-7`}>
        <Link href={storeHref()} className="pointer-events-auto" aria-label="Organised Octopus — home">
          <LogoMark className="h-[22px] w-auto md:h-[26px]" />
        </Link>
        <nav className="pointer-events-auto hidden items-center gap-16 pr-[130px] text-[22px] leading-none font-medium tracking-[-0.01em] md:flex" aria-label="Store">
          <a href={homeAnchor("pieces")} className="oo-link-underline pb-0.5">
            Shop
          </a>
          {ACCOUNT_URL && (
            <a href={ACCOUNT_URL} className="oo-link-underline pb-0.5">
              Account
            </a>
          )}
          {listButton}
        </nav>
        <div className="pointer-events-auto flex items-center gap-6 text-base font-medium md:hidden">
          <button type="button" onClick={() => setListOpen(true)} className="tabular-nums">
            Cart ({list.length})
          </button>
          <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="oo-menu" className="min-w-[3rem] text-right">
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </header>
      <ThemeDots className="fixed top-[30px] right-6 z-40 hidden md:flex" />

      <div id="oo-menu" className={`oo-menu fixed inset-0 z-30 bg-(--oo-fg) px-4 pt-28 text-(--oo-bg) md:hidden ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen} inert={!menuOpen}>
        <nav className="flex flex-col items-start gap-4 text-5xl font-semibold tracking-[-0.03em]" aria-label="Store menu">
          <a href={homeAnchor("pieces")} onClick={() => setMenuOpen(false)}>Shop</a>
          {ACCOUNT_URL && <a href={ACCOUNT_URL}>Account</a>}
          {listButton}
        </nav>
        <div className="mt-10">
          <ThemeDots size="lg" />
        </div>
      </div>
    </>
  );
}
