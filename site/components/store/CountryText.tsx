"use client";

import { useStore } from "./StoreProvider";

/** The one store switch (footer): "Store: India", opens the store picker. */
export function CountryButton({ className }: { className?: string }) {
  const { country, setCountryOpen } = useStore();
  return (
    <span className={className}>
      <span className="text-(--oo-muted)">Store: </span>
      <button type="button" onClick={() => setCountryOpen(true)} className="underline underline-offset-2 hover:no-underline">
        {country.name}
      </button>
    </span>
  );
}
