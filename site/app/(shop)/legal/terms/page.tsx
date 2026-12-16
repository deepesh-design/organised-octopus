import type { Metadata } from "next";
import Link from "next/link";
import { storeHref } from "@/lib/store/config";
import { LEGAL_DOC, LEGAL_UPDATED, type LegalBlock } from "@/lib/store/legal";

export const metadata: Metadata = { title: LEGAL_DOC.title, description: LEGAL_DOC.intro };

/** Text with [label](href) links: #anchors on this page, internal paths through storeHref, others as plain links. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return part;
        const [, label, href] = m;
        return href.startsWith("/") ? (
          <Link key={i} href={storeHref(href)} className="underline underline-offset-2">
            {label}
          </Link>
        ) : (
          <a key={i} href={href} className="underline underline-offset-2" {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
            {label}
          </a>
        );
      })}
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (Array.isArray(block)) {
    return (
      <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-(--oo-muted)">
        {block.map((item) => (
          <li key={item}>
            <Rich text={item} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <p className="mt-3">
      <Rich text={block} />
    </p>
  );
}

// Terms and conditions: terms of sale, shipping, returns and privacy on one
// page (lib/store/legal.ts), with a contents list linking to each part.
export default function TermsPage() {
  return (
    <article className="grid gap-10 px-4 pt-20 md:px-6 md:pt-24 lg:grid-cols-12 lg:gap-6">
      <nav aria-label="Contents" className="lg:col-span-3">
        <div className="lg:sticky lg:top-28">
          <Link href={storeHref()} className="inline-flex items-center gap-3 text-[17px] font-medium">
            <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 8H2M8 1L1 8l7 7" />
            </svg>
            Back to shop
          </Link>
          <p className="oo-label mt-8">Contents</p>
          <ol className="mt-3 flex flex-col gap-2 text-[15px]">
            {LEGAL_DOC.parts.map((p, i) => (
              <li key={p.slug}>
                <a href={`#${p.slug}`} className="text-(--oo-muted) hover:text-(--oo-fg)">
                  <span className="tabular-nums">{i + 1}.</span> {p.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      <div className="lg:col-span-8 lg:col-start-5">
        <h1 className="text-[clamp(40px,5.2vw,80px)] leading-[0.95] font-bold tracking-[-0.045em]">{LEGAL_DOC.title}</h1>
        <p className="oo-sans mt-4 text-[14px] text-(--oo-muted)">Last updated {LEGAL_UPDATED}</p>
        <p className="mt-8 max-w-[52ch] text-[clamp(18px,1.6vw,22px)] leading-[1.3] font-medium">{LEGAL_DOC.intro}</p>

        {LEGAL_DOC.parts.map((part, i) => (
          <section key={part.slug} id={part.slug} aria-labelledby={`${part.slug}-title`} className="mt-20 scroll-mt-28 border-t-2 border-current pt-6">
            <h2 id={`${part.slug}-title`} className="text-[clamp(28px,3vw,44px)] leading-[1] font-bold tracking-[-0.04em]">
              <span className="tabular-nums">{i + 1}.</span> {part.title}
            </h2>
            <p className="mt-4 max-w-[52ch] text-[clamp(17px,1.4vw,20px)] leading-[1.3] font-medium">
              <Rich text={part.intro} />
            </p>
            <div className="oo-sans mt-8 max-w-[68ch] text-[16px] leading-[1.6]">
              {part.sections.map((s) => (
                <section key={s.title} className="mt-8 first:mt-0">
                  <h3 className="font-[family-name:var(--font-oo-display)] text-[21px] leading-tight font-semibold tracking-[-0.02em]">{s.title}</h3>
                  {s.body.map((b, j) => (
                    <Block key={j} block={b} />
                  ))}
                </section>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
