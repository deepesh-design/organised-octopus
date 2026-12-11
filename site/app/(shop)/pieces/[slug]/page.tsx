import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InquireActions } from "@/components/store/InquireActions";
import { PieceImage } from "@/components/store/PieceImage";
import { homeAnchor, storeHref } from "@/lib/store/config";
import { getLiveProducts } from "@/lib/store/catalog";
import { availabilityLabel, spaceLabel, spaceSlug } from "@/lib/store/products";

// Only pieces that are on the site (see /dashboard/stock). In this app a piece
// switched on later still renders; the static export pins this list at build.
export const generateStaticParams = async () => (await getLiveProducts()).map((p) => ({ slug: p.slug }));

const findLive = async (slug: string) => (await getLiveProducts()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await findLive(slug);
  return p ? { title: p.name, description: `${p.description} Made by hand. Ask Organised Octopus for a price.` } : {};
}

export default async function PiecePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await findLive(slug);
  if (!product) notFound();
  const facts = [
    product.availability === "made_to_order" && product.leadTimeWeeks ? `Made to order in about ${product.leadTimeWeeks} weeks` : null,
    product.dimensions,
    product.materials,
  ].filter(Boolean) as string[];

  return (
    <>
      <article className="grid gap-10 px-4 pt-20 md:px-6 md:pt-24 lg:grid-cols-12 lg:gap-6">
        <div className="space-y-4 lg:col-span-7">
          {product.images.map((img, i) => (
            <div key={img.src} className="bg-(--oo-card)">
              <PieceImage image={img} sizes="(min-width: 1024px) 58vw, 100vw" eager={i === 0} className="aspect-[2/3] w-full object-cover" />
            </div>
          ))}
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <Link href={storeHref()} className="inline-flex items-center gap-3 text-[17px] font-medium">
              <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 8H2M8 1L1 8l7 7" />
              </svg>
              Back to shop
            </Link>
            <a href={homeAnchor(spaceSlug(product.space))} className="oo-label mt-8 block w-fit text-(--oo-muted)">
              {spaceLabel(product.space)}
            </a>
            <h1 className="mt-3 text-[clamp(48px,5.6vw,88px)] leading-[0.92] font-bold tracking-[-0.045em]">{product.name}</h1>
            <p className="mt-6 text-[clamp(28px,2.6vw,40px)] leading-none tracking-[-0.03em]">{availabilityLabel(product)}</p>
            <p className="mt-6 max-w-[34ch] text-[clamp(18px,1.5vw,22px)] leading-[1.25] font-medium">{product.description}</p>
            {facts.length > 0 && (
              <ul className="oo-sans mt-4 space-y-1 text-[15px] text-(--oo-muted)">
                {facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            <InquireActions product={product} />
          </div>
        </div>
      </article>

    </>
  );
}
