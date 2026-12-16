import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { storeHref } from "@/lib/store/config";
import { LEGAL_PAGES, LEGAL_UPDATED, getLegalPage, type LegalBlock } from "@/lib/store/legal";

export const generateStaticParams = () => LEGAL_PAGES.map((p) => ({ slug: p.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getLegalPage((await params).slug);
  return page ? { title: page.title, description: page.intro.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") } : {};
}

/** Text with [label](href) links: internal ones through storeHref, mailto as plain links. */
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
          <a key={i} href={href} className="underline underline-offset-2">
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

// Terms, privacy, shipping, returns and company details (lib/store/legal.ts).
export default async function LegalPageView({ params }: { params: Promise<{ slug: string }> }) {
  const page = getLegalPage((await params).slug);
  if (!page) notFound();

  return (
    <article className="grid gap-10 px-4 pt-20 md:px-6 md:pt-24 lg:grid-cols-12 lg:gap-6">
      <nav aria-label="Legal" className="lg:col-span-3">
        <div className="lg:sticky lg:top-28">
          <Link href={storeHref()} className="inline-flex items-center gap-3 text-[17px] font-medium">
            <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 8H2M8 1L1 8l7 7" />
            </svg>
            Back to shop
          </Link>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[15px] lg:flex-col">
            {LEGAL_PAGES.map((p) => (
              <li key={p.slug}>
                <Link
                  href={storeHref(`/legal/${p.slug}`)}
                  aria-current={p.slug === page.slug ? "page" : undefined}
                  className={p.slug === page.slug ? "underline underline-offset-4" : "text-(--oo-muted) hover:text-(--oo-fg)"}
                >
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="lg:col-span-8 lg:col-start-5">
        <h1 className="text-[clamp(40px,5.2vw,80px)] leading-[0.95] font-bold tracking-[-0.045em]">{page.title}</h1>
        <p className="oo-sans mt-4 text-[14px] text-(--oo-muted)">Last updated {LEGAL_UPDATED}</p>
        <p className="mt-8 max-w-[52ch] text-[clamp(18px,1.6vw,22px)] leading-[1.3] font-medium">
          <Rich text={page.intro} />
        </p>
        <div className="oo-sans mt-12 max-w-[68ch] text-[16px] leading-[1.6]">
          {page.sections.map((s) => (
            <section key={s.title} className="mt-10 first:mt-0">
              <h2 className="font-[family-name:var(--font-oo-display)] text-[22px] leading-tight font-semibold tracking-[-0.02em]">{s.title}</h2>
              {s.body.map((b, i) => (
                <Block key={i} block={b} />
              ))}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
