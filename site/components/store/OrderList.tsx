"use client";

import Link from "next/link";
import { storeHref } from "@/lib/store/config";
import { STATUS_NOTE, formatPrice, orderNumber, type OrderRow } from "@/lib/store/orders";
import { PRODUCTS } from "@/lib/store/products";
import { PieceImage } from "./PieceImage";
import { RazorpayLogo, SecuredByRazorpay } from "./RazorpayMark";

// Orders on the account page, as on Shopify's customer accounts: a list of
// cards (photo, where it's up to, number and total, one action) that open
// into the order's detail (#order-ID): status and progress, items and
// totals, contact and addresses.

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const day = (iso?: string | null) => (iso ? dayFmt.format(new Date(iso)) : "");

/**
 * The journey every order takes. A confirmed order waiting for payment stays
 * on "Requested" (it's headed "Payment due"); being made counts as paid.
 */
const STEPS = ["Requested", "Paid", "Shipped", "Delivered"] as const;

function stepOf(o: OrderRow) {
  if (o.status === "delivered") return 3;
  if (o.status === "shipped") return 2;
  if (o.status === "in_the_making" || o.payment_status === "paid") return 1;
  return 0;
}

const total = (o: OrderRow) => (o.price ? Number(o.price) + Number(o.delivery_charge ?? 0) : null);
export const awaitingPayment = (o: OrderRow) => o.status === "confirmed" && !!o.price && o.payment_status !== "paid";
const checkoutHref = (o: OrderRow) => `${storeHref("/checkout")}?order=${o.id}`;

/** "Payment due", "Paid 17 Dec", "Shipped 20 Dec"…: where the order is, in a few words. */
function headline(o: OrderRow) {
  if (awaitingPayment(o)) return "Payment due";
  switch (o.status) {
    case "delivered":
      return `Delivered ${day(o.delivered_at ?? o.updated_at)}`;
    case "shipped":
      return `Shipped ${day(o.shipped_at ?? o.updated_at)}`;
    case "in_the_making":
      return "In the making";
    case "cancelled":
      return "Cancelled";
    case "confirmed":
      return o.payment_status === "paid" ? `Paid ${day(o.paid_at)}` : "Confirmed";
    default:
      return `Requested ${day(o.created_at)}`;
  }
}

function note(o: OrderRow) {
  if (awaitingPayment(o)) return "Price and timing agreed. We’ll start making it once it’s paid.";
  if (o.status === "confirmed" && o.payment_status === "paid") return "Paid, thank you. Your piece is next in line.";
  return STATUS_NOTE[o.status];
}

function Photo({ slug, className }: { slug: string; className: string }) {
  const piece = PRODUCTS.find((p) => p.slug === slug);
  return (
    <span className={`relative block shrink-0 overflow-hidden border border-(--oo-line) bg-(--oo-card) ${className}`}>
      {piece?.images[0] && <PieceImage image={piece.images[0]} sizes="200px" className="h-full w-full object-cover" />}
    </span>
  );
}

/** The card's or page's button: Pay when payment is due; on the list, otherwise, View details. */
function Action({ order, big = false, inList = false }: { order: OrderRow; big?: boolean; inList?: boolean }) {
  const pad = big ? "px-6 py-3 text-[16px]" : "px-4 py-2 text-[15px]";
  if (awaitingPayment(order)) {
    return (
      <Link href={checkoutHref(order)} className={`relative z-10 inline-flex shrink-0 items-center justify-center gap-3 bg-(--oo-fg) text-(--oo-bg) hover:opacity-85 ${pad}`}>
        {`Pay ${formatPrice(total(order)!, order.currency)}`}
        <svg width="14" height="10" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M0 6h14M9 1l5 5-5 5" />
        </svg>
      </Link>
    );
  }
  if (!inList) return null;
  return (
    <a href={`#order-${order.id}`} className={`relative z-10 inline-flex shrink-0 items-center justify-center border border-current hover:bg-(--oo-fg) hover:text-(--oo-bg) ${pad}`}>
      View details
    </a>
  );
}

