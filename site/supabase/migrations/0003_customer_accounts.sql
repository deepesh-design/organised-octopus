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
