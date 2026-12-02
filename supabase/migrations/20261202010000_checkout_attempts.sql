begin;

create table public.checkout_attempts (
    like public.orders including defaults including constraints,
    primary key (id),
    unique (mercado_pago_id)
);

alter table public.checkout_attempts enable row level security;
revoke all on public.checkout_attempts from public, anon, authenticated;
grant select, insert, update on public.checkout_attempts to service_role;

create function public.reserve_calendar_checkout(
    order_id uuid, buyer text, email text, whatsapp text, units integer,
    price integer, freight integer, pickup text, address jsonb, stock integer
) returns public.checkout_attempts
language plpgsql set search_path = ''
as $$
declare
    attempt public.checkout_attempts;
    reserved bigint;
begin
    perform pg_advisory_xact_lock(72924027);
    select * into attempt from public.checkout_attempts where id = order_id;
    if found then return attempt; end if;
    if exists (select 1 from public.orders where id = order_id) then return null; end if;

    select coalesce(sum(quantity), 0) into reserved
    from (
        select quantity from public.orders
        where payment_status in ('pending', 'paid', 'refunded', 'charged_back')
        union all
        select quantity from public.checkout_attempts
        where payment_status in ('pending', 'refunded', 'charged_back')
    ) as committed;
    if units < 1 or reserved + units > stock then return null; end if;

    insert into public.checkout_attempts (
        id, buyer_name, buyer_email, buyer_whatsapp, quantity, unit_price_cents,
        shipping_cents, total_cents, pickup_point_name, delivery_address
    ) values (order_id, buyer, email, whatsapp, units, price, freight,
        units * price + freight, pickup, address)
    returning * into attempt;
    return attempt;
end;
$$;

alter function public.apply_calendar_payment(uuid,bigint,integer,text,timestamptz)
    rename to apply_existing_calendar_order_payment;

create function public.apply_calendar_payment(
    order_id uuid, payment_id bigint, amount integer, status text, approved_at timestamptz
) returns boolean
language plpgsql set search_path = ''
as $$
declare
    attempt public.checkout_attempts;
begin
    perform pg_advisory_xact_lock(72924027);
    if exists (select 1 from public.orders where id = order_id) then
        return public.apply_existing_calendar_order_payment(order_id, payment_id, amount, status, approved_at);
    end if;

    select * into attempt from public.checkout_attempts where id = order_id for update;
    if not found or attempt.total_cents <> amount
        or (attempt.mercado_pago_id is not null and attempt.mercado_pago_id <> payment_id)
    then return false; end if;

    if status = 'approved' then
        if attempt.payment_status <> 'pending' or approved_at is null then
            update public.checkout_attempts set payment_review = true, mercado_pago_id = payment_id
            where id = order_id;
        else
            insert into public.orders (
                id, buyer_name, buyer_email, buyer_whatsapp, quantity, unit_price_cents,
                shipping_cents, total_cents, pickup_point_name, delivery_address,
                payment_status, mercado_pago_id, created_at, paid_at
            ) values (
                attempt.id, attempt.buyer_name, attempt.buyer_email, attempt.buyer_whatsapp,
                attempt.quantity, attempt.unit_price_cents, attempt.shipping_cents, attempt.total_cents,
                attempt.pickup_point_name, attempt.delivery_address, 'paid', payment_id,
                attempt.created_at, greatest(approved_at, attempt.created_at)
            );
            update public.checkout_attempts
            set payment_status = 'paid', mercado_pago_id = payment_id,
                paid_at = greatest(approved_at, attempt.created_at), payment_review = false
            where id = order_id;
        end if;
    elsif attempt.payment_status = 'pending' and status in ('rejected', 'cancelled', 'refunded', 'charged_back') then
        update public.checkout_attempts
        set payment_status = case when status = 'rejected' then 'failed' else status end,
            mercado_pago_id = payment_id
        where id = order_id;
    elsif attempt.mercado_pago_id is null then
        update public.checkout_attempts set mercado_pago_id = payment_id where id = order_id;
    end if;
    return true;
end;
$$;

revoke all on function public.reserve_calendar_checkout(uuid,text,text,text,integer,integer,integer,text,jsonb,integer)
    from public, anon, authenticated;
revoke all on function public.apply_calendar_payment(uuid,bigint,integer,text,timestamptz)
    from public, anon, authenticated;
grant execute on function public.reserve_calendar_checkout(uuid,text,text,text,integer,integer,integer,text,jsonb,integer) to service_role;
grant execute on function public.apply_calendar_payment(uuid,bigint,integer,text,timestamptz) to service_role;
revoke execute on function public.reserve_calendar_order(uuid,text,text,text,integer,integer,integer,text,jsonb,integer)
    from service_role;

commit;
