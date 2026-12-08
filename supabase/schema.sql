-- Run this once in the Supabase SQL editor.
create table if not exists collections (
  slug text primary key,
  name text not null,
  visible boolean not null default true,
  "order" int not null default 0,
  description text
);

create table if not exists works (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  collection text not null references collections(slug) on update cascade,
  title text not null,
  image text not null,
  thumb text,
  price_inr int not null default 0,
  dimensions text,
  medium text,
  year int,
  status text not null default 'available' check (status in ('available','sold')),
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  work_ids uuid[] not null,
  customer jsonb not null,
  total_inr int not null,
  status text not null default 'new' check (status in ('new','contacted','paid','shipped','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists artist (
  id int primary key default 1 check (id = 1),
  data jsonb not null
);

create table if not exists settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{"onlinePaymentsEnabled": false}'
);

-- The app uses the service-role key on the server only. Lock the tables down from the public API:
alter table collections enable row level security;
alter table works enable row level security;
alter table orders enable row level security;
alter table artist enable row level security;
alter table settings enable row level security;

-- Ensure server-side service_role / secret API key has full table access.
grant all on table collections, works, orders, artist, settings to service_role;

-- Public storage bucket for artwork images.
insert into storage.buckets (id, name, public) values ('art', 'art', true) on conflict do nothing;
