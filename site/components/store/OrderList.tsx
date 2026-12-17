"use client";

import Link from "next/link";
import { storeHref } from "@/lib/store/config";
import { STATUS_LABEL, STATUS_NOTE, formatPrice, orderNumber, type OrderRow } from "@/lib/store/orders";
import { PRODUCTS } from "@/lib/store/products";
import { PieceImage } from "./PieceImage";
import { SecuredByRazorpay } from "./RazorpayMark";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** The journey every order takes, shown as a progress line on its card. */
const STEPS = ["Requested", "Confirmed", "Paid", "Making", "Shipped", "Delivered"] as const;

function stepOf(o: OrderRow) {
  if (o.status === "delivered") return 5;
  if (o.status === "shipped") return 4;
  if (o.status === "in_the_making") return 3;
  if (o.payment_status === "paid") return 2;
  if (o.status === "confirmed") return 1;
  return 0;
}

const total = (o: OrderRow) => (o.price ? Number(o.price) + Number(o.delivery_charge ?? 0) : null);
const awaitingPayment = (o: OrderRow) => o.status === "confirmed" && !!o.price && o.payment_status !== "paid";

/** Where the order is, in a word, with a dot that says whether it's waiting on the customer. */
function StatusBadge({ order }: { order: OrderRow }) {
  const due = awaitingPayment(order);
  const label = due ? "Payment due" : order.payment_status === "paid" && order.status === "confirmed" ? "Paid" : STATUS_LABEL[order.status];
  const dot = due ? "bg-(--oo-brand)" : order.status === "delivered" ? "bg-[#2f9e5b]" : order.status === "cancelled" ? "bg-(--oo-muted)" : "bg-current";
  return (
    <span className="oo-sans inline-flex items-center gap-2 rounded-full border border-(--oo-line) px-3 py-1 text-[13px] font-medium">
      <span className={`h-2 w-2 rounded-full ${dot} ${due ? "oo-pulse" : ""}`} aria-hidden="true" />
      {label}
    </span>
  );
}

function Progress({ order }: { order: OrderRow }) {
  const at = stepOf(order);
  return (
    <div>
      <ol className="grid grid-cols-6 gap-1.5" aria-label={`Progress: ${STEPS[at]}, step ${at + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => (
          <li key={s} className="min-w-0" aria-current={i === at ? "step" : undefined}>
            <span className={`block h-[3px] rounded-full ${i <= at ? "bg-current" : "bg-(--oo-line)"}`} />
            {/* Phones show only the current step's name (below); there's no room for six. */}
            <span className={`oo-sans mt-2 hidden truncate text-[12px] md:block ${i === at ? "font-medium" : i < at ? "" : "text-(--oo-muted)"}`}>{s}</span>
          </li>
        ))}
      </ol>
      <p className="oo-sans mt-2 text-[13px] md:hidden" aria-hidden="true">
        <span className="font-medium">{STEPS[at]}</span>
        <span className="text-(--oo-muted)">
          {" "}
          · step {at + 1} of {STEPS.length}
        </span>
      </p>
    </div>
  );
}

/** The first piece's photo, with "+2" when the order has more. */
function Thumbs({ order }: { order: OrderRow }) {
  const first = order.items[0];
  const piece = first && PRODUCTS.find((p) => p.slug === first.slug);
  const more = order.items.length - 1;
  return (
    <Link
      href={storeHref(`/pieces/${first?.slug ?? ""}`)}
      tabIndex={-1}
      aria-hidden="true"
      className="relative block h-[104px] w-[84px] shrink-0 overflow-hidden rounded-lg border border-(--oo-line) bg-(--oo-card) md:h-[124px] md:w-[100px]"
    >
      {piece?.images[0] && <PieceImage image={piece.images[0]} sizes="100px" className="h-full w-full object-cover" />}
      {more > 0 && <span className="oo-sans absolute right-1.5 bottom-1.5 rounded-full bg-(--oo-fg) px-2 py-0.5 text-[12px] font-medium text-(--oo-bg)">+{more}</span>}
    </Link>
  );
}

function OrderCard({ order }: { order: OrderRow }) {
  const amount = total(order);
  const due = awaitingPayment(order);
  const note = due ? "Price and timing agreed. We’ll start making it once it’s paid." : order.payment_status === "paid" && order.status === "confirmed" ? "Paid, thank you. Your piece is next in line." : STATUS_NOTE[order.status];
  return (
    <li className={`overflow-hidden rounded-2xl border bg-(--oo-bg) ${due ? "border-current" : "border-(--oo-line)"}`}>
      <div className="flex gap-4 p-4 md:gap-6 md:p-6">
        <Thumbs order={order} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <StatusBadge order={order} />
            <p className="oo-sans text-[13px] text-(--oo-muted)">
              {orderNumber(order.id)} · {dateFmt.format(new Date(order.created_at))}
            </p>
          </div>
          <ul className="mt-3">
            {order.items.map((it, i) => (
              <li key={it.slug + i} className="text-[19px] leading-tight font-semibold tracking-[-0.02em]">
                <Link href={storeHref(`/pieces/${it.slug}`)} className="hover:underline">
                  {it.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">{order.country ? `Delivering to ${order.country}` : "Delivery to be confirmed"}</p>
          <p className="mt-auto pt-3 text-[17px] font-medium">
            {amount !== null ? formatPrice(amount, order.currency) : <span className="oo-sans text-[14px] font-normal text-(--oo-muted)">Price to be confirmed</span>}
            {amount !== null && Number(order.delivery_charge ?? 0) > 0 && <span className="oo-sans ml-2 text-[13px] font-normal text-(--oo-muted)">incl. delivery</span>}
          </p>
        </div>
      </div>

      {order.status !== "cancelled" && (
        <div className="border-t border-(--oo-line) px-4 py-4 md:px-6">
          <Progress order={order} />
        </div>
      )}

      <div className={`flex flex-col gap-4 border-t px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6 ${due ? "border-current bg-(--oo-card)" : "border-(--oo-line)"}`}>
        <p className="oo-sans text-[14px] md:max-w-[46ch]">
          {note}
          {order.payment_status === "paid" && order.paid_at && <span className="text-(--oo-muted)"> Paid on {dateFmt.format(new Date(order.paid_at))}.</span>}
        </p>
        {due ? (
          <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
            <Link href={`${storeHref("/checkout")}?order=${order.id}`} className="inline-flex items-center gap-3 bg-(--oo-fg) px-6 py-3 text-[16px] text-(--oo-bg) hover:opacity-85">
              {`Pay ${formatPrice(amount!, order.currency)}`}
              <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M0 6h14M9 1l5 5-5 5" />
              </svg>
            </Link>
            <SecuredByRazorpay />
          </div>
        ) : order.tracking ? (
          /^https?:\/\//.test(order.tracking) ? (
            <a href={order.tracking} target="_blank" rel="noreferrer" className="shrink-0 border border-current px-5 py-2.5 text-[15px] hover:bg-(--oo-fg) hover:text-(--oo-bg)">
              Track your delivery
            </a>
          ) : (
            <p className="oo-sans shrink-0 text-[14px]">Tracking: {order.tracking}</p>
          )
        ) : null}
      </div>
    </li>
  );
}

/** The customer's orders as cards, newest first: photo, status, progress, total and the next step. */
export function OrderList({ orders }: { orders: OrderRow[] }) {
  return (
    <ul className="flex flex-col gap-4 md:gap-5">
      {orders.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
    </ul>
  );
}
