import { NextResponse, type NextRequest } from "next/server";
import { currentUser, isAdminEmail } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { ORDER_STATUSES } from "@/lib/store/orders";

/** Update an order's status and tracking (admin only). Body: { status, tracking }. */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!isAdminEmail(user.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Unknown order" }, { status: 404 });

  const b = await request.json().catch(() => ({}));
  if (!ORDER_STATUSES.includes(b.status)) return NextResponse.json({ error: "Unknown status" }, { status: 400 });
  const tracking = typeof b.tracking === "string" ? b.tracking.trim().slice(0, 500) : "";

  const { data, error } = await createAdminClient()
    .from("store_orders")
    .update({ status: b.status, tracking, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Unknown order" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
