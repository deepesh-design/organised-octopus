-- Checkout page (/checkout/?order=ID): when a customer pays for a confirmed
-- order they confirm their delivery and billing address there.
--
-- delivery_charge: what delivery costs for this order, in rupees, set by you
--   next to `price` when confirming (0 shows as "Free"). The customer pays
--   price + delivery_charge.
-- billing_address: one line, empty when it's the same as the delivery address.
--
-- The pay-order Edge Function writes the name, phone and addresses the
-- customer confirms at checkout; customers still can't change orders directly.
alter table store_orders add column if not exists delivery_charge numeric(12, 2) not null default 0 check (delivery_charge >= 0);
alter table store_orders add column if not exists billing_address text not null default '' check (char_length(billing_address) <= 1000);

-- New order requests can't arrive with a delivery charge or billing address.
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
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) between 1 and 20
    and char_length(note) <= 1000
    and char_length(customer_name) <= 200
    and char_length(phone) <= 200
    and char_length(delivery_address) <= 1000
    and country in ('India', 'United States', '')
  );
