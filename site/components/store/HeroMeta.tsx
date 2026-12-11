"use client";

import { CONTACT } from "@/lib/store/config";
import { useStore } from "./StoreProvider";

export const WHY = "Art that works, made slowly by hand. Every piece is printed, painted and finished by one person, and takes weeks.";

/** The strip under the logo, as on OUTFIT: name / why / two links / ©. */
export function HeroMeta() {
  const { setCountryOpen } = useStore();
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 pt-6 lg:grid-cols-12">
      <p className="oo-label lg:col-span-3">Organised Octopus</p>
      <div className="col-span-2 row-start-2 lg:col-span-5 lg:col-start-4 lg:row-start-1">
        <p className="oo-label">Why</p>
        <p className="mt-6 max-w-[40ch] text-[15px] leading-[1.15] font-medium">{WHY}</p>
      </div>
      <div className="flex flex-col items-start gap-6 lg:col-span-3 lg:col-start-10">
        <a
          href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent("Hi Organised Octopus, I have an idea for a commission.")}`}
          target="_blank"
          rel="noreferrer"
          className="oo-label oo-link-underline"
        >
          Commissions
        </a>
        <button type="button" onClick={() => setCountryOpen(true)} className="oo-label oo-link-underline">
          Delivery &amp; inquiries
        </button>
      </div>
      <p className="oo-label col-start-2 text-right lg:col-span-1 lg:col-start-12">© 2026</p>
    </div>
  );
}
