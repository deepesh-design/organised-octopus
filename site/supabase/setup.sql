-- Organised Octopus: the whole database setup in one go.
-- Supabase → SQL Editor → New query → paste all of this → Run. Run it once.
-- (The same as migrations/0001, 0002 and 0003, in order.)

-- ===== migrations/0001_store_pieces.sql =====
-- Stock management for the shop (and its static copy).
-- Run this once against the Supabase project (SQL editor or `supabase db push`).
--
-- One row per piece, keyed by the slug used in lib/store/products.ts. That
-- file keeps each piece's photos and default wording; a row here overrides
-- them and decides whether the piece is on the site. Pieces without a row
-- use the file's defaults. Managed from /admin/stock (admins listed in ADMIN_EMAILS).
--
-- RLS on with no policies: only the service-role client (lib/supabase/admin.ts)
-- reads or writes it, behind the app's own admin check.
create table store_pieces (
  slug text primary key,
  name text not null,
  description text not null default '',
  space text not null default 'Home' check (space in ('Home', 'Office', 'Both')),
  visible boolean not null default false,
  availability text not null default 'made_to_order' check (availability in ('made_to_order', 'in_stock', 'sold_out')),
  stock_qty integer check (stock_qty >= 0),
  lead_time_weeks integer check (lead_time_weeks between 1 and 104),
  dimensions text not null default '',
  materials text not null default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table store_pieces enable row level security;

-- ===== migrations/0002_store_orders.sql =====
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

-- ===== migrations/0003_customer_accounts.sql =====
-- Customer accounts in the browser: profiles, order history and order
-- requests straight from the static site (organisedoctopus.com), with
-- row-level security doing the guarding. Run once after 0001 and 0002
-- (Supabase → SQL editor, or `supabase db push`).
--
-- Each signed-in customer can:
--   - read and write their own profile (name, phone, delivery address);
--   - read their own orders (matched on their sign-in email);
--   - add an order request for themselves, at most 5 an hour.
-- They can't change or delete orders, or see anyone else's. The admin pages
-- keep using the service-role key, which bypasses RLS.

-- Profiles ---------------------------------------------------------------
create table if not exists store_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 200),
  phone text not null default '' check (char_length(phone) <= 200),
  address_line1 text not null default '' check (char_length(address_line1) <= 200),
  address_line2 text not null default '' check (char_length(address_line2) <= 200),
  city text not null default '' check (char_length(city) <= 200),
  state text not null default '' check (char_length(state) <= 200),
  postal_code text not null default '' check (char_length(postal_code) <= 200),
  country text not null default '' check (char_length(country) <= 200),
  updated_at timestamptz not null default now()
);

alter table store_profiles enable row level security;

create policy "Customers read their own profile" on store_profiles
  for select to authenticated using (user_id = auth.uid());
create policy "Customers create their own profile" on store_profiles
  for insert to authenticated with check (user_id = auth.uid());
create policy "Customers update their own profile" on store_profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Customers delete their own profile" on store_profiles
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on store_profiles to authenticated;

-- Orders -------------------------------------------------------------------
-- Contact and delivery details as they were when the request was placed.
alter table store_orders add column if not exists phone text not null default '';
alter table store_orders add column if not exists delivery_address text not null default '';

create policy "Customers read their own orders" on store_orders
  for select to authenticated
  using (customer_email = lower(auth.jwt() ->> 'email'));

-- A new request only: for the customer's own email, status "requested", no
-- tracking, 1 to 20 pieces, and sensible lengths.
create policy "Customers place their own order requests" on store_orders
  for insert to authenticated
  with check (
    customer_email = lower(auth.jwt() ->> 'email')
    and status = 'requested'
    and tracking = ''
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) between 1 and 20
    and char_length(note) <= 1000
    and char_length(customer_name) <= 200
    and char_length(phone) <= 200
    and char_length(delivery_address) <= 1000
    and country in ('India', 'United States', '')
  );

grant select, insert on store_orders to authenticated;
grant usage, select on sequence store_orders_id_seq to authenticated;

-- At most 5 order requests per customer per hour.
create or replace function store_orders_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from store_orders
      where customer_email = new.customer_email
        and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many order requests in the last hour';
  end if;
  return new;
end;
$$;

drop trigger if exists store_orders_rate_limit on store_orders;
create trigger store_orders_rate_limit before insert on store_orders
  for each row execute function store_orders_rate_limit();