function OrderCard({ order }: { order: OrderRow }) {
  const amount = total(order);
  const due = awaitingPayment(order);
  const first = order.items[0];
  return (
    <li className={`relative border bg-(--oo-bg) transition-colors hover:border-current ${due ? "border-current" : "border-(--oo-line)"}`}>
      {/* The whole card opens the order; the action button sits above this link. */}
      <a href={`#order-${order.id}`} className="absolute inset-0" aria-label={`${orderNumber(order.id)}: ${headline(order)}`} />
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between md:p-6">
        <div className="flex items-end gap-5">
          {first && <Photo slug={first.slug} className="h-[132px] w-[108px] md:h-[150px] md:w-[122px]" />}
          <div className="min-w-0">
            <p className="oo-label mb-3 inline-block border border-current px-2 py-1">
              Order {orderNumber(order.id)}
            </p>
            <p className="flex items-center gap-2 text-[22px] leading-tight font-semibold tracking-[-0.025em]">
              {due && <span className="oo-pulse h-2.5 w-2.5 shrink-0 rounded-full bg-(--oo-brand)" aria-hidden="true" />}
              {headline(order)}
            </p>
            <p className="mt-1 text-[16px]">{order.items.map((it) => it.name).join(", ")}</p>
            <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">
              {amount !== null ? `${formatPrice(amount, order.currency)} ${order.currency ?? "INR"}` : "Price to be confirmed"} · Placed {dateFmt.format(new Date(order.created_at))}
            </p>
          </div>
        </div>
        <Action order={order} inList />
      </div>
    </li>
  );
}

