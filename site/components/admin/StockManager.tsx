"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/store/products";
import { cn } from "@/lib/utils";
import { btn, field, labelCls } from "./ui";

type Draft = {
  name: string;
  description: string;
  space: Product["space"];
  visible: boolean;
  availability: Product["availability"];
  stock_qty: string;
  lead_time_weeks: string;
  dimensions: string;
  materials: string;
  sort_order: string;
};

const toDraft = (p: Product): Draft => ({
  name: p.name,
  description: p.description,
  space: p.space,
  visible: p.visible,
  availability: p.availability,
  stock_qty: p.stockQty?.toString() ?? "",
  lead_time_weeks: p.leadTimeWeeks?.toString() ?? "",
  dimensions: p.dimensions,
  materials: p.materials,
  sort_order: p.sortOrder.toString(),
});

/** Every piece in lib/store/products.ts, with the stock settings that decide what the shop shows. */
export function StockManager({ products, canSave }: { products: Product[]; canSave: boolean }) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => Object.fromEntries(products.map((p) => [p.slug, toDraft(p)])));
  const [saved, setSaved] = useState<Record<string, Draft>>(drafts);
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ slug: string; text: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "on" | "off">("all");

  const onSite = useMemo(() => Object.values(saved).filter((d) => d.visible).length, [saved]);
  const shown = products.filter((p) => filter === "all" || (filter === "on" ? drafts[p.slug].visible : !drafts[p.slug].visible));
  const set = (slug: string, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [slug]: { ...d[slug], ...patch } }));

  async function save(slug: string) {
    setSaving(slug);
    const d = drafts[slug];
    const res = await fetch(`/api/admin/pieces/${slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...d,
        stock_qty: d.stock_qty === "" ? null : Number(d.stock_qty),
        lead_time_weeks: d.lead_time_weeks === "" ? null : Number(d.lead_time_weeks),
        sort_order: Number(d.sort_order || 0),
      }),
    }).catch(() => null);
    setSaving(null);
    const body = await res?.json().catch(() => ({}));
    if (res?.ok) {
      setSaved((s) => ({ ...s, [slug]: d }));
      setNotice({ slug, text: d.visible ? "Saved — in the shop" : "Saved — hidden" });
    } else {
      setNotice({ slug, text: body?.error ?? "Couldn’t save. Check your connection." });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="oo-sans text-[15px] text-(--oo-muted)">
          {onSite} of {products.length} pieces in the shop
        </p>
        <div className="flex gap-4" role="group" aria-label="Filter pieces">
          {(["all", "on", "off"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={cn("oo-label", filter === f ? "underline underline-offset-4" : "opacity-50 hover:opacity-100")}
            >
              {f === "all" ? "All" : f === "on" ? "In the shop" : "Hidden"}
            </button>
          ))}
        </div>
      </div>

      {shown.map((p) => {
        const d = drafts[p.slug];
        const dirty = JSON.stringify(d) !== JSON.stringify(saved[p.slug]);
        const id = (k: string) => `${p.slug}-${k}`;
        return (
          <section key={p.slug} className={cn("border border-(--oo-line) p-4", !d.visible && "opacity-75")}>
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="flex shrink-0 gap-2">
                {p.images.slice(0, 2).map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element -- small static thumbnails from public/
                  <img key={img.src} src={img.sm} alt={img.alt} className="h-28 w-[75px] object-cover" />
                ))}
              </div>
              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2 text-[17px] font-medium">
                    <input type="checkbox" className="h-4 w-4 accent-current" checked={d.visible} onChange={(e) => set(p.slug, { visible: e.target.checked })} />
                    In the shop
                  </label>
                  <a href={`/pieces/${p.slug}`} target="_blank" rel="noreferrer" className="oo-sans text-[13px] text-(--oo-muted) underline underline-offset-2">
                    {d.visible ? "View piece" : p.slug}
                  </a>
                </div>
                <div>
                  <label htmlFor={id("name")} className={labelCls}>Name</label>
                  <input id={id("name")} className={field} value={d.name} onChange={(e) => set(p.slug, { name: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={id("space")} className={labelCls}>For</label>
                    <select id={id("space")} className={field} value={d.space} onChange={(e) => set(p.slug, { space: e.target.value as Draft["space"] })}>
                      <option value="Home">Home</option>
                      <option value="Office">Office</option>
                      <option value="Both">Both</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor={id("order")} className={labelCls}>Order</label>
                    <input id={id("order")} className={field} inputMode="numeric" value={d.sort_order} onChange={(e) => set(p.slug, { sort_order: e.target.value })} />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={id("desc")} className={labelCls}>One-line description</label>
                  <textarea id={id("desc")} className={field} rows={2} value={d.description} onChange={(e) => set(p.slug, { description: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <div>
                    <label htmlFor={id("avail")} className={labelCls}>Availability</label>
                    <select id={id("avail")} className={field} value={d.availability} onChange={(e) => set(p.slug, { availability: e.target.value as Draft["availability"] })}>
                      <option value="made_to_order">Made to order</option>
                      <option value="in_stock">In stock</option>
                      <option value="sold_out">Sold out</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor={id("qty")} className={labelCls}>In stock (qty)</label>
                    <input id={id("qty")} className={field} inputMode="numeric" placeholder="—" value={d.stock_qty} disabled={d.availability !== "in_stock"} onChange={(e) => set(p.slug, { stock_qty: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor={id("lead")} className={labelCls}>Lead time (weeks)</label>
                    <input id={id("lead")} className={field} inputMode="numeric" placeholder="—" value={d.lead_time_weeks} onChange={(e) => set(p.slug, { lead_time_weeks: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label htmlFor={id("dims")} className={labelCls}>Dimensions</label>
                  <input id={id("dims")} className={field} placeholder="H 152 cm (5 ft)" value={d.dimensions} onChange={(e) => set(p.slug, { dimensions: e.target.value })} />
                </div>
                <div>
                  <label htmlFor={id("mat")} className={labelCls}>Materials</label>
                  <input id={id("mat")} className={field} placeholder="Painted PLA, cast concrete" value={d.materials} onChange={(e) => set(p.slug, { materials: e.target.value })} />
                </div>
                <div className="flex items-center justify-end gap-3 sm:col-span-2">
                  {notice?.slug === p.slug && !dirty && (
                    <span className="oo-sans text-[13px]" role="status">
                      {notice.text}
                    </span>
                  )}
                  {dirty && <span className="oo-sans text-[13px] text-(--oo-muted)">Unsaved changes</span>}
                  <button type="button" className={btn} onClick={() => save(p.slug)} disabled={!canSave || !dirty || saving === p.slug}>
                    {saving === p.slug ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
