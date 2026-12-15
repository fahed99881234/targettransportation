-- Target Transportation: business management (customers, vehicles, quotations).
-- Run once in Supabase → SQL Editor → New query → Run, AFTER schema.sql.
-- Safe to run again: it only adds what is missing.
--
-- All tables have Row Level Security on and no policies: only the website
-- server (service role key) can read or write them. Visitors cannot.
-- Money is stored in minor units (halalas / fils / cents) as bigint: no rounding drift.

-- ───────────────────────── Document numbers (QT-2026-00001) ─────────────────────────
create table if not exists public.doc_counters (
  prefix text not null,
  year   int  not null,
  last   int  not null default 0,
  primary key (prefix, year)
);
alter table public.doc_counters enable row level security;

create or replace function public.next_doc_number(p_prefix text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  y int := extract(year from (now() at time zone 'Asia/Riyadh'))::int;
  n int;
begin
  insert into doc_counters (prefix, year, last) values (p_prefix, y, 1)
  on conflict (prefix, year) do update set last = doc_counters.last + 1
  returning last into n;
  return p_prefix || '-' || y || '-' || lpad(n::text, 5, '0');
end $$;

revoke all on function public.next_doc_number(text) from public, anon, authenticated;

-- ───────────────────────── Company settings (one row) ─────────────────────────
create table if not exists public.company_settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.company_settings enable row level security;
insert into public.company_settings (id) values (1) on conflict (id) do nothing;

-- ───────────────────────── Customers (CRM) ─────────────────────────
create table if not exists public.customers (
  id            uuid primary key default gen_random_uuid(),
  code          text unique,                 -- CU-2026-00001
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  name          text not null default '',
  company       text,
  email         text,
  phone         text,                        -- as typed, with country code
  phone_digits  text,                        -- digits only, for duplicate detection
  alt_phone     text,
  type          text not null default 'individual'
                check (type in ('individual', 'corporate', 'agency', 'hotel')),
  nationality   text,
  billing_address text,
  tags          text[] not null default '{}',
  vip           boolean not null default false,
  blocked       boolean not null default false,
  blocked_reason text,
  preferred_currency text,
  notes         text                         -- internal only
);
create unique index if not exists customers_phone_digits_key on public.customers (phone_digits) where phone_digits is not null and phone_digits <> '';
create index if not exists customers_email_idx on public.customers (lower(email));
create index if not exists customers_created_idx on public.customers (created_at desc);
alter table public.customers enable row level security;

-- ───────────────────────── Vehicles (fleet catalogue) ─────────────────────────
create table if not exists public.vehicles (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null,               -- e.g. GMC Yukon XL
  category      text not null default 'SUV', -- Sedan, SUV, VIP SUV, Van, Bus…
  model_year    text,
  image         text,
  passengers    int not null default 4,
  large_bags    int not null default 2,
  small_bags    int not null default 2,
  features      text[] not null default '{}', -- AC, Wi-Fi, Child seat…
  description   text,                         -- customer-facing
  internal_notes text,                        -- staff only
  plate         text,                         -- staff only, never on a quotation
  active        boolean not null default true,
  sort_order    int not null default 100
);
alter table public.vehicles enable row level security;

-- ───────────────────────── Quotations ─────────────────────────
create table if not exists public.quotations (
  id              uuid primary key default gen_random_uuid(),
  number          text not null unique,       -- QT-2026-00001
  revision        int  not null default 0,
  status          text not null default 'draft'
                  check (status in ('draft','pending_approval','approved','sent','viewed','accepted','converted','rejected','expired','cancelled')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  created_by      text,
  customer_id     uuid references public.customers (id) on delete set null,
  booking_request_id uuid references public.bookings (id) on delete set null,
  language        text not null default 'en' check (language in ('en','ar')),
  currency        text not null default 'SAR',
  valid_until     date,
  -- journey
  trip_type       text not null default 'one_way' check (trip_type in ('one_way','round_trip','multi_city')),
  journey_type    text,
  journey         jsonb not null default '{}'::jsonb,   -- pickup/destination/dates/pax/luggage/flight/stops…
  cross_border    jsonb not null default '{}'::jsonb,   -- border point, vehicle arrangement, documents…
  -- vehicle options with fare lines (see src/lib/quote.ts)
  options         jsonb not null default '[]'::jsonb,
  vat_percent     numeric(5,2) not null default 0,
  -- text
  inclusions      text[] not null default '{}',
  exclusions      text[] not null default '{}',
  terms           text[] not null default '{}',
  customer_notes  text,
  internal_notes  text,
  -- customer link and outcome
  public_token    text not null unique default replace(gen_random_uuid()::text, '-', ''),
  sent_at         timestamptz,
  viewed_at       timestamptz,
  responded_at    timestamptz,
  accepted_option text,
  response_note   text,
  booking_id      uuid references public.bookings (id) on delete set null
);
create index if not exists quotations_created_idx on public.quotations (created_at desc);
create index if not exists quotations_status_idx on public.quotations (status);
create index if not exists quotations_customer_idx on public.quotations (customer_id);
alter table public.quotations enable row level security;

-- Every saved revision of a quotation that was already sent: the historical record.
create table if not exists public.quotation_revisions (
  id           uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations (id) on delete cascade,
  revision     int  not null,
  created_at   timestamptz not null default now(),
  created_by   text,
  snapshot     jsonb not null,
  unique (quotation_id, revision)
);
alter table public.quotation_revisions enable row level security;

-- ───────────────────────── Bookings: link to customers and quotations ─────────────────────────
alter table public.bookings add column if not exists customer_id  uuid references public.customers (id) on delete set null;
alter table public.bookings add column if not exists quotation_id uuid references public.quotations (id) on delete set null;
alter table public.bookings add column if not exists amount_minor bigint;
alter table public.bookings add column if not exists currency     text;
create index if not exists bookings_customer_idx on public.bookings (customer_id);

-- ───────────────────────── Audit log ─────────────────────────
create table if not exists public.audit_logs (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor      text,                 -- staff email, or 'customer' / 'website'
  action     text not null,        -- quotation.create, quotation.send…
  entity     text not null,        -- quotation, customer, vehicle, booking, settings
  entity_id  text,
  details    jsonb
);
create index if not exists audit_logs_entity_idx on public.audit_logs (entity, entity_id, created_at desc);
alter table public.audit_logs enable row level security;

-- ───────────────────────── Rate cards (route prices) ─────────────────────────
-- One row = the price for one route, one vehicle and one trip type.
-- from_places / to_places hold comma-separated names that count as that place,
-- e.g. "Khobar, Al Khobar, الخبر". Used to price website requests automatically.
create table if not exists public.rate_cards (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  from_places   text not null,
  to_places     text not null,
  both_ways     boolean not null default true,   -- same price in the opposite direction
  vehicle_id    uuid references public.vehicles (id) on delete set null,
  vehicle_label text not null default '',        -- e.g. GMC Yukon (matches the website form choice)
  trip_type     text not null default 'one_way' check (trip_type in ('one_way','round_trip')),
  currency      text not null default 'SAR',
  price_minor   bigint not null check (price_minor >= 0),
  cost_minor    bigint not null default 0,       -- internal cost, staff only
  notes         text,
  active        boolean not null default true
);
create index if not exists rate_cards_active_idx on public.rate_cards (active);
alter table public.rate_cards enable row level security;

-- ───────────────────────── Customer signature on acceptance ─────────────────────────
alter table public.quotations add column if not exists customer_signature text;  -- PNG data URL drawn on the quotation link
alter table public.quotations add column if not exists signed_name        text;
alter table public.quotations add column if not exists signed_at          timestamptz;

-- ───────────────────────── Invoices, payments and receipts ─────────────────────────
-- An invoice is the amount payable; each payment row is money received (or refunded)
-- and gets its own receipt number. Issued invoices are not edited: void and re-issue instead.
create table if not exists public.invoices (
  id            uuid primary key default gen_random_uuid(),
  number        text unique,                     -- INV-2026-00001, given when issued
  status        text not null default 'draft' check (status in ('draft','issued','void')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    text,
  issue_date    date,
  due_date      date,
  customer_id   uuid references public.customers (id) on delete set null,
  quotation_id  uuid references public.quotations (id) on delete set null,
  booking_id    uuid references public.bookings (id) on delete set null,
  language      text not null default 'en' check (language in ('en','ar')),
  currency      text not null default 'SAR',
  items         jsonb not null default '[]'::jsonb,   -- [{id, description, qty, unit}] unit in minor units, may be negative (discount)
  vat_percent   numeric(5,2) not null default 0,
  subtotal_minor bigint not null default 0,
  vat_minor     bigint not null default 0,
  total_minor   bigint not null default 0,
  bill_to       jsonb not null default '{}'::jsonb,   -- name, company, phone, email, address, vat number (copied at issue)
  trip          text,                                 -- short trip description shown on the invoice
  notes         text,                                 -- shown on the invoice
  terms         text[] not null default '{}',
  internal_notes text,
  public_token  text not null unique default replace(gen_random_uuid()::text, '-', ''),
  sent_at       timestamptz,
  void_reason   text
);
create index if not exists invoices_created_idx on public.invoices (created_at desc);
create index if not exists invoices_customer_idx on public.invoices (customer_id);
create index if not exists invoices_status_idx on public.invoices (status);
alter table public.invoices enable row level security;

create table if not exists public.payments (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  created_by    text,
  invoice_id    uuid not null references public.invoices (id) on delete restrict,
  kind          text not null default 'payment' check (kind in ('payment','refund')),
  receipt_number text unique,                    -- RCT-2026-00001 (payments) / RFD-2026-00001 (refunds)
  amount_minor  bigint not null check (amount_minor > 0),
  method        text not null default 'cash',    -- cash, bank_transfer, card, stc_pay, online, other
  reference     text,
  paid_on       date not null default (now() at time zone 'Asia/Riyadh')::date,
  notes         text
);
create index if not exists payments_invoice_idx on public.payments (invoice_id);
create index if not exists payments_paid_on_idx on public.payments (paid_on desc);
alter table public.payments enable row level security;

-- ───────────────────────── Receipts: when a receipt was sent to the customer ─────────────────────────
alter table public.payments add column if not exists sent_at timestamptz;

-- ───────────────────────── Drivers ─────────────────────────
create table if not exists public.drivers (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  name            text not null,
  phone           text,                       -- WhatsApp, with country code
  alt_phone       text,
  nationality     text,
  id_number       text,                       -- iqama / national ID (staff only)
  id_expiry       date,
  license_number  text,
  license_expiry  date,
  vehicle_id      uuid references public.vehicles (id) on delete set null,  -- usual vehicle
  languages       text[] not null default '{}',
  cross_border    text[] not null default '{}',  -- countries the driver may enter: BH, AE, QA, KW, OM, JO
  status          text not null default 'active' check (status in ('active','off','left')),
  notes           text                        -- internal
);
alter table public.drivers enable row level security;

-- ───────────────────────── Bookings: dispatch ─────────────────────────
alter table public.bookings add column if not exists driver_id            uuid references public.drivers (id) on delete set null;
alter table public.bookings add column if not exists vehicle_id           uuid references public.vehicles (id) on delete set null;
alter table public.bookings add column if not exists driver_instructions  text;      -- sent to the driver with the trip
alter table public.bookings add column if not exists driver_pay_minor     bigint;    -- what the driver is paid for this trip (internal)
alter table public.bookings add column if not exists assigned_at          timestamptz;
alter table public.bookings add column if not exists driver_notified_at   timestamptz;
alter table public.bookings add column if not exists customer_notified_at timestamptz;
alter table public.bookings add column if not exists started_at           timestamptz;
alter table public.bookings add column if not exists picked_up_at         timestamptz;
alter table public.bookings add column if not exists completed_at         timestamptz;
create index if not exists bookings_driver_idx on public.bookings (driver_id, travel_date);
create index if not exists bookings_travel_date_idx on public.bookings (travel_date);

-- Full trip statuses.
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('new','confirmed','assigned','on_the_way','picked_up','completed','cancelled','no_show'));

-- ───────────────────────── Expenses ─────────────────────────
-- Money going out: fuel, tolls, border fees, maintenance, salaries… Driver pay set on a
-- trip (bookings.driver_pay_minor) is counted in reports by itself; do not enter it here again.
create table if not exists public.expenses (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   text,
  spent_on     date not null default (now() at time zone 'Asia/Riyadh')::date,
  category     text not null default 'other',
  amount_minor bigint not null check (amount_minor > 0),
  currency     text not null default 'SAR',
  vehicle_id   uuid references public.vehicles (id) on delete set null,
  driver_id    uuid references public.drivers (id) on delete set null,
  booking_id   uuid references public.bookings (id) on delete set null,
  paid_to      text,
  method       text not null default 'cash',
  reference    text,
  notes        text
);
create index if not exists expenses_spent_on_idx on public.expenses (spent_on desc);
alter table public.expenses enable row level security;

-- ───────────────────────── Staff and roles ─────────────────────────
-- Owners are the emails in ADMIN_EMAILS (Vercel). Everyone else who may log in is listed here.
-- role: manager (everything), sales, accounts, dispatcher. See src/lib/roles.ts.
create table if not exists public.staff (
  email       text primary key,             -- lower case, same as the login email
  created_at  timestamptz not null default now(),
  created_by  text,
  name        text not null default '',
  role        text not null default 'sales' check (role in ('manager','sales','accounts','dispatcher')),
  active      boolean not null default true
);
alter table public.staff enable row level security;
