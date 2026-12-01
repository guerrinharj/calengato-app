begin;

create table public.mercado_pago_connection (
    id integer primary key check (id = 1),
    invite_hash text,
    invite_expires_at timestamptz,
    invite_consumed boolean not null default false,
    seller_id text,
    credentials_encrypted text,
    token_expires_at timestamptz,
    check (
        (seller_id is null and credentials_encrypted is null and token_expires_at is null)
        or
        (seller_id is not null and credentials_encrypted is not null and token_expires_at is not null)
    )
);

insert into public.mercado_pago_connection (id) values (1);
alter table public.mercado_pago_connection enable row level security;
revoke all on public.mercado_pago_connection from public, anon, authenticated;
grant select, update on public.mercado_pago_connection to service_role;

commit;
