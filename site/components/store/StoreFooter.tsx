"use client";

import { CONTACT, STORE_LINKS, homeAnchor } from "@/lib/store/config";
import { SPACES, spaceSlug } from "@/lib/store/products";
import { CountryButton } from "./CountryText";
import { WHY } from "./HeroMeta";
import { FitText } from "./FitText";
import { useStore } from "./StoreProvider";

/** OUTFIT's closing statement: thick rule, two-line claim, giant ©26. */
export function ClosingStatement() {
  return (
    <section className="px-4 pt-32 md:px-6 md:pt-48" aria-label="Organised Octopus">
      <div className="oo-rule" />
      <div className="mt-6 flex flex-col justify-between gap-8 md:flex-row md:items-start">
        <p className="text-[clamp(44px,6.2vw,96px)] leading-[0.92] font-semibold tracking-[-0.045em]">
          Give everything a place.
          <br />
          Make room for strange.
        </p>
        <p className="text-[clamp(88px,13vw,200px)] leading-[0.8] font-semibold tracking-[-0.05em] tabular-nums" aria-label="Copyright 2026">
          ©26
        </p>
      </div>
      <p className="mt-24 max-w-[48ch] text-[clamp(20px,1.9vw,26px)] leading-[1.25] font-medium tracking-[-0.01em] md:mt-40">
        {WHY}
      </p>
    </section>
  );
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-lg font-semibold tracking-[-0.01em]">{title}</h2>
      <ul className="oo-sans mt-4 space-y-2 text-[14px]">{children}</ul>
    </div>
  );
}

/**
 * Footer modelled on matchayama.com — a raised card with a call to action
 * (here the studio's "Say hello" in place of a newsletter), five link
 * columns, a bottom row with the delivery-country switch, and the brand line
 * set edge to edge — filled with organisedoctopus.com's content.
 */
export function StoreFooter() {
  const { setCountryOpen, setListOpen, list } = useStore();

  return (
    <footer className="px-4 pt-16 pb-4 md:px-6 md:pb-6">
      <div className="bg-(--oo-card) shadow-[0_10px_40px_-20px_rgba(0,0,0,0.25)]">
        <div className="grid gap-8 border-b border-(--oo-line) px-6 py-10 md:grid-cols-2 md:px-10 md:py-12">
          <div>
            <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Say hello</h2>
            <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">Ask about a piece, a commission or a project. One person reads every message.</p>
          </div>
          <div className="flex flex-col gap-3 md:items-end md:justify-center">
            <a href={`mailto:${CONTACT.email}`} className="border-b border-current pb-1 text-xl tracking-[-0.01em] md:text-2xl">
              {CONTACT.email}
            </a>
            <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" className="oo-sans text-[14px] underline underline-offset-2">
              Or message us on WhatsApp
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 px-6 py-10 md:grid-cols-3 md:px-10">
          <Column title="Shop">
            <li>
              <a href={homeAnchor("pieces")} className="hover:underline">
                All
              </a>
            </li>
            {SPACES.map((s) => (
              <li key={s}>
                <a href={homeAnchor(spaceSlug(s))} className="hover:underline">
                  {s}
                </a>
              </li>
            ))}
          </Column>
          <Column title="Inquiries">
            <li>
              <button type="button" onClick={() => setListOpen(true)} className="tabular-nums hover:underline">
                Inquiry list ({list.length})
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setCountryOpen(true)} className="hover:underline">
                Delivery country
              </button>
            </li>
            <li>
              <a href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent("Hi Organised Octopus, I have an idea for a commission.")}`} target="_blank" rel="noreferrer" className="hover:underline">
                Commissions
              </a>
            </li>
          </Column>
          <Column title="Socials">
            {STORE_LINKS.socials.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="hover:underline" target={l.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                  {l.label}
                </a>
              </li>
            ))}
          </Column>
        </div>

        <div className="oo-sans flex flex-col gap-5 px-6 pt-4 pb-2 text-[13px] md:flex-row md:items-center md:justify-between md:px-10">
          <p>© 2026 Organised Octopus</p>
          <CountryButton withMeta />
        </div>

        <div className="px-6 pb-6 md:px-10 md:pb-8">
          <FitText className="leading-[1.1] font-semibold tracking-[-0.045em]" fallback="9vw">
            make room for strange.
          </FitText>
        </div>
      </div>
    </footer>
  );
}
