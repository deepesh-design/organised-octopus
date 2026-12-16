-- Email sign-ups: "Fresh from the studio" (new pieces) and "Notify me" on a
-- piece that's out of stock. Run once (Supabase → SQL Editor → paste → Run).
--
-- Anyone can add an email (the site's form, signed in or not); nobody can read,
-- change or delete the list through the site. You see it in Supabase's Table
-- Editor (store_subscribers) and can export it as CSV for launch emails.
create table if not exists store_subscribers (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) between 3 and 320 and email like '%@%'),
  -- '' for new pieces in general, or the piece's name for "when it's back"
  piece text not null default '' check (char_length(piece) <= 200),
  country text not null default '' check (char_length(country) <= 60),
  created_at timestamptz not null default now(),
  unique (email, piece)
);

alter table store_subscribers enable row level security;

create policy "Anyone can sign up" on store_subscribers
  for insert to anon, authenticated
  with check (true);

grant insert on store_subscribers to anon, authenticated;
