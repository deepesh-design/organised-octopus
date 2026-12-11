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
