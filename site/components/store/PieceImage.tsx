import { asset } from "@/lib/store/config";
import type { PieceImage as Img } from "@/lib/store/products";

const avif = (src: string) => src.replace(/\.webp$/, ".avif");

/**
 * Product photo: AVIF (about half the size) with a WebP fallback, each in a
 * 600px and 1200px width (made by scripts/optimize-images.mjs, which must be
 * re-run after adding photos). Plain <picture> so it works in the static
 * export too; display: contents keeps the wrapper out of layout.
 */
export function PieceImage({
  image,
  sizes,
  className,
  eager = false,
  low = false,
}: {
  image: Img;
  sizes: string;
  className?: string;
  eager?: boolean;
  /** Not seen until later (a card's hover photo): fetch after everything else. */
  low?: boolean;
}) {
  return (
    <picture style={{ display: "contents" }}>
      <source type="image/avif" srcSet={`${asset(avif(image.sm))} 600w, ${asset(avif(image.src))} 1200w`} sizes={sizes} />
      <img
        src={asset(image.src)}
        srcSet={`${asset(image.sm)} 600w, ${asset(image.src)} 1200w`}
        sizes={sizes}
        alt={image.alt}
        width={1200}
        height={1800}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : low ? "low" : undefined}
        decoding="async"
        className={className}
      />
    </picture>
  );
}
