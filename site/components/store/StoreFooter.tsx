"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { COMPANY, COPYRIGHT_YEAR } from "@/lib/store/company";
import { CONTACT, STORE_LINKS, homeAnchor, isQuietPath, storeHref } from "@/lib/store/config";
import { CountryButton } from "./CountryText";
import { ABOUT } from "./HeroMeta";
import { FitText } from "./FitText";
import { NotifyForm } from "./NotifyForm";
import { PoliciesModal } from "./PoliciesModal";
import { commissionEmailUrl } from "@/lib/store/inquiry";
import { useStore } from "./StoreProvider";

/** Account and checkout keep to the point, as on Shopify: no closing block or big footer there. */
const useIsQuiet = () => isQuietPath(usePathname());

/** OUTFIT's closing block: thick rule, a line about the studio, giant ©26. No second slogan: the tagline lives at the top. */
export function ClosingStatement() {
  if (useIsQuiet()) return null;
  return (
    <section className="px-4 pt-32 md:px-6 md:pt-48" aria-label="Organised Octopus">
      <div className="oo-rule" />
      <div className="mt-6 flex flex-col justify-between gap-8 md:flex-row md:items-start">
        <p className="max-w-[34ch] text-[clamp(22px,2.2vw,32px)] leading-[1.15] font-medium tracking-[-0.02em]">{ABOUT}</p>
        <p className="text-[clamp(88px,13vw,200px)] leading-[0.8] font-semibold tracking-[-0.05em] tabular-nums" aria-label="Copyright 2026">
          ©26
        </p>
      </div>
    </section>
  );
}

/** The account page's footer, as on Shopify's customer accounts: the store, and the policies in a window. */
function SlimFooter() {
  const [policy, setPolicy] = useState<string | null>(null);
  const close = useCallback((slug: string | null) => setPolicy(slug), []);
  return (
    <footer className="oo-sans mx-auto w-full max-w-[1180px] px-4 pt-20 pb-8 text-[14px] md:px-10">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-(--oo-line) pt-5">
        <CountryButton />
        <button type="button" onClick={() => setPolicy("terms")} className="underline underline-offset-2 hover:no-underline">
          Terms and policies
        </button>
        <span className="text-(--oo-muted)">© {COPYRIGHT_YEAR} Organised Octopus™</span>
      </div>
      <PoliciesModal open={policy} onChange={close} />
    </footer>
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
 * (a sign-up for new pieces, as matchayama's newsletter), link
 * columns, a bottom row with the delivery-country switch, and the brand line
 * set edge to edge — filled with organisedoctopus.com's content.
 */
export function StoreFooter() {
  const { setListOpen, list } = useStore();
  const pathname = usePathname();
  if (isQuietPath(pathname)) return pathname?.includes("/checkout") ? null : <SlimFooter />;

  return (
    <footer id="contact" className="px-4 pt-16 pb-4 md:px-6 md:pb-6">
      <div className="bg-(--oo-card) shadow-[0_10px_40px_-20px_rgba(0,0,0,0.25)]">
        <div className="grid gap-8 border-b border-(--oo-line) px-6 py-10 md:grid-cols-2 md:px-10 md:py-12">
          <div>
            <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Fresh from the studio.</h2>
            <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">An occasional email when something new is ready.</p>
          </div>
          <NotifyForm label="Your email" button="Keep me posted" className="md:self-center" />
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 px-6 py-10 md:grid-cols-3 md:px-10">
          <Column title="Shop">
            <li>
              <a href={homeAnchor("pieces")} className="hover:underline">
                All pieces
              </a>
            </li>
            <li>
              <button type="button" onClick={() => setListOpen(true)} className="tabular-nums hover:underline">
                Cart ({list.length})
              </button>
            </li>
            <li>
              <a href={commissionEmailUrl} className="hover:underline">
                Commissions
              </a>
            </li>
          </Column>
          <Column title="Help">
            <li>
              <a href={`mailto:${CONTACT.email}`} className="hover:underline">
                Contact us
              </a>
              <span className="block text-(--oo-muted) [overflow-wrap:anywhere]">
                {/* On phones it breaks after the @, not mid-word. */}
                {CONTACT.email.split("@")[0]}@<wbr />
                {CONTACT.email.split("@")[1]}
              </span>
            </li>
            <li>
              <Link href={storeHref("/legal/terms")} className="hover:underline">
                Terms &amp; conditions
              </Link>
              <span className="block text-(--oo-muted)">Shipping, returns, privacy</span>
            </li>
          </Column>
          <Column title="Socials">
            {STORE_LINKS.socials
              .filter((l) => l.label !== "Email")
              .map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="hover:underline" target={l.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
          </Column>
        </div>

        <div className="oo-sans flex flex-col gap-5 px-6 pt-4 pb-2 text-[13px] md:flex-row md:items-center md:justify-between md:px-10">
          <p>
            © {COPYRIGHT_YEAR} Organised Octopus™, a brand of {COMPANY.legalName}. All rights reserved.
          </p>
          <CountryButton />
        </div>

        <div className="px-6 pb-6 md:px-10 md:pb-8">
          <FitText className="leading-[1.1] font-semibold tracking-[-0.045em]" fallback="9vw">
            The art of living with objects
          </FitText>
        </div>
      </div>
    </footer>
  );
}
