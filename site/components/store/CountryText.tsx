"use client";

import { deliveryNote } from "@/lib/store/countries";
import { useStore } from "./StoreProvider";

/** "Delivery to Germany is quoted with your inquiry." — follows the selected country. */
export function DeliveryNote({ className }: { className?: string }) {
  const { country } = useStore();
  return (
    <p className={className} aria-live="polite">
      {deliveryNote(country)}
    </p>
  );
}

/** Opens the country picker, labelled with the current country. */
export function CountryButton({ className, withMeta = false }: { className?: string; withMeta?: boolean }) {
  const { country, setCountryOpen } = useStore();
  return (
    <span className={className}>
      <button type="button" onClick={() => setCountryOpen(true)} className="underline underline-offset-2 hover:no-underline">
        {country.name}
      </button>
      {withMeta && <span className="text-(--oo-muted)"> (delivery quoted on inquiry / English)</span>}
    </span>
  );
}
