// Server-only: merges stock settings from Supabase's `store_pieces` table
// over the catalogue in lib/store/products.ts. Import only from server
// components and route handlers (it uses the service-role client).
//
// Without Supabase configured, or before migration 0009 has run, it falls
// back to the file's defaults, so the storefront always renders. That is
// also what the static export uses unless it is built with Supabase env vars.

import { createAdminClient } from "@/lib/supabase/admin";
import { AVAILABILITY, PRODUCTS, type Availability, type Product, type Space } from "./products";

export type StockRow = {
  slug: string;
  name: string;
  description: string;
  space: Space;
  visible: boolean;
  availability: Availability;
  stock_qty: number | null;
  lead_time_weeks: number | null;
  dimensions: string;
  materials: string;
  sort_order: number;
  updated_at?: string;
};

export type Catalog = {
  /** Every piece, hidden ones included, in display order. */
  products: Product[];
  /** Where stock settings came from. */
  source: "database" | "defaults";
  /** Why the database couldn't be used, when source is "defaults". */
  problem?: string;
};

export function applyRow(p: Product, r: StockRow): Product {
  return {
    ...p,
    name: r.name || p.name,
    description: r.description,
    space: r.space,
    visible: r.visible,
    availability: AVAILABILITY.includes(r.availability) ? r.availability : p.availability,
    stockQty: r.stock_qty,
    leadTimeWeeks: r.lead_time_weeks,
    dimensions: r.dimensions,
    materials: r.materials,
    sortOrder: r.sort_order,
  };
}

const bySort = (a: Product, b: Product) => a.sortOrder - b.sortOrder;

export async function getCatalog(): Promise<Catalog> {
  const defaults = [...PRODUCTS].sort(bySort);
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { products: defaults, source: "defaults", problem: "Supabase isn’t configured in this environment." };
  }
  try {
    const { data, error } = await createAdminClient().from("store_pieces").select("*").returns<StockRow[]>();
    if (error) {
      const missing = /store_pieces/.test(error.message) && /(does not exist|schema cache)/i.test(error.message);
      return {
        products: defaults,
        source: "defaults",
        problem: missing ? "The store_pieces table doesn’t exist yet: run supabase/migrations/0001_store_pieces.sql." : error.message,
      };
    }
    const rows = new Map((data ?? []).map((r) => [r.slug, r]));
    // Rows for slugs that aren't in products.ts are ignored: a piece needs photos in code first.
    return { products: PRODUCTS.map((p) => (rows.has(p.slug) ? applyRow(p, rows.get(p.slug)!) : p)).sort(bySort), source: "database" };
  } catch (e) {
    return { products: defaults, source: "defaults", problem: e instanceof Error ? e.message : String(e) };
  }
}

/** The pieces shown on the site. */
export async function getLiveProducts(): Promise<Product[]> {
  return (await getCatalog()).products.filter((p) => p.visible);
}
