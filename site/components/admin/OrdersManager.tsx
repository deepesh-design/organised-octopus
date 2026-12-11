"use client";

import { useState } from "react";
import { ORDER_STATUSES, STATUS_LABEL, orderNumber, type OrderRow, type OrderStatus } from "@/lib/store/orders";
import { btn, field } from "./ui";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Order requests from the shop; status and tracking are what the customer sees in their account. */
export function OrdersManager({ orders }: { orders: OrderRow[] }) {
  const [rows, setRows] = useState(orders);
  const [saving, setSaving] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const set = (id: number, patch: Partial<OrderRow>) => setRows((r) => r.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  async function save(o: OrderRow) {
    setSaving(o.id);
    const res = await fetch(`/api/admin/orders/${o.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: o.status, tracking: o.tracking }),
    }).catch(() => null);
    setSaving(null);
    const body = await res?.json().catch(() => ({}));
    setNotice({ id: o.id, text: res?.ok ? `Saved: ${STATUS_LABEL[o.status]}` : (body?.error ?? "Couldn’t save. Check your connection.") });
  }

  if (rows.length === 0) return <p className="oo-sans text-(--oo-muted)">No orders yet.</p>;

  return (
    <div className="space-y-3">
      {rows.map((o) => (
        <section key={o.id} className="space-y-3 border border-(--oo-line) p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xl font-semibold tracking-[-0.02em]">{orderNumber(o.id)}</p>
            <p className="oo-sans text-[13px] text-(--oo-muted)">{dateFmt.format(new Date(o.created_at))}</p>
          </div>
          <div className="oo-sans text-[15px]">
            <p>
              {o.customer_name ? `${o.customer_name} · ` : ""}
              <a href={`mailto:${o.customer_email}`} className="underline underline-offset-2">
                {o.customer_email}
              </a>
              {o.country ? ` · ${o.country}` : ""}
            </p>
            <p className="mt-1 text-(--oo-muted)">{o.items.map((i) => i.name).join(", ")}</p>
            {o.note && <p className="mt-1 text-(--oo-muted)">“{o.note}”</p>}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select aria-label={`Status of ${orderNumber(o.id)}`} className={`${field} sm:w-48`} value={o.status} onChange={(e) => set(o.id, { status: e.target.value as OrderStatus })}>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <input
              aria-label={`Tracking for ${orderNumber(o.id)}`}
              placeholder="Tracking link or reference (optional)"
              className={`${field} flex-1`}
              value={o.tracking}
              onChange={(e) => set(o.id, { tracking: e.target.value })}
            />
            <button type="button" className={btn} onClick={() => save(o)} disabled={saving === o.id}>
              {saving === o.id ? "Saving…" : "Save"}
            </button>
          </div>
          {notice?.id === o.id && (
            <p className="oo-sans text-[13px]" role="status">
              {notice.text}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
