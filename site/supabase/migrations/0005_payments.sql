-- Payments with Razorpay, after the price is confirmed. Run once
-- (Supabase → SQL Editor → paste → Run).
--
-- How it works: a customer places an order request; you set its `price`
-- (in rupees, e.g. 12500) and status 'confirmed' in the Table Editor; their
-- order history then shows "Pay ₹12,500". Paying goes through the Edge
-- Functions in supabase/functions (they hold the Razorpay secret key), which
-- mark the order paid only after checking Razorpay's signature. Customers
-- can't set or change any of these columns themselves.
alter table store_orders add column if not exists price numeric(12, 2) check (price is null or price > 0);
alter table store_orders add column if not exists currency text not null default 'INR' check (currency in ('INR'));
alter table store_orders add column if not exists payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid'));
alter table store_orders add column if not exists razorpay_order_id text not null default '';
alter table store_orders add column if not exists razorpay_payment_id text not null default '';
alter table store_orders add column if not exists paid_at timestamptz;

-- New order requests can't arrive already priced or paid.
drop policy if exists "Customers place their own order requests" on store_orders;
create policy "Customers place their own order requests" on store_orders
  for insert to authenticated
  with check (
    customer_email = lower(auth.jwt() ->> 'email')
    and status = 'requested'
    and tracking = ''
    and price is null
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
