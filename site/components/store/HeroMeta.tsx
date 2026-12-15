"use client";

import { CONTACT } from "@/lib/store/config";

/** The brand's one tagline: shown once on the page, here. */
export const TAGLINE = ["Your home,", "your little art studio."] as const;

/** The footer's line about the studio. */
export const ABOUT = "An independent design studio making sculptural furniture and objects. Each piece is printed, painted and finished by hand, one at a time.";

/** The strip under the logo, as on OUTFIT: name / tagline and intro / commissions / ©. */
export function HeroMeta() {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 pt-6 lg:grid-cols-12">
      <p className="oo-label lg:col-span-3">Organised Octopus</p>
      <div className="col-span-2 row-start-2 lg:col-span-5 lg:col-start-4 lg:row-start-1">
        <h1 className="text-[clamp(26px,2.4vw,34px)] leading-[0.95] font-semibold tracking-[-0.035em]">
          {TAGLINE[0]}
          <br />
          {TAGLINE[1]}
        </h1>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.15] font-medium text-balance">Sometimes all you need is a little change in your surroundings to change how you spend your day.</p>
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
      </div>
      <p className="oo-label col-start-2 text-right lg:col-span-1 lg:col-start-12">© 2026</p>
    </div>
  );
}
