// Shared order types and labels (no server imports — safe in client components).

export const ORDER_STATUSES = ["requested", "confirmed", "in_the_making", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  in_the_making: "In the making",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** What each status means for the customer, shown in their order history. */
export const STATUS_NOTE: Record<OrderStatus, string> = {
  requested: "We’ll be in touch with a price and how long it will take.",
  confirmed: "Price and timing agreed. Your piece is next in line.",
  in_the_making: "Being shaped, sanded and painted by hand.",
  shipped: "On its way to you.",
  delivered: "Delivered. We hope it found its place.",
  cancelled: "This order was cancelled.",
};

export type ShipAddress = { first_name: string; last_name: string; phone: string; line1: string; line2: string; city: string; state: string; postal_code: string; country: string };

export type OrderRow = {
  id: number;
  customer_email: string;
  customer_name: string;
  items: { slug: string; name: string }[];
  country: string;
  note: string;
  status: OrderStatus;
  tracking: string;
  /** Price you set when confirming (rupees), and payment (migration 0005). */
  price?: number | string | null;
  currency?: string;
  payment_status?: "unpaid" | "paid";
  /** Delivery for this order (rupees, 0 = free) and billing address, empty when same as delivery (migration 0007). */
  delivery_charge?: number | string | null;
  billing_address?: string;
  /** Shipping (migration 0009): address field by field, Shiprocket ids, courier and tracking. */
  ship_to?: ShipAddress | null;
  bill_to?: ShipAddress | null;
  shiprocket_order_id?: string;
  shiprocket_shipment_id?: string;
  awb?: string;
  courier?: string;
  label_url?: string;
  shipping_status?: string;
  shipped_at?: string | null;
  delivered_at?: string | null;
  paid_at?: string | null;
  /** Contact and delivery details when placed (migration 0003). */
  phone?: string;
  delivery_address?: string;
  created_at: string;
  updated_at: string;
};

/** Human order number: OO-1001, OO-1002, … */
export const orderNumber = (id: number) => `OO-${1000 + id}`;

export const isMissingTable = (message: string, table: string) =>
  message.includes(table) && /(does not exist|schema cache)/i.test(message);

/** "₹12,500" (no paise unless there are some). */
export function formatPrice(amount: number | string, currency = "INR") {
  const n = Number(amount);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
}

