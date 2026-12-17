"use client";

import { useCallback, useEffect, useState } from "react";
import { formatPrice, orderNumber, type OrderRow } from "@/lib/store/orders";
import { createShipment, listPaidOrders, refreshLabel, type Parcel } from "@/lib/store/shipping";
import { Field } from "./FormBits";

/**
 * The studio's view (only for ADMIN_EMAILS): paid orders, and for each one a
 * Shiprocket shipment in one step: packed weight and box size → courier,
 * tracking number, pickup and a printable label. Tracking then updates by
 * itself (supabase/functions/parcel-updates).
 */

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

// The last box used for each piece, remembered in this browser to save typing.
const BOX_KEY = "oo_boxes";
function rememberedBox(slug: string): Partial<Record<keyof Parcel, string>> {
  try {
    return (JSON.parse(localStorage.getItem(BOX_KEY) ?? "{}") as Record<string, Partial<Record<keyof Parcel, string>>>)[slug] ?? {};
  } catch {
    return {};
  }
}
function rememberBox(slug: string, box: Record<keyof Parcel, string>) {
  try {
    const all = JSON.parse(localStorage.getItem(BOX_KEY) ?? "{}");
    all[slug] = box;
    localStorage.setItem(BOX_KEY, JSON.stringify(all));
  } catch {
    /* storage off */
  }
}

const shipLine = (o: OrderRow) => {
  const a = o.ship_to;
  if (!a) return o.delivery_address || "No address yet";
  return [`${a.first_name} ${a.last_name}`.trim(), a.line1, a.line2, a.city, `${a.state} ${a.postal_code}`, a.phone].filter((s) => s && s.trim()).join(", ");
};

export function StudioPanel() {
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [connected, setConnected] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"to_ship" | "all">("to_ship");

  const load = useCallback(() => {
    listPaidOrders()
      .then((r) => {
        setOrders(r.orders);
        setConnected(r.connected);
        setError("");
      })
      .catch((e: Error) => {
        setOrders([]);
        setError(e.message);
      });
  }, []);
  useEffect(load, [load]);

  const shown = (orders ?? []).filter((o) => filter === "all" || (o.status !== "delivered" && o.status !== "cancelled"));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Shipping</h1>
          <p className="oo-sans mt-1 text-[15px] text-(--oo-muted)">Paid orders. Create a shipment and Shiprocket picks a courier, books the pickup and makes the label.</p>
        </div>
        <div className="oo-sans flex border border-current text-[14px]" role="group" aria-label="Show">
          {(["to_ship", "all"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} className={`px-3 py-1.5 ${filter === f ? "bg-(--oo-fg) text-(--oo-bg)" : ""}`}>
              {f === "to_ship" ? "To ship" : "All paid"}
            </button>
          ))}
        </div>
      </div>

      {!connected && (
        <div className="oo-sans mt-6 border border-(--oo-brand) px-5 py-4 text-[15px]">
          Shiprocket isn’t connected yet. Add <b>SHIPROCKET_EMAIL</b> and <b>SHIPROCKET_PASSWORD</b> (an API user) in Supabase → Edge Functions → Secrets.
        </div>
      )}
      {error && (
        <p className="oo-sans mt-6 text-[15px] text-(--oo-brand)" role="alert">
          {error}
        </p>
      )}

      {orders === null ? (
        <div className="mt-6 h-40 border border-(--oo-line)" aria-busy="true" />
      ) : shown.length === 0 ? (
        <p className="oo-sans mt-6 border border-(--oo-line) px-5 py-6 text-[15px] text-(--oo-muted)">{filter === "to_ship" ? "Nothing to ship right now." : "No paid orders yet."}</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {shown.map((o) => (
            <StudioOrder key={o.id} order={o} onChanged={load} />
          ))}
        </ul>
      )}
    </div>
  );
}

