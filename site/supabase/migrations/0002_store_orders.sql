-- Customer order requests from the storefront, and their status.
-- Run this once against the Supabase project (SQL editor or `supabase db push`).
--
-- Customers sign in at /account (Google or an emailed link) and place a
-- request from their cart. Pieces are
-- made to order and priced on request, so an order starts as "requested";
-- the admin confirms the price and timing with the customer and moves it on
-- from /admin/orders. Customers see their own orders, matched by email,
-- at /account.
--
-- RLS on with no policies: only the service-role client reads or writes,
-- behind the app's own checks.
create table store_orders (
  id bigint generated always as identity primary key,
  customer_email text not null,
  customer_name text not null default '',
  -- [{ "slug": "...", "name": "..." }], names as they were when ordered
  items jsonb not null,
  country text not null default '',
  note text not null default '',
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'in_the_making', 'shipped', 'delivered', 'cancelled')),
  -- Courier tracking link or reference, shown to the customer once shipped
  tracking text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index store_orders_customer_email_idx on store_orders (customer_email, created_at desc);

alter table store_orders enable row level security;
