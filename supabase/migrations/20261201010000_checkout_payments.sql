begin;

alter table public.orders add column shipping_cents integer not null default 0 check (shipping_cents >= 0);
alter table public.orders add column delivery_address jsonb;
alter table public.orders add column reservation_expires_at timestamptz;
alter table public.orders add column mercado_pago_id bigint unique;
alter table public.orders add column payment_review boolean not null default false;
do $$
declare
    old_total_constraint text;
begin
    select conname into strict old_total_constraint
    from pg_constraint
    where conrelid = 'public.orders'::regclass and contype = 'c'
        and pg_get_constraintdef(oid) like '%total_cents%'
        and pg_get_constraintdef(oid) like '%unit_price_cents%';
    execute format('alter table public.orders drop constraint %I', old_total_constraint);
end;
$$;
alter table public.orders add constraint orders_total_includes_freight
    check (total_cents > 0 and total_cents = quantity::bigint * unit_price_cents + shipping_cents);

grant select, insert, update on public.orders to service_role;

create function public.reserve_calendar_order(
    order_id uuid, buyer text, email text, whatsapp text, units integer,
    price integer, freight integer, pickup text, address jsonb, stock integer
) returns public.orders
language plpgsql set search_path = ''
as $$
declare
    existing public.orders;
    reserved bigint;
begin
    perform pg_advisory_xact_lock(72924027);
    select * into existing from public.orders where id = order_id;
    if found then return existing; end if;

    select coalesce(sum(quantity), 0) into reserved from public.orders
    where payment_status in ('paid', 'refunded', 'charged_back')
        or (payment_status = 'pending' and reservation_expires_at > now());
    if units < 1 or reserved + units > stock then return null; end if;

    insert into public.orders (
        id, buyer_name, buyer_email, buyer_whatsapp, quantity, unit_price_cents,
        shipping_cents, total_cents, pickup_point_name, delivery_address, reservation_expires_at
    ) values (order_id, buyer, email, whatsapp, units, price, freight,
        units * price + freight, pickup, address, now() + interval '50 minutes')
    returning * into existing;
    return existing;
end;
$$;

create function public.apply_calendar_payment(
    order_id uuid, payment_id bigint, amount integer, status text, approved_at timestamptz
) returns boolean
language plpgsql set search_path = ''
as $$
declare
    current_order public.orders;
begin
    perform pg_advisory_xact_lock(72924027);
    select * into current_order from public.orders where id = order_id for update;
    if not found or current_order.reservation_expires_at is null or current_order.total_cents <> amount
        or (current_order.mercado_pago_id is not null and current_order.mercado_pago_id <> payment_id)
    then return false; end if;

    if status = 'approved' and current_order.payment_status = 'pending' then
        if approved_at is null or approved_at >= current_order.reservation_expires_at or now() >= current_order.reservation_expires_at then
            update public.orders set payment_review = true, mercado_pago_id = payment_id,
                payment_status = 'expired' where id = order_id;
        else
            update public.orders set payment_status = 'paid', mercado_pago_id = payment_id,
                paid_at = greatest(approved_at, created_at) where id = order_id;
        end if;
    elsif status = 'approved' and current_order.payment_status in ('failed', 'cancelled', 'expired') then
        update public.orders set payment_review = true, mercado_pago_id = payment_id where id = order_id;
    elsif status in ('refunded', 'charged_back') and current_order.payment_status in ('paid', 'refunded', 'charged_back') then
        update public.orders set payment_status = status, mercado_pago_id = payment_id where id = order_id
            and (payment_status <> 'charged_back' or status = 'charged_back');
    elsif status in ('refunded', 'charged_back') and current_order.payment_status = 'pending' then
        update public.orders set payment_status = status, mercado_pago_id = payment_id where id = order_id;
    elsif status in ('rejected', 'cancelled') and current_order.payment_status = 'pending' then
        update public.orders set payment_status = case when status = 'rejected' then 'failed' else 'cancelled' end,
            mercado_pago_id = payment_id where id = order_id;
    elsif current_order.mercado_pago_id is null then
        update public.orders set mercado_pago_id = payment_id where id = order_id;
    end if;
    return true;
end;
$$;

revoke all on function public.reserve_calendar_order(uuid,text,text,text,integer,integer,integer,text,jsonb,integer)
    from public, anon, authenticated;
revoke all on function public.apply_calendar_payment(uuid,bigint,integer,text,timestamptz)
    from public, anon, authenticated;
grant execute on function public.reserve_calendar_order(uuid,text,text,text,integer,integer,integer,text,jsonb,integer) to service_role;
grant execute on function public.apply_calendar_payment(uuid,bigint,integer,text,timestamptz) to service_role;

commit;
