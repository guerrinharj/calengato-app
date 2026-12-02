begin;

do $$
declare
    original_id uuid := '428d3907-40bb-4cd5-a3e3-59d5da101407';
    next_id uuid := '428d3907-40bb-4cd5-a3e3-59d5da101408';
    stock_limit integer;
    next_order public.orders;
begin
    select coalesce(sum(quantity), 0)::integer + 1 into stock_limit
    from public.orders where payment_status in ('pending', 'paid', 'refunded', 'charged_back');

    insert into public.orders (
        id, buyer_name, buyer_email, buyer_whatsapp, quantity, unit_price_cents,
        total_cents, reservation_expires_at
    ) values (original_id, 'Teste', 'teste@example.test', '00000000000', 1, 100,
        100, now() - interval '1 hour');

    next_order := public.reserve_calendar_order(
        next_id, 'Teste', 'teste@example.test', '00000000000', 1, 100, 0, null, null, stock_limit
    );
    if next_order.id is not null then
        raise exception 'A pending order with a past reservation date must hold stock';
    end if;

    if not public.apply_calendar_payment(original_id, 900000000000001, 100, 'cancelled', null) then
        raise exception 'Cancellation was not applied';
    end if;

    next_order := public.reserve_calendar_order(
        next_id, 'Teste', 'teste@example.test', '00000000000', 1, 100, 0, null, null, stock_limit
    );
    if next_order.id is distinct from next_id or next_order.reservation_expires_at is not null then
        raise exception 'Cancellation must release stock and new orders must have no expiration';
    end if;

    if not public.apply_calendar_payment(next_id, 900000000000002, 100, 'approved', now()) then
        raise exception 'Approval was not applied';
    end if;
    if not exists (select 1 from public.orders where id = next_id and payment_status = 'paid') then
        raise exception 'Approval must succeed for a pending order without an expiration';
    end if;

    update public.orders set payment_status = 'pending', mercado_pago_id = null where id = original_id;
    if not public.apply_calendar_payment(original_id, 900000000000003, 100, 'approved', now()) then
        raise exception 'Legacy order approval was not applied';
    end if;
    if not exists (select 1 from public.orders where id = original_id and payment_status = 'paid') then
        raise exception 'Approval must succeed after a legacy reservation date';
    end if;
end $$;

rollback;
