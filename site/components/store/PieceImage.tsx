import { asset } from "@/lib/store/config";
import type { PieceImage as Img } from "@/lib/store/products";

/** Product photo with the repo's 600px "sm" variant in srcset. Plain <img> so it works in the static export too. */
export function PieceImage({ image, sizes, className, eager = false }: { image: Img; sizes: string; className?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static-export friendly; files are pre-sized webp
    <img
      src={asset(image.src)}
      srcSet={`${asset(image.sm)} 600w, ${asset(image.src)} 1200w`}
      sizes={sizes}
      alt={image.alt}
      width={1200}
      height={1200}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
