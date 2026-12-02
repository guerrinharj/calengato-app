begin;

set local role service_role;

do $$
declare
    first_id uuid := 'd84420c3-9150-4bf7-a723-aecd452fd661';
    second_id uuid := 'd84420c3-9150-4bf7-a723-aecd452fd662';
    third_id uuid := 'd84420c3-9150-4bf7-a723-aecd452fd663';
    attempt public.checkout_attempts;
    capacity integer;
begin
    select coalesce(sum(quantity), 0)::integer + 1 into capacity
    from (
        select quantity from public.orders
        where payment_status in ('pending', 'paid', 'refunded', 'charged_back')
        union all
        select quantity from public.checkout_attempts
        where payment_status in ('pending', 'refunded', 'charged_back')
    ) as committed;

    attempt := public.reserve_calendar_checkout(first_id, 'Teste', 'teste@example.test',
        '00000000000', 1, 100, 50, null, '{"postalCode":"22231040"}', capacity);
    if attempt.id is distinct from first_id then
        raise exception 'Checkout attempt was not created';
    end if;

    if not public.apply_calendar_payment(first_id, 900000000000004, 150, 'pending', null) then
        raise exception 'The Pix transaction could not be linked to the attempt';
    end if;
    if exists (select 1 from public.orders where id = first_id) then
        raise exception 'A pending Pix created an order';
    end if;

    attempt := public.reserve_calendar_checkout(second_id, 'Teste', 'teste@example.test',
        '00000000000', 1, 100, 0, null, null, capacity);
    if attempt.id is not null then
        raise exception 'Pending Pix must hold stock';
    end if;

    if public.apply_calendar_payment(first_id, 900000000000004, 100, 'approved', now()) then
        raise exception 'An approval with the wrong amount was accepted';
    end if;
    if not public.apply_calendar_payment(first_id, 900000000000004, 150, 'approved', now()) then
        raise exception 'Approval was not applied';
    end if;
    if not public.apply_calendar_payment(first_id, 900000000000004, 150, 'approved', now()) then
        raise exception 'Approval replay was not idempotent';
    end if;
    if not exists (select 1 from public.orders where id = first_id and payment_status = 'paid'
        and total_cents = 150 and delivery_address ->> 'postalCode' = '22231040') then
        raise exception 'Approval must create a paid order with the checkout details';
    end if;

    attempt := public.reserve_calendar_checkout(second_id, 'Teste', 'teste@example.test',
        '00000000000', 1, 100, 0, null, null, capacity + 1);
    if attempt.id is distinct from second_id then
        raise exception 'Confirmed sale must count only once against stock';
    end if;
    if not public.apply_calendar_payment(second_id, 900000000000005, 100, 'cancelled', null) then
        raise exception 'Cancellation was not applied';
    end if;
    if exists (select 1 from public.orders where id = second_id) then
        raise exception 'A cancelled attempt created an order';
    end if;

    attempt := public.reserve_calendar_checkout(third_id, 'Teste', 'teste@example.test',
        '00000000000', 1, 100, 0, null, null, capacity + 1);
    if attempt.id is distinct from third_id then
        raise exception 'Cancellation failed to release stock';
    end if;
end $$;

rollback;
