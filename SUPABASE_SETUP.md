# Supabase Setup

The site is connected to Supabase with the public `anon` key in `supabase-config.js`.

Do not put the `service_role` key in this frontend project. That key can bypass Row Level Security and belongs only in a private backend or Supabase Edge Function.

Run this SQL in the Supabase SQL editor if you want the newsletter and checkout buttons to save data:

```sql
create table if not exists newsletter_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text,
  created_at timestamptz not null default now()
);

alter table newsletter_signups enable row level security;

create policy "Allow public newsletter signup inserts"
on newsletter_signups
for insert
to anon
with check (email is not null and length(email) <= 320);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  items jsonb not null,
  subtotal numeric not null,
  currency text not null default 'USD',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table orders enable row level security;

create policy "Allow public order inserts"
on orders
for insert
to anon
with check (
  jsonb_array_length(items) > 0
  and subtotal > 0
  and currency = 'USD'
  and status = 'pending'
);
```

For a real store, move checkout creation to a backend or Supabase Edge Function and use Stripe, inventory checks, and anti-spam protections there.
