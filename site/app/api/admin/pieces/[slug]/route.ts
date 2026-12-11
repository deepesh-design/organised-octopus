import { NextResponse, type NextRequest } from "next/server";
import { currentUser, isAdminEmail } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StockRow } from "@/lib/store/catalog";
import { AVAILABILITY, PRODUCTS } from "@/lib/store/products";

const SPACES = ["Home", "Office", "Both"] as const;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : null);
const optInt = (v: unknown, min: number, max: number): number | null | undefined => {
  if (v === null || v === "" || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
};

/** Save one piece's stock settings (admin only). Body: the editable StockRow fields. */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!isAdminEmail(user.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { slug } = await params;
  if (!PRODUCTS.some((p) => p.slug === slug)) return NextResponse.json({ error: "Unknown piece" }, { status: 404 });

  const b = await request.json().catch(() => ({}));
  const name = text(b.name, 120);
  const description = text(b.description, 400);
  const dimensions = text(b.dimensions, 120);
  const materials = text(b.materials, 160);
  const stockQty = optInt(b.stock_qty, 0, 9999);
  const leadTime = optInt(b.lead_time_weeks, 1, 104);
  const sortOrder = optInt(b.sort_order, -100000, 100000);

  const errors: string[] = [];
  if (!name) errors.push("name is required");
  if (description === null) errors.push("description must be text");
  if (dimensions === null || materials === null) errors.push("dimensions and materials must be text");
  if (!SPACES.includes(b.space)) errors.push("space must be Home, Office or Both");
  if (typeof b.visible !== "boolean") errors.push("visible must be true or false");
  if (!AVAILABILITY.includes(b.availability)) errors.push("availability must be made_to_order, in_stock or sold_out");
  if (stockQty === undefined) errors.push("stock_qty must be a whole number from 0");
  if (leadTime === undefined) errors.push("lead_time_weeks must be a whole number from 1 to 104");
  if (sortOrder === undefined || sortOrder === null) errors.push("sort_order must be a whole number");
  if (errors.length) return NextResponse.json({ error: errors.join("; ") }, { status: 400 });

  const row: StockRow = {
    slug,
    name: name!,
    description: description!,
    space: b.space,
    visible: b.visible,
    availability: b.availability,
    stock_qty: stockQty ?? null,
    lead_time_weeks: leadTime ?? null,
    dimensions: dimensions!,
    materials: materials!,
    sort_order: sortOrder!,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await createAdminClient().from("store_pieces").upsert(row, { onConflict: "slug" }).select().single();
  if (error) {
    const missing = /store_pieces/.test(error.message) && /(does not exist|schema cache)/i.test(error.message);
    return NextResponse.json(
      { error: missing ? "The store_pieces table doesn’t exist yet: run supabase/migrations/0001_store_pieces.sql." : error.message },
      { status: missing ? 503 : 500 },
    );
  }
  return NextResponse.json({ ok: true, piece: data });
}
