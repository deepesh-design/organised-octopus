import Link from "next/link";
import { storeHref } from "@/lib/store/config";

export default function StoreNotFound() {
  return (
    <section className="px-4 pt-40 md:px-6">
      <p className="oo-label">404</p>
      <h1 className="mt-6 text-[clamp(48px,8vw,120px)] leading-[0.9] font-medium tracking-[-0.05em]">This one doesn&rsquo;t have a place. Yet.</h1>
      <Link href={storeHref()} className="oo-link-underline mt-10 inline-block text-2xl">
        See all pieces &rarr;
      </Link>
    </section>
  );
}
