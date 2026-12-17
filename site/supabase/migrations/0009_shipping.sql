-- Shipping with Shiprocket (supabase/functions/shipping, parcel-updates).
--
-- ship_to / bill_to: the delivery and billing address confirmed at checkout,
--   field by field (Shiprocket needs city, state and PIN separately); bill_to
--   is null when it's the same as ship_to.
-- shiprocket_*: Shiprocket's own order and shipment ids for the order.
-- awb, courier, label_url: the tracking number, courier and label PDF once a
--   shipment is created from the Studio tab.
-- shipping_status: Shiprocket's latest tracking status (e.g. "IN TRANSIT").
alter table store_orders add column if not exists ship_to jsonb;
alter table store_orders add column if not exists bill_to jsonb;
alter table store_orders add column if not exists shiprocket_order_id text not null default '';
alter table store_orders add column if not exists shiprocket_shipment_id text not null default '';
alter table store_orders add column if not exists awb text not null default '';
alter table store_orders add column if not exists courier text not null default '';
alter table store_orders add column if not exists label_url text not null default '';
alter table store_orders add column if not exists shipping_status text not null default '';
alter table store_orders add column if not exists shipped_at timestamptz;
alter table store_orders add column if not exists delivered_at timestamptz;
create index if not exists store_orders_awb on store_orders (awb) where awb <> '';

-- New order requests can't arrive with any of the above.
drop policy if exists "Customers place their own order requests" on store_orders;
create policy "Customers place their own order requests" on store_orders
  for insert to authenticated
  with check (
    customer_email = lower(auth.jwt() ->> 'email')
    and status = 'requested'
    and tracking = ''
    and price is null
    and delivery_charge = 0
    and billing_address = ''
    and payment_status = 'unpaid'
    and razorpay_order_id = ''
    and razorpay_payment_id = ''
    and paid_at is null
    and ship_to is null
    and bill_to is null
    and shiprocket_order_id = ''
    and shiprocket_shipment_id = ''
    and awb = ''
    and courier = ''
    and label_url = ''
    and shipping_status = ''
    and shipped_at is null
    and delivered_at is null
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) between 1 and 20
    and char_length(note) <= 1000
    and char_length(customer_name) <= 200
    and char_length(phone) <= 200
    and char_length(delivery_address) <= 1000
    and country in ('India', 'United States', '')
  );
