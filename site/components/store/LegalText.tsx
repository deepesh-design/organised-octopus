import Link from "next/link";
import { storeHref } from "@/lib/store/config";
import type { LegalBlock } from "@/lib/store/legal";

/**
 * Text with [label](href) links: #anchors (or onAnchor, inside the checkout's
 * policy window), internal paths through storeHref, others as plain links.
 */
export function Rich({ text, onAnchor }: { text: string; onAnchor?: (slug: string) => void }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return part;
        const [, label, href] = m;
        if (href.startsWith("#") && onAnchor) {
          return (
            <button key={i} type="button" onClick={() => onAnchor(href.slice(1))} className="underline underline-offset-2">
              {label}
            </button>
          );
        }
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

export function Block({ block, onAnchor }: { block: LegalBlock; onAnchor?: (slug: string) => void }) {
  if (Array.isArray(block)) {
    return (
      <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-(--oo-muted)">
        {block.map((item) => (
          <li key={item}>
            <Rich text={item} onAnchor={onAnchor} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <p className="mt-3">
      <Rich text={block} onAnchor={onAnchor} />
    </p>
  );
}
