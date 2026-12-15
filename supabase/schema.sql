-- Target Transportation: database schema.
-- Run once in Supabase → SQL Editor → New query → Run.

-- ───────────────────────── Bookings ─────────────────────────
create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text,
  phone       text not null,
  email       text,
  pickup      text not null,
  dropoff     text not null,
  travel_date date,
  travel_time text,
  passengers  text,
  vehicle     text,
  notes       text,
  source_page text,
  status      text not null default 'new'
              check (status in ('new', 'confirmed', 'completed', 'cancelled')),
  admin_notes text
);

create index if not exists bookings_created_at_idx on public.bookings (created_at desc);
create index if not exists bookings_status_idx on public.bookings (status);

-- Row Level Security on, with no policies: only the website server
-- (service role key) can read or write bookings. Visitors cannot.
alter table public.bookings enable row level security;

-- ───────────────────────── Pages & blog posts ─────────────────────────
create table if not exists public.pages (
  slug            text primary key check (slug ~ '^[a-z0-9-]+$'),
  type            text not null default 'page' check (type in ('page', 'post')),
  nav_title       text not null default '',
  hero_title      text not null default '',
  title           text not null,
  hero_image      text,
  seo_title       text not null default '',
  seo_description text not null default '',
  og_image        text,
  html            text not null default '',
  faqs            jsonb not null default '[]'::jsonb,
  region          text,              -- set = shown in the Services menu under this region
  menu_order      int not null default 100,
  published       boolean not null default true,
  date            timestamptz not null default now(),
  modified        timestamptz not null default now()
);

alter table public.pages enable row level security;

drop policy if exists "Anyone can read published pages" on public.pages;
create policy "Anyone can read published pages"
  on public.pages for select
  using (published);

-- ───────────────────────── Image uploads ─────────────────────────
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;