/** The customer's orders, newest first. */
export function OrderList({ orders }: { orders: OrderRow[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
    </ul>
  );
}

function Progress({ order }: { order: OrderRow }) {
  const at = stepOf(order);
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label={`Progress: ${STEPS[at]}, step ${at + 1} of ${STEPS.length}`}>
      {STEPS.map((s, i) => (
        <li key={s} className="min-w-0" aria-current={i === at ? "step" : undefined}>
          <span className={`block h-[3px] ${i <= at ? "bg-current" : "bg-(--oo-line)"}`} />
          <span className={`oo-sans mt-2 block truncate text-[12px] ${i === at ? "font-medium" : i < at ? "" : "text-(--oo-muted)"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <section className={`border border-(--oo-line) bg-(--oo-bg) ${className}`}>{children}</section>;

const lines = (s?: string) => (s ?? "").split(/,\s*/).filter(Boolean);

/** One order in full (#order-ID). */
export function OrderDetail({ order }: { order: OrderRow }) {
  const amount = total(order);
  const delivery = Number(order.delivery_charge ?? 0);
  const one = order.items.length === 1;
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <a href="#orders" aria-label="Back to orders" className="mt-1 p-1 hover:opacity-70">
            <svg width="20" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 8H2M8 1L1 8l7 7" />
            </svg>
          </a>
          <div>
            <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Order {orderNumber(order.id)}</h1>
            <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">Placed {dateFmt.format(new Date(order.created_at))}</p>
          </div>
        </div>
        <Action order={order} big />
      </div>

      <Card className="mt-6 p-5 md:p-6">
        <p className="flex items-center gap-2 text-[22px] leading-tight font-semibold tracking-[-0.025em]">
          {awaitingPayment(order) && <span className="oo-pulse h-2.5 w-2.5 rounded-full bg-(--oo-brand)" aria-hidden="true" />}
          {headline(order)}
        </p>
        <p className="oo-sans mt-1 text-[15px] text-(--oo-muted)">{note(order)}</p>
        {order.status !== "cancelled" && (
          <div className="mt-6">
            <Progress order={order} />
          </div>
        )}
        {order.awb && (
          <p className="oo-sans mt-5 text-[15px]">
            {order.courier || "Courier"} · tracking number <span className="font-medium tabular-nums">{order.awb}</span>
          </p>
        )}
        {order.tracking && (
          <p className="oo-sans mt-2 text-[15px]">
            {/^https?:\/\//.test(order.tracking) ? (
              <a href={order.tracking} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                Track your delivery
              </a>
            ) : (
              <>Tracking: {order.tracking}</>
            )}
          </p>
        )}
        {awaitingPayment(order) && <SecuredByRazorpay className="mt-5" />}
      </Card>

      <Card className="mt-4 p-5 md:p-6">
        <ul className="flex flex-col gap-4">
          {order.items.map((it, i) => (
            <li key={it.slug + i} className="flex items-center gap-4">
              <Link href={storeHref(`/pieces/${it.slug}`)} tabIndex={-1} aria-hidden="true">
                <Photo slug={it.slug} className="h-[72px] w-[60px]" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={storeHref(`/pieces/${it.slug}`)} className="text-[16px] font-medium hover:underline">
                  {it.name}
                </Link>
                <p className="oo-sans mt-0.5 text-[13px] text-(--oo-muted)">Made by hand for you</p>
              </div>
              {one && order.price && <p className="text-[16px]">{formatPrice(order.price, order.currency)}</p>}
            </li>
          ))}
        </ul>
        {amount !== null ? (
          <>
            <dl className="oo-sans mt-6 grid grid-cols-[1fr_auto] gap-y-2 border-t border-(--oo-line) pt-5 text-[15px]">
              <dt>Subtotal</dt>
              <dd className="text-right">{formatPrice(order.price!, order.currency)}</dd>
              <dt>Delivery</dt>
              <dd className="text-right">{delivery ? formatPrice(delivery, order.currency) : "Free"}</dd>
            </dl>
            <div className="mt-4 flex items-baseline justify-between gap-4">
              <p className="text-[20px] font-semibold">Total</p>
              <p className="text-[22px] font-semibold tracking-[-0.02em]">
                <span className="oo-sans mr-2 text-[13px] font-normal text-(--oo-muted)">{order.currency ?? "INR"}</span>
                {formatPrice(amount, order.currency)}
              </p>
            </div>
            <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">Including GST</p>
            {order.payment_status === "paid" && (
              <p className="oo-sans mt-4 flex flex-wrap items-center gap-2 text-[14px]">
                Paid{order.paid_at ? ` on ${dateFmt.format(new Date(order.paid_at))}` : ""} through
                <span className="inline-flex bg-white px-1.5 py-1">
                  <RazorpayLogo height={12} />
                </span>
              </p>
            )}
          </>
        ) : (
          <p className="oo-sans mt-6 border-t border-(--oo-line) pt-5 text-[15px] text-(--oo-muted)">We’ll confirm the price and delivery charge by email.</p>
        )}
      </Card>

      <Card className="oo-sans mt-4 text-[15px]">
        <dl className="divide-y divide-(--oo-line)">
          <div className="grid gap-1 p-5 sm:grid-cols-[120px_1fr] md:px-6">
            <dt className="text-(--oo-muted)">Contact</dt>
            <dd className="break-all">{order.customer_email}</dd>
          </div>
          <div className="grid gap-1 p-5 sm:grid-cols-[120px_1fr] md:px-6">
            <dt className="text-(--oo-muted)">Ship to</dt>
            <dd>
              {order.customer_name && <span className="block">{order.customer_name}</span>}
              {lines(order.delivery_address).length ? (
                lines(order.delivery_address).map((l, i) => (
                  <span key={i} className="block">
                    {l}
                  </span>
                ))
              ) : (
                <span className="text-(--oo-muted)">Confirmed at checkout</span>
              )}
              {order.phone && <span className="block">{order.phone}</span>}
            </dd>
          </div>
          {order.payment_status === "paid" && (
            <div className="grid gap-1 p-5 sm:grid-cols-[120px_1fr] md:px-6">
              <dt className="text-(--oo-muted)">Billing</dt>
              <dd>
                {order.billing_address
                  ? lines(order.billing_address).map((l, i) => (
                      <span key={i} className="block">
                        {l}
                      </span>
                    ))
                  : "Same as shipping address"}
              </dd>
            </div>
          )}
        </dl>
      </Card>
    </div>
  );
}