function StudioOrder({ order, onChanged }: { order: OrderRow; onChanged: () => void }) {
  const slug = order.items[0]?.slug ?? "";
  const [box, setBox] = useState<Record<keyof Parcel, string>>(() => ({ weight: "", length: "", breadth: "", height: "", ...rememberedBox(slug) }));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const total = Number(order.price ?? 0) + Number(order.delivery_charge ?? 0);
  const shipped = !!order.awb;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const parcel = { weight: Number(box.weight), length: Number(box.length), breadth: Number(box.breadth), height: Number(box.height) };
    if (!(parcel.weight > 0) || ![parcel.length, parcel.breadth, parcel.height].every((n) => n > 0.5)) {
      setMessage("Add the packed weight and the box’s length, breadth and height.");
      return;
    }
    setBusy(true);
    setMessage("");
    rememberBox(slug, box);
    try {
      const r = await createShipment(order.id, parcel);
      setMessage(r.note || "Shipment created.");
    } catch (err) {
      setMessage((err as Error).message);
    }
    setBusy(false);
    onChanged();
  }

  return (
    <li className="border border-(--oo-line) bg-(--oo-bg)">
      <div className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:p-6">
        <div className="min-w-0">
          <p className="oo-label inline-block border border-current px-2 py-1">Order {orderNumber(order.id)}</p>
          <p className="mt-3 text-[19px] leading-tight font-semibold tracking-[-0.02em]">{order.items.map((i) => i.name).join(", ")}</p>
          <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">
            {formatPrice(total, order.currency)} · paid {order.paid_at ? dateFmt.format(new Date(order.paid_at)) : ""} · {order.customer_email}
          </p>
          <p className="oo-sans mt-2 text-[14px]">{shipLine(order)}</p>
        </div>
        <p className="oo-sans text-[14px] md:text-right">
          <span className="font-medium capitalize">{order.status.replace(/_/g, " ")}</span>
          {order.shipping_status && <span className="block text-(--oo-muted)">{order.shipping_status.toLowerCase()}</span>}
        </p>
      </div>

      <div className="border-t border-(--oo-line) bg-(--oo-card) px-5 py-4 md:px-6">
        {shipped ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="oo-sans text-[14px]">
              {order.courier || "Courier"} · AWB <span className="font-medium tabular-nums">{order.awb}</span>
            </p>
            <div className="flex flex-wrap gap-3">
              {order.label_url ? (
                <a href={order.label_url} target="_blank" rel="noreferrer" className="bg-(--oo-fg) px-4 py-2 text-[15px] text-(--oo-bg) hover:opacity-85">
                  Print label
                </a>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await refreshLabel(order.id);
                    } catch (err) {
                      setMessage((err as Error).message);
                    }
                    setBusy(false);
                    onChanged();
                  }}
                  className="bg-(--oo-fg) px-4 py-2 text-[15px] text-(--oo-bg) hover:opacity-85 disabled:opacity-50"
                >
                  {busy ? "Getting label…" : "Get label"}
                </button>
              )}
              {order.tracking && (
                <a href={order.tracking} target="_blank" rel="noreferrer" className="border border-current px-4 py-2 text-[15px] hover:bg-(--oo-fg) hover:text-(--oo-bg)">
                  Track
                </a>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={create} className="flex flex-wrap items-end gap-3">
            {(
              [
                ["weight", "Weight (kg)"],
                ["length", "Length (cm)"],
                ["breadth", "Breadth (cm)"],
                ["height", "Height (cm)"],
              ] as const
            ).map(([k, label]) => (
              <Field key={k} label={label} className="w-[112px]">
                <input value={box[k]} onChange={(e) => setBox({ ...box, [k]: e.target.value })} inputMode="decimal" className="oo-input" />
              </Field>
            ))}
            <button type="submit" disabled={busy} className="bg-(--oo-fg) px-5 py-[15px] text-[15px] text-(--oo-bg) hover:opacity-85 disabled:opacity-50">
              {busy ? "Creating…" : order.shiprocket_shipment_id ? "Finish shipment" : "Create shipment"}
            </button>
          </form>
        )}
        {message && (
          <p className="oo-sans mt-3 text-[14px]" role="status">
            {message}
          </p>
        )}
      </div>
    </li>
  );
}
