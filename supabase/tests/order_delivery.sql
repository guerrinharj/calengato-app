begin;

insert into public.orders (
    id, buyer_name, buyer_email, buyer_whatsapp, quantity, unit_price_cents, total_cents,
    payment_status, paid_at
) values
    ('ef3a0f33-cffe-4916-8093-a0945ac49eb1', 'Teste', 'teste@example.test', '00000000000', 1, 100, 100, 'paid', now()),
    ('ef3a0f33-cffe-4916-8093-a0945ac49eb2', 'Teste', 'teste@example.test', '00000000000', 1, 100, 100, 'pending', null);

set local role authenticated;
do $$
begin
    if has_function_privilege(current_user, 'public.set_calendar_order_delivery(uuid,uuid,boolean)', 'EXECUTE') then
        raise exception 'An authenticated client can modify delivery directly';
    end if;
end $$;

set local role service_role;
do $$
declare
    paid_id uuid := 'ef3a0f33-cffe-4916-8093-a0945ac49eb1';
    pending_id uuid := 'ef3a0f33-cffe-4916-8093-a0945ac49eb2';
    admin_id uuid := 'ef3a0f33-cffe-4916-8093-a0945ac49eb3';
begin
    if public.set_calendar_order_delivery(pending_id, admin_id, true) then
        raise exception 'A pending order was marked as delivered';
    end if;
    if not public.set_calendar_order_delivery(paid_id, admin_id, true) then
        raise exception 'The paid order was not marked as delivered';
    end if;
    if public.set_calendar_order_delivery(paid_id, pending_id, true) then
        raise exception 'A duplicate request replaced the recorded administrator';
    end if;
    if not exists (select 1 from public.orders
        where id = paid_id and delivered_at is not null and delivered_by = admin_id and payment_status = 'paid') then
        raise exception 'The delivery details were not stored';
    end if;
    update public.orders set payment_status = 'refunded' where id = paid_id;
    if not public.set_calendar_order_delivery(paid_id, admin_id, false) then
        raise exception 'Delivery could not be reversed after a refund';
    end if;
    if not exists (select 1 from public.orders
        where id = paid_id and delivered_at is null and delivered_by is null and payment_status = 'refunded') then
        raise exception 'Undo did not clear only the delivery details';
    end if;
end $$;

rollback;
