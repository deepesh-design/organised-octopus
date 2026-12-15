import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PieceView } from "@/components/store/PieceView";
import { getLiveProducts } from "@/lib/store/catalog";

// Only pieces that are on the site (see /dashboard/stock). In this app a piece
// switched on later still renders; the static export pins this list at build.
export const generateStaticParams = async () => (await getLiveProducts()).map((p) => ({ slug: p.slug }));

const findLive = async (slug: string) => (await getLiveProducts()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await findLive(slug);
  return p ? { title: p.name, description: `${p.description} Printed, painted and finished by hand by Organised Octopus.` } : {};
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

  return <PieceView product={product} facts={facts} />;
}
