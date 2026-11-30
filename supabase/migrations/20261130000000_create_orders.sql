begin;

create table public.orders (
    id uuid primary key default gen_random_uuid(),
    buyer_name text not null check (btrim(buyer_name) <> ''),
    buyer_email text not null check (btrim(buyer_email) <> ''),
    buyer_whatsapp text not null check (btrim(buyer_whatsapp) <> ''),
    quantity integer not null check (quantity > 0),
    unit_price_cents integer not null check (unit_price_cents > 0),
    total_cents integer not null check (
        total_cents > 0 and total_cents = quantity::bigint * unit_price_cents
    ),
    pickup_point_name text check (btrim(pickup_point_name) <> ''),
    payment_status text not null default 'pending' check (
        payment_status in ('pending', 'paid', 'failed', 'cancelled', 'expired', 'refunded', 'charged_back')
    ),
    created_at timestamptz not null default now(),
    paid_at timestamptz check (paid_at >= created_at),
    check (payment_status <> 'paid' or paid_at is not null)
);

create index orders_recent_paid_idx on public.orders (paid_at desc, id desc)
    where payment_status = 'paid';

alter table public.orders enable row level security;
revoke all on table public.orders from public, anon, authenticated;
grant select on table public.orders to authenticated;

create policy "Order administrators can read orders"
    on public.orders for select to authenticated
    using ((select auth.jwt() -> 'app_metadata' -> 'calengato_orders_admin') = 'true'::jsonb);

commit;
